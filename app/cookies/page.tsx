import type { Metadata } from 'next'
import { CONTACT, LegalShell } from '@/components/legal-shell'

export const metadata: Metadata = { title: 'Cookies · Amigo oculto' }

export default function Page() {
  return (
    <LegalShell title="Política de cookies">
      <section>
        <h2>O que são</h2>
        <p>Cookies e armazenamento local são pequenos dados guardados no teu navegador. Usamo-los para a app funcionar e, se aceitares, para medir visitas de forma anónima.</p>
      </section>
      <section>
        <h2>Essenciais (sempre ativos)</h2>
        <ul>
          <li>Identificador de acesso ao jogo, guardado no teu dispositivo por grupo.</li>
          <li>Último grupo que organizaste, para o poderes abrir de novo.</li>
          <li>Tua escolha de cookies, para não te voltarmos a perguntar.</li>
          <li>Sessão de login do organizador, mantida por cookies do Supabase.</li>
        </ul>
      </section>
      <section>
        <h2>Opcionais (só se aceitares)</h2>
        <p>Vercel Analytics: mede visitas e páginas vistas de forma anónima. Não usa cookies de publicidade e não te identifica.</p>
      </section>
      <section>
        <h2>Como gerir</h2>
        <p>Escolhes no banner, e podes mudar a escolha apagando os dados do site no teu navegador. Se recusares os essenciais, a app deixa de funcionar corretamente. Dúvidas: {CONTACT}.</p>
      </section>
    </LegalShell>
  )
}
