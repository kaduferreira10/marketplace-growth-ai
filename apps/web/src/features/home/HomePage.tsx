import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { authClient } from '../../lib/auth-client';
import type { Me } from '../auth/use-me';
import { VerifyEmailBanner } from './VerifyEmailBanner';

const PLAN_LABELS: Record<Me['plan'], string> = { FREE: 'Gratuito', PRO: 'Pro' };

/** Área logada provisória (Etapa 3). O painel real chega nas próximas etapas. */
export function HomePage({ me }: { me: Me }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [leaving, setLeaving] = useState(false);

  async function signOut() {
    setLeaving(true);
    await authClient.signOut();
    // Remove qualquer dado do usuário em cache antes de sair.
    queryClient.clear();
    navigate('/entrar', { replace: true });
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-6 px-5 py-8">
      <header className="flex items-center justify-between gap-4">
        <p className="text-sm font-semibold text-brand-600">Marketplace Growth AI</p>
        <Button variant="secondary" onClick={signOut} disabled={leaving}>
          {leaving ? 'Saindo…' : 'Sair'}
        </Button>
      </header>

      {!me.emailVerified && <VerifyEmailBanner email={me.email} />}

      <section className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight break-words">Olá, {me.name}!</h1>
        <p className="text-text-muted">Plano atual: {PLAN_LABELS[me.plan]}</p>
      </section>

      <Card className="space-y-2">
        <h2 className="font-semibold">Em construção</h2>
        <p className="text-sm text-text-muted">
          Sua conta está pronta. O cadastro do seu negócio e a jornada guiada serão liberados nas
          próximas etapas.
        </p>
      </Card>
    </main>
  );
}
