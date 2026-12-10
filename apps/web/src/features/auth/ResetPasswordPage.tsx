import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { AuthLayout, linkClass } from '../../components/layout/AuthLayout';
import { Alert } from '../../components/ui/Alert';
import { Button, ButtonLink } from '../../components/ui/Button';
import { TextField } from '../../components/ui/TextField';
import { authClient } from '../../lib/auth-client';
import { authErrorMessage } from '../../lib/auth-errors';

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    const form = new FormData(event.currentTarget);
    const newPassword = String(form.get('password'));
    if (newPassword !== String(form.get('confirm'))) {
      return setError('As senhas não conferem.');
    }
    setPending(true);
    setError(null);
    const { error } = await authClient.resetPassword({ token, newPassword });
    setPending(false);
    if (error) return setError(authErrorMessage(error));
    setDone(true);
  }

  const invalidLink = !token || params.has('error');

  return (
    <AuthLayout
      title="Criar nova senha"
      footer={
        <Link to="/entrar" className={linkClass}>
          Voltar para Entrar
        </Link>
      }
    >
      {done ? (
        <>
          <Alert tone="success">
            Senha alterada. Por segurança, encerramos as sessões abertas em outros aparelhos.
          </Alert>
          <ButtonLink to="/entrar" className="w-full">
            Entrar com a nova senha
          </ButtonLink>
        </>
      ) : invalidLink ? (
        <>
          <Alert tone="error">{authErrorMessage({ code: 'INVALID_TOKEN' })}</Alert>
          <Link to="/esqueci-senha" className={`block text-center text-sm ${linkClass}`}>
            Solicitar novo link
          </Link>
        </>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <Alert tone="error">{error}</Alert>}
          <TextField
            label="Nova senha"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            maxLength={128}
            hint="Mínimo de 8 caracteres."
          />
          <TextField
            label="Confirme a nova senha"
            name="confirm"
            type="password"
            autoComplete="new-password"
            required
          />
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? 'Salvando…' : 'Salvar nova senha'}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
