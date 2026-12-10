import { useEffect } from 'react';
import { useSearchParams } from 'react-router';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { Alert } from '../../components/ui/Alert';
import { ButtonLink } from '../../components/ui/Button';
import { useRefreshMe } from './use-me';

/** Destino do link de confirmação (o servidor redireciona para cá, com ?error= em caso de falha). */
export function EmailVerifiedPage() {
  const [params] = useSearchParams();
  const errorCode = params.get('error');
  const refreshMe = useRefreshMe();

  useEffect(() => {
    // A confirmação também inicia a sessão; atualiza o usuário exibido.
    if (!errorCode) void refreshMe();
  }, [errorCode, refreshMe]);

  return (
    <AuthLayout title={errorCode ? 'Não foi possível confirmar' : 'E-mail confirmado'}>
      {errorCode ? (
        <Alert tone="error">
          {errorCode === 'TOKEN_EXPIRED'
            ? 'Este link expirou.'
            : 'Este link é inválido ou já foi usado.'}{' '}
          Entre na sua conta para receber um novo link.
        </Alert>
      ) : (
        <Alert tone="success">Tudo certo! Seu e-mail foi confirmado.</Alert>
      )}
      <ButtonLink to="/" className="w-full">
        Continuar
      </ButtonLink>
    </AuthLayout>
  );
}
