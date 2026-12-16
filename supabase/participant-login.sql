-- Login opcional dos participantes: liga um participante a uma conta (email)

alter table public.participants
  add column if not exists user_id uuid references auth.users (id) on delete set null;

-- uma conta só pode ficar ligada a uma pessoa por grupo
create unique index if not exists participants_group_user_uniq
  on public.participants (group_id, user_id) where user_id is not null;

-- Liga o participante (identificado pelo token deste dispositivo) à conta com sessão
create or replace function public.link_participant(p_token uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); me public.participants;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  me := public.current_participant(p_token);
  if me.user_id is not null and me.user_id <> uid then raise exception 'already_linked'; end if;
  update public.participants set user_id = uid where id = me.id;
end $$;

-- Devolve o token do lugar ligado a esta conta, num dispositivo novo
create or replace function public.recover_participant(p_code text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); tok uuid;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  select p.access_token into tok
  from public.participants p
  join public.groups g on g.id = p.group_id
  where g.code = upper(trim(p_code)) and p.user_id = uid and p.access_token is not null;
  if tok is null then raise exception 'not_linked'; end if;
  return tok;
end $$;

revoke execute on function public.link_participant(uuid) from public, anon;
revoke execute on function public.recover_participant(text) from public, anon;
