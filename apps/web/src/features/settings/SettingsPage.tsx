import { LogOut } from 'lucide-react';
import { Link } from 'react-router';
import { linkClass } from '../../components/layout/AuthLayout';
import { PageHeader } from '../../components/layout/PageHeader';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { UsageNote } from '../../components/ui/UsageNote';
import { useCurrentUser, type Me } from '../auth/use-me';
import { useSignOut } from '../auth/use-sign-out';
import { VerifyEmailBanner } from '../auth/VerifyEmailBanner';
import { useListingUsage } from '../listings/use-listings';
import { useStrategistUsage } from '../strategist/use-strategist';
import { AccountData } from './AccountData';

const dateFormat = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeZone: 'UTC',
});

const PLAN_LABELS: Record<Me['plan'], string> = { FREE: 'Gratuito', PRO: 'Pro' };

export function SettingsPage() {
  const me = useCurrentUser();
  const { signOut, pending } = useSignOut();
  const strategistUsage = useStrategistUsage();
  const listingUsage = useListingUsage();

  return (
    <>
      <PageHeader title="Configurações" />
      <div className="space-y-4">
        {!me.emailVerified && <VerifyEmailBanner email={me.email} />}
        <Card className="space-y-4">
          <h2 className="font-semibold">Sua conta</h2>
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-text-muted">Nome</dt>
              <dd className="font-medium break-words">{me.name}</dd>
            </div>
            <div>
              <dt className="text-text-muted">E-mail</dt>
              <dd className="font-medium break-all">
                {me.email} {me.emailVerified ? '(confirmado)' : '(não confirmado)'}
              </dd>
            </div>
          </dl>
        </Card>
        <Card className="space-y-3">
          <h2 className="font-semibold">Seu plano: {PLAN_LABELS[me.plan]}</h2>
          {me.plan === 'PRO' && me.planEndsAt && (
            <p className="text-sm">Válido até {dateFormat.format(new Date(me.planEndsAt))}.</p>
          )}
          <UsageNote usage={strategistUsage.data} unit="consultas ao estrategista" hideNotice />
          <UsageNote usage={listingUsage.data} unit="gerações de anúncio" hideNotice />
          {me.plan === 'FREE' && (
            <p className="text-sm text-text-muted">
              Nesta fase de testes, o plano Pro é ativado manualmente pela equipe.
            </p>
          )}
        </Card>
        <Card className="space-y-2 text-sm">
          <h2 className="font-semibold">Documentos</h2>
          <p>
            <Link to="/termos" className={linkClass}>
              Termos de uso
            </Link>
          </p>
          <p>
            <Link to="/privacidade" className={linkClass}>
              Política de privacidade
            </Link>
          </p>
        </Card>
        <AccountData />
        <Button variant="secondary" className="w-full gap-2" onClick={signOut} disabled={pending}>
          <LogOut className="size-4" aria-hidden="true" />
          {pending ? 'Saindo…' : 'Sair da conta'}
        </Button>
      </div>
    </>
  );
}
