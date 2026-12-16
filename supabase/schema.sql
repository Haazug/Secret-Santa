-- Amigo oculto: tabelas, regras e funções (Supabase / Postgres)

create extension if not exists pgcrypto with schema extensions;
create extension if not exists unaccent with schema extensions;

-- ========== TABELAS ==========

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  name text not null check (char_length(name) between 1 and 60),
  kind text not null check (kind in ('familia', 'empresa', 'amigos')),
  language text not null default 'pt-PT',
  reveal_at timestamptz not null,
  auto_reveal_hours int not null default 4 check (auto_reveal_hours in (4, 5)),
  revealed_at timestamptz,                      -- "Já realizado" (irreversível)
  locked_membership boolean not null default false,
  cycle_built boolean not null default false,
  state text not null default 'por_sortear' check (state in ('por_sortear', 'sorteado')),
  organizer_id uuid not null references auth.users (id) on delete cascade,
  previous_group_id uuid references public.groups (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.participants (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  name_normalized text not null,
  gender text check (gender in ('f', 'm', 'o', 'nd')),
  photo_path text,
  access_token uuid unique,                     -- emitido ao reclamar o nome; nunca listado
  claimed_at timestamptz,
  drawn_at timestamptz,
  created_at timestamptz not null default now(),
  unique (group_id, name_normalized)
);

create table if not exists public.assignments (
  group_id uuid not null references public.groups (id) on delete cascade,
  giver_id uuid not null references public.participants (id) on delete cascade,
  receiver_id uuid not null references public.participants (id) on delete cascade,
  primary key (group_id, giver_id),
  unique (group_id, receiver_id),
  check (giver_id <> receiver_id)
);

create table if not exists public.family_photos (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  storage_path text not null,
  uploaded_by uuid references public.participants (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.assistant_messages (
  id bigserial primary key,
  participant_id uuid not null references public.participants (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

-- Acesso só por funções. Sem políticas, o cliente não lê nem escreve tabelas diretamente.
alter table public.groups enable row level security;
alter table public.participants enable row level security;
alter table public.assignments enable row level security;
alter table public.family_photos enable row level security;
alter table public.assistant_messages enable row level security;
revoke all on all tables in schema public from anon, authenticated;

-- ========== HELPERS (internos) ==========

create or replace function public.norm_name(p text)
returns text language sql stable set search_path = '' as $$
  select lower(regexp_replace(extensions.unaccent(trim(p)), '\s+', ' ', 'g'))
$$;

create or replace function public.gen_group_code()
returns text language plpgsql set search_path = '' as $$
declare
  alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_code text;
  i int;
begin
  loop
    v_code := '';
    for i in 1..6 loop
      v_code := v_code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.groups g where g.code = v_code);
  end loop;
  return v_code;
end $$;

create or replace function public.is_revealed(p_group uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.groups g
    where g.id = p_group
      and (g.revealed_at is not null
           or now() >= g.reveal_at + make_interval(hours => g.auto_reveal_hours))
  )
$$;

create or replace function public.assert_organizer(p_group uuid)
returns public.groups language plpgsql security definer set search_path = '' as $$
declare g public.groups;
begin
  select * into g from public.groups where id = p_group;
  if not found then raise exception 'group_not_found'; end if;
  if g.organizer_id is distinct from auth.uid() then raise exception 'not_organizer'; end if;
  return g;
end $$;

create or replace function public.current_participant(p_token uuid)
returns public.participants language plpgsql security definer set search_path = '' as $$
declare p public.participants;
begin
  select * into p from public.participants where access_token = p_token;
  if not found then raise exception 'invalid_token'; end if;
  return p;
end $$;

-- ========== ORGANIZADOR (requer login) ==========

create or replace function public.create_group(
  p_name text, p_kind text, p_language text, p_reveal_at timestamptz, p_auto_hours int
) returns json language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); g public.groups;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  insert into public.groups (code, name, kind, language, reveal_at, auto_reveal_hours, organizer_id)
  values (public.gen_group_code(), trim(p_name), p_kind, coalesce(p_language, 'pt-PT'), p_reveal_at, p_auto_hours, uid)
  returning * into g;
  return json_build_object('id', g.id, 'code', g.code);
end $$;

create or replace function public.add_participant(p_group uuid, p_name text, p_gender text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare g public.groups; pid uuid; n text; a public.assignments;
begin
  g := public.assert_organizer(p_group);
  if g.locked_membership then raise exception 'membership_locked'; end if;
  if public.is_revealed(p_group) then raise exception 'already_revealed'; end if;
  n := public.norm_name(p_name);
  if exists (select 1 from public.participants where group_id = p_group and name_normalized = n) then
    raise exception 'duplicate_name';
  end if;

  insert into public.participants (group_id, name, name_normalized, gender)
  values (p_group, trim(p_name), n, p_gender)
  returning id into pid;

  -- Se o ciclo já existe, entra entre um dador que ainda não tirou o nome e o seu receptor.
  -- Assim ninguém vê o seu par mudar depois de o ter visto.
  if g.cycle_built then
    select asg.* into a
    from public.assignments asg
    join public.participants pg on pg.id = asg.giver_id
    where asg.group_id = p_group and pg.drawn_at is null and asg.giver_id <> pid
    order by random()
    limit 1;
    if not found then raise exception 'no_safe_slot'; end if;

    update public.assignments set receiver_id = pid
      where group_id = p_group and giver_id = a.giver_id;
    insert into public.assignments (group_id, giver_id, receiver_id)
      values (p_group, pid, a.receiver_id);
  end if;

  return pid;
end $$;

create or replace function public.remove_participant(p_participant uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  p public.participants;
  g public.groups;
  gv public.assignments;   -- quem tira p
  rv public.assignments;   -- quem p tira
  cnt int;
begin
  select * into p from public.participants where id = p_participant;
  if not found then raise exception 'participant_not_found'; end if;
  g := public.assert_organizer(p.group_id);
  if g.locked_membership then raise exception 'membership_locked'; end if;
  if public.is_revealed(p.group_id) then raise exception 'already_revealed'; end if;
  if p.drawn_at is not null then raise exception 'already_drawn'; end if;

  if g.cycle_built then
    select count(*) into cnt from public.participants where group_id = p.group_id;
    if cnt <= 3 then raise exception 'min_three'; end if;

    select * into gv from public.assignments where group_id = p.group_id and receiver_id = p.id;
    select * into rv from public.assignments where group_id = p.group_id and giver_id = p.id;

    if exists (select 1 from public.participants where id = gv.giver_id and drawn_at is not null) then
      raise exception 'giver_already_drew';
    end if;

    delete from public.assignments
      where group_id = p.group_id and (giver_id = p.id or receiver_id = p.id);
    update public.assignments set receiver_id = rv.receiver_id
      where group_id = p.group_id and giver_id = gv.giver_id;
  end if;

  delete from public.participants where id = p.id;
end $$;

create or replace function public.mark_revealed(p_group uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare g public.groups;
begin
  g := public.assert_organizer(p_group);
  if g.revealed_at is not null then raise exception 'already_revealed'; end if;
  update public.groups set revealed_at = now() where id = p_group;
end $$;

create or replace function public.organizer_overview(p_group uuid)
returns json language plpgsql security definer set search_path = '' as $$
declare g public.groups;
begin
  g := public.assert_organizer(p_group);
  return json_build_object(
    'id', g.id,
    'code', g.code,
    'name', g.name,
    'kind', g.kind,
    'language', g.language,
    'reveal_at', g.reveal_at,
    'auto_reveal_hours', g.auto_reveal_hours,
    'revealed', public.is_revealed(g.id),
    'locked', g.locked_membership,
    'drawn_count', (select count(*) from public.participants where group_id = g.id and drawn_at is not null),
    'people', coalesce((
      select json_agg(json_build_object(
        'id', p.id, 'name', p.name, 'gender', p.gender,
        'claimed', p.claimed_at is not null, 'drew', p.drawn_at is not null
      ) order by p.name)
      from public.participants p where p.group_id = g.id
    ), '[]'::json)
  );
end $$;

-- ========== PARTICIPANTES (sem login) ==========

create or replace function public.join_group(p_code text)
returns json language plpgsql security definer set search_path = '' as $$
declare g public.groups;
begin
  select * into g from public.groups where code = upper(trim(p_code));
  if not found then raise exception 'group_not_found'; end if;
  return json_build_object(
    'id', g.id,
    'code', g.code,
    'name', g.name,
    'kind', g.kind,
    'language', g.language,
    'reveal_at', g.reveal_at,
    'auto_reveal_hours', g.auto_reveal_hours,
    'revealed', public.is_revealed(g.id),
    'locked', g.locked_membership,
    -- só nomes ainda livres: um nome reservado deixa de aparecer para os outros
    'members', coalesce((
      select json_agg(json_build_object('id', p.id, 'name', p.name) order by p.name)
      from public.participants p
      where p.group_id = g.id and p.claimed_at is null
    ), '[]'::json)
  );
end $$;

create or replace function public.claim_participant(p_group_code text, p_participant uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare g public.groups; p public.participants; tok uuid;
begin
  select * into g from public.groups where code = upper(trim(p_group_code));
  if not found then raise exception 'group_not_found'; end if;
  select * into p from public.participants
    where id = p_participant and group_id = g.id
    for update;
  if not found then raise exception 'participant_not_found'; end if;
  if p.claimed_at is not null then raise exception 'name_taken'; end if;

  tok := gen_random_uuid();
  update public.participants set claimed_at = now(), access_token = tok where id = p.id;
  return tok;
end $$;

create or replace function public.draw(p_token uuid)
returns json language plpgsql security definer set search_path = '' as $$
declare
  me public.participants;
  g public.groups;
  r public.assignments;
  rp public.participants;
  drawn_count int;
begin
  me := public.current_participant(p_token);
  select * into g from public.groups where id = me.group_id for update;
  if public.is_revealed(g.id) then raise exception 'already_revealed'; end if;

  if me.drawn_at is null then
    if not g.cycle_built then
      if (select count(*) from public.participants where group_id = g.id) < 3 then
        raise exception 'min_three';
      end if;

      -- um único ciclo com todos: ninguém tira a si próprio e cada pessoa é tirada uma vez
      with ordered as (
        select id, row_number() over (order by random()) as rn, count(*) over () as total
        from public.participants where group_id = g.id
      )
      insert into public.assignments (group_id, giver_id, receiver_id)
      select g.id, o.id, nx.id
      from ordered o
      join ordered nx on nx.rn = (o.rn % o.total) + 1;

      update public.groups set cycle_built = true, state = 'sorteado' where id = g.id;
    end if;

    update public.participants set drawn_at = now() where id = me.id;

    select count(*) into drawn_count from public.participants
      where group_id = g.id and drawn_at is not null;
    if drawn_count >= 2 then
      update public.groups set locked_membership = true where id = g.id;
    end if;
  end if;

  select * into r from public.assignments where group_id = g.id and giver_id = me.id;
  select * into rp from public.participants where id = r.receiver_id;
  return json_build_object('receiver_id', rp.id, 'receiver_name', rp.name);
end $$;

-- Repõe o estado de quem já tirou o nome (ao reabrir o link)
create or replace function public.my_match(p_token uuid)
returns json language plpgsql security definer set search_path = '' as $$
declare
  me public.participants;
  g public.groups;
  r public.assignments;
  rp public.participants;
begin
  me := public.current_participant(p_token);
  select * into g from public.groups where id = me.group_id;

  if me.drawn_at is null then
    return json_build_object('drawn', false, 'revealed', public.is_revealed(g.id), 'group_name', g.name);
  end if;

  select * into r from public.assignments where group_id = g.id and giver_id = me.id;
  select * into rp from public.participants where id = r.receiver_id;
  return json_build_object(
    'drawn', true,
    'receiver_id', rp.id,
    'receiver_name', rp.name,
    'revealed', public.is_revealed(g.id),
    'group_name', g.name
  );
end $$;

-- Todos os pares: só depois de revelado
create or replace function public.reveal_pairs(p_token uuid)
returns json language plpgsql security definer set search_path = '' as $$
declare me public.participants;
begin
  me := public.current_participant(p_token);
  if not public.is_revealed(me.group_id) then raise exception 'not_revealed'; end if;
  return coalesce((
    select json_agg(json_build_object(
      'giver_id', p.id, 'giver_name', p.name,
      'receiver_id', rp.id, 'receiver_name', rp.name
    ) order by p.name)
    from public.assignments a
    join public.participants p on p.id = a.giver_id
    join public.participants rp on rp.id = a.receiver_id
    where a.group_id = me.group_id
  ), '[]'::json);
end $$;

-- ========== FOTOS DE FAMÍLIA ==========

create or replace function public.list_family_photos(p_token uuid)
returns json language plpgsql security definer set search_path = '' as $$
declare me public.participants;
begin
  me := public.current_participant(p_token);
  if not public.is_revealed(me.group_id) then raise exception 'not_revealed'; end if;
  return coalesce((
    select json_agg(json_build_object('id', f.id, 'path', f.storage_path, 'uploaded_by', f.uploaded_by)
                    order by f.created_at)
    from public.family_photos f where f.group_id = me.group_id
  ), '[]'::json);
end $$;

create or replace function public.add_family_photo(p_token uuid, p_path text)
returns void language plpgsql security definer set search_path = '' as $$
declare me public.participants;
begin
  me := public.current_participant(p_token);
  if not public.is_revealed(me.group_id) then raise exception 'not_revealed'; end if;
  if (select count(*) from public.family_photos where group_id = me.group_id) >= 10 then
    raise exception 'photo_limit';
  end if;
  -- o caminho tem de começar pelo id do grupo, para ninguém gravar noutro grupo
  if p_path not like (me.group_id::text || '/%') then raise exception 'bad_path'; end if;
  insert into public.family_photos (group_id, storage_path, uploaded_by)
  values (me.group_id, p_path, me.id);
end $$;

-- ========== ASSISTENTE (limite de 30 mensagens do utilizador) ==========

create or replace function public.assistant_turns_left(p_token uuid)
returns int language plpgsql security definer set search_path = '' as $$
declare me public.participants; used int;
begin
  me := public.current_participant(p_token);
  select count(*) into used from public.assistant_messages
    where participant_id = me.id and role = 'user';
  return greatest(0, 30 - used);
end $$;

create or replace function public.save_assistant_message(p_token uuid, p_role text, p_content text)
returns void language plpgsql security definer set search_path = '' as $$
declare me public.participants;
begin
  me := public.current_participant(p_token);
  if p_role not in ('user', 'assistant') then raise exception 'bad_role'; end if;
  if char_length(p_content) > 2000 then raise exception 'too_long'; end if;
  if p_role = 'user' and public.assistant_turns_left(p_token) <= 0 then
    raise exception 'assistant_limit';
  end if;
  insert into public.assistant_messages (participant_id, role, content)
  values (me.id, p_role, p_content);
end $$;

-- ========== PERMISSÕES ==========
-- Helpers internos: nunca chamáveis pelo cliente
revoke execute on function public.norm_name(text) from public, anon, authenticated;
revoke execute on function public.gen_group_code() from public, anon, authenticated;
revoke execute on function public.is_revealed(uuid) from public, anon, authenticated;
revoke execute on function public.assert_organizer(uuid) from public, anon, authenticated;
revoke execute on function public.current_participant(uuid) from public, anon, authenticated;

-- Organizador: só com login
revoke execute on function public.create_group(text, text, text, timestamptz, int) from public, anon;
revoke execute on function public.add_participant(uuid, text, text) from public, anon;
revoke execute on function public.remove_participant(uuid) from public, anon;
revoke execute on function public.mark_revealed(uuid) from public, anon;
revoke execute on function public.organizer_overview(uuid) from public, anon;

-- Participantes: funcionam com código ou token
revoke execute on function public.join_group(text) from public;
revoke execute on function public.claim_participant(text, uuid) from public;
revoke execute on function public.draw(uuid) from public;
revoke execute on function public.my_match(uuid) from public;
revoke execute on function public.reveal_pairs(uuid) from public;
revoke execute on function public.list_family_photos(uuid) from public;
revoke execute on function public.add_family_photo(uuid, text) from public;
revoke execute on function public.assistant_turns_left(uuid) from public;
revoke execute on function public.save_assistant_message(uuid, text, text) from public;
