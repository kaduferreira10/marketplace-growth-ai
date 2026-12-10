import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Alert } from '../../components/ui/Alert';
import { linkClass } from '../../components/layout/AuthLayout';

function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-2xl space-y-6 px-5 py-10">
      <Link to="/" className="text-sm font-semibold text-brand-600">
        Marketplace Growth AI
      </Link>
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      <Alert tone="info">
        Versão provisória, para o ambiente de testes. O texto definitivo será revisado antes do
        lançamento.
      </Alert>
      <div className="space-y-4 text-sm leading-relaxed">{children}</div>
      <p className="text-sm">
        <Link to="/cadastro" className={linkClass}>
          Voltar
        </Link>
      </p>
    </main>
  );
}

export function TermsPage() {
  return (
    <LegalPage title="Termos de uso">
      <p>
        O Marketplace Growth AI oferece orientação para quem quer começar ou crescer vendendo em
        marketplaces. As recomendações são sugestões: as decisões sobre o seu negócio são sempre
        suas.
      </p>
      <p>
        O serviço não tem vínculo com Shopee ou Mercado Livre e não acessa suas contas nesses
        marketplaces. Taxas e regras de cada marketplace devem ser conferidas nas fontes oficiais.
      </p>
      <p>Você é responsável pelas informações que cadastra e por manter sua senha em segurança.</p>
    </LegalPage>
  );
}

export function PrivacyPage() {
  return (
    <LegalPage title="Política de privacidade">
      <p>
        Coletamos o seu nome, e-mail e as informações que você cadastrar sobre o seu negócio, para
        prestar o serviço. Sua senha é armazenada de forma criptografada.
      </p>
      <p>
        Seus dados ficam visíveis apenas para você. Não vendemos dados pessoais. Os e-mails de
        confirmação e de redefinição de senha são enviados por um provedor de e-mail contratado.
      </p>
      <p>
        Quando os recursos de inteligência artificial forem liberados, os dados necessários para
        cada resposta serão enviados ao provedor de IA contratado, apenas para gerar a resposta.
      </p>
    </LegalPage>
  );
}
