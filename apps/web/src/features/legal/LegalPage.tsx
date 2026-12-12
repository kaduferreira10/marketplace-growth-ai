import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Alert } from '../../components/ui/Alert';
import { linkClass } from '../../components/layout/AuthLayout';

/** Versão dos textos (rascunho); mudar ao publicar a versão revisada. */
const LEGAL_VERSION = 'Rascunho de 11/12/2026';

function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-2xl space-y-6 px-5 py-10">
      <Link to="/" className="text-sm font-semibold text-brand-600">
        Marketplace Growth AI
      </Link>
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      <Alert tone="info">
        {LEGAL_VERSION}, para a fase de testes. O texto definitivo passará por revisão jurídica
        antes do lançamento. Trechos marcados com [A DEFINIR] ainda serão preenchidos.
      </Alert>
      <div className="space-y-4 text-sm leading-relaxed [&_h2]:pt-2 [&_h2]:text-base [&_h2]:font-semibold [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
        {children}
      </div>
      <p className="text-sm">
        <Link to="/" className={linkClass}>
          Voltar
        </Link>
      </p>
    </main>
  );
}

export function TermsPage() {
  return (
    <LegalPage title="Termos de uso">
      <h2>1. O serviço</h2>
      <p>
        O Marketplace Growth AI orienta quem quer começar ou crescer vendendo em marketplaces, com
        diagnóstico, jornada de tarefas, ferramentas (como calculadora de preço e gerador de
        anúncios) e um estrategista com inteligência artificial.
      </p>
      <h2>2. Sem vínculo com os marketplaces</h2>
      <p>
        O serviço não tem vínculo com Shopee, Mercado Livre ou outros marketplaces e não acessa as
        suas contas neles. Taxas, regras, limites e políticas de cada marketplace mudam e devem ser
        conferidos nas fontes oficiais antes de qualquer decisão ou publicação.
      </p>
      <h2>3. Recomendações não são garantia</h2>
      <p>
        As orientações, cálculos e textos gerados são sugestões e podem conter erros, inclusive os
        produzidos por inteligência artificial. Não há promessa de vendas, faturamento ou lucro. As
        decisões sobre o seu negócio, e a conferência do que for publicado, são sempre suas.
      </p>
      <h2>4. Sua conta</h2>
      <ul>
        <li>
          Você é responsável pelas informações que cadastra e por manter sua senha em segurança.
        </li>
        <li>
          Não é permitido usar o serviço para fins ilegais, para tentar acessar dados de outras
          pessoas ou para sobrecarregar o sistema.
        </li>
        <li>
          Você pode exportar seus dados e excluir sua conta a qualquer momento em Configurações.
        </li>
      </ul>
      <h2>5. Planos e limites</h2>
      <p>
        Há um plano Gratuito e um plano Pro, com limites mensais de uso dos recursos de inteligência
        artificial informados no próprio app. Nesta fase, o Pro é ativado manualmente, sem cobrança
        automática. Limites e condições podem ser ajustados, com aviso no app.
      </p>
      <h2>6. Alterações e encerramento</h2>
      <p>
        Estes termos podem ser atualizados; mudanças relevantes serão avisadas no app. O acesso pode
        ser suspenso em caso de uso indevido.
      </p>
      <h2>7. Responsável e contato</h2>
      <p>Responsável pelo serviço: [A DEFINIR]. Contato: [A DEFINIR]. Foro: [A DEFINIR].</p>
    </LegalPage>
  );
}

export function PrivacyPage() {
  return (
    <LegalPage title="Política de privacidade">
      <h2>1. Dados que coletamos</h2>
      <ul>
        <li>Conta: nome, e-mail e senha (guardada de forma criptografada).</li>
        <li>
          Diagnóstico e negócio: respostas do diagnóstico, dados do negócio, produtos, custos,
          fornecedores, metas, decisões, tarefas, taxas que você cadastrar, anúncios e fatos da
          memória do negócio.
        </li>
        <li>Conversas com o estrategista e registros de uso dos recursos de IA.</li>
        <li>Registros técnicos da sessão, como endereço IP e navegador, usados para segurança.</li>
      </ul>
      <h2>2. Para que usamos</h2>
      <p>
        Para prestar o serviço: personalizar a jornada e as recomendações, fazer os cálculos, gerar
        respostas e anúncios, aplicar os limites do plano, enviar e-mails da conta (confirmação e
        redefinição de senha) e proteger o sistema contra abusos. Não vendemos dados pessoais e não
        usamos seus dados para publicidade.
      </p>
      <h2>3. Inteligência artificial</h2>
      <p>
        Quando os recursos de IA estiverem ativos, as suas mensagens e os dados do negócio
        necessários para cada resposta (por exemplo, diagnóstico, produtos e memória do negócio) são
        enviados ao fornecedor de IA contratado (Anthropic), apenas para gerar a resposta. Enquanto
        o app estiver em modo simulado, nenhum dado é enviado a fornecedor de IA.
      </p>
      <h2>4. Com quem compartilhamos</h2>
      <p>
        Somente com fornecedores necessários para o funcionamento: hospedagem e banco de dados,
        envio de e-mails (Resend) e IA (item 3). Seus dados ficam visíveis apenas para você dentro
        do app.
      </p>
      <h2>5. Cookies</h2>
      <p>
        Usamos apenas o cookie de sessão, necessário para manter você conectado. Não usamos cookies
        de publicidade ou rastreamento.
      </p>
      <h2>6. Seus direitos (LGPD)</h2>
      <ul>
        <li>Ver e corrigir seus dados diretamente no app.</li>
        <li>Baixar uma cópia de todos os seus dados em Configurações → Seus dados.</li>
        <li>
          Excluir a conta em Configurações → Seus dados: todos os seus dados são apagados do banco
          do app.
        </li>
      </ul>
      <h2>7. Por quanto tempo guardamos</h2>
      <p>
        Enquanto a conta existir. Ao excluir a conta, os dados são apagados imediatamente do banco
        do app; cópias de segurança dos fornecedores podem levar [A DEFINIR] para expirar.
      </p>
      <h2>8. Responsável e contato</h2>
      <p>Controlador dos dados: [A DEFINIR]. Contato para assuntos de privacidade: [A DEFINIR].</p>
    </LegalPage>
  );
}
