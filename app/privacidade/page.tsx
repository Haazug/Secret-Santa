import type { Metadata } from 'next'
import { CONTACT, LegalShell, OPERATOR } from '@/components/legal-shell'

export const metadata: Metadata = { title: 'Privacidade · Amigo oculto' }

export default function Page() {
  return (
    <LegalShell title="Política de privacidade">
      <section>
        <h2>Quem é responsável</h2>
        <p>A app Amigo oculto é gerida por {OPERATOR}. Para qualquer questão sobre os teus dados, escreve para {CONTACT}.</p>
      </section>
      <section>
        <h2>Que dados tratamos</h2>
        <ul>
          <li>Organizador: endereço de email (para entrar), nome do grupo, tipo de grupo, idioma e data da revelação.</li>
          <li>Participantes: o nome, o sexo (se o indicares: mulher, homem, outro ou prefere não dizer).</li>
          <li>Fotos: a foto de cada participante e as fotos de família que enviares.</li>
          <li>Conversas com o assistente de presentes.</li>
          <li>No teu dispositivo: um identificador de acesso ao jogo, que é guardado localmente para não teres de entrar de novo.</li>
        </ul>
      </section>
      <section>
        <h2>Para que os usamos</h2>
        <p>Para organizar o sorteio, mostrar a revelação, sugerir presentes, permitir o jogo e a partilha de fotos. Não usamos os teus dados para publicidade nem para criar perfis.</p>
      </section>
      <section>
        <h2>Bases legais</h2>
        <p>Execução do serviço que pediste (sorteio, revelação e jogo). Consentimento para as fotos, para as conversas com o assistente e para a medição anónima de visitas, que podes recusar. Interesse legítimo para segurança e prevenção de abusos.</p>
      </section>
      <section>
        <h2>Com quem partilhamos</h2>
        <ul>
          <li>Supabase: base de dados, autenticação e armazenamento das fotos.</li>
          <li>Vercel: alojamento da app.</li>
          <li>Fornecedores de IA (Anthropic, OpenAI ou Google, conforme a configuração): recebem as mensagens do assistente para gerar as respostas, e o nome de quem vai receber o presente.</li>
          <li>Vercel Analytics: apenas se aceitares, e de forma anónima.</li>
        </ul>
        <p>Alguns destes fornecedores tratam dados fora do país onde estás. Essas transferências seguem as garantias contratuais que eles oferecem.</p>
      </section>
      <section>
        <h2>Durante quanto tempo guardamos</h2>
        <p>Os dados de um grupo ficam guardados até o organizador o apagar, o que também remove as fotos e as conversas. Grupos inativos são eliminados 12 meses após a data de revelação. Do assistente guardamos no máximo as últimas 30 mensagens de cada pessoa em cada grupo.</p>
      </section>
      <section>
        <h2>Os teus direitos</h2>
        <p>Tens direito a aceder aos teus dados, corrigi-los, apagá-los, limitar o tratamento, levá-los contigo e opor-te a ele. Podes retirar o consentimento a qualquer momento. Para exercer estes direitos, escreve para {CONTACT}. Também podes apresentar queixa à autoridade de proteção de dados do teu país (em Portugal, a CNPD).</p>
      </section>
      <section>
        <h2>Segurança</h2>
        <p>O acesso aos dados é controlado no servidor. Ninguém consegue ver os pares antes da revelação, nem sequer o organizador. As ligações são cifradas.</p>
      </section>
      <section>
        <h2>Grupos e menores</h2>
        <p>O organizador deve incluir apenas pessoas que concordam em participar. Fotos de menores devem ser enviadas com a autorização dos responsáveis.</p>
      </section>
      <section>
        <h2>Alterações</h2>
        <p>Se alterarmos esta política, avisamos na app antes de a nova versão entrar em vigor.</p>
      </section>
    </LegalShell>
  )
}
