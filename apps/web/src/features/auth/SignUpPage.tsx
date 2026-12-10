import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { AuthLayout, linkClass } from '../../components/layout/AuthLayout';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { TextField } from '../../components/ui/TextField';
import { authClient } from '../../lib/auth-client';
import { authErrorMessage } from '../../lib/auth-errors';
import { useRefreshMe } from './use-me';

export function SignUpPage() {
  const navigate = useNavigate();
  const refreshMe = useRefreshMe();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    const input = {
      name: String(form.get('name')).trim(),
      email: String(form.get('email')),
      password: String(form.get('password')),
      callbackURL: '/email-confirmado',
      // Campo extra validado no servidor: sem aceite, o cadastro é recusado (RN-01). Fica fora do
      // literal porque o tipo do cliente não conhece campos que não são gravados no usuário.
      acceptTerms: form.get('acceptTerms') === 'on',
    };
    const { error } = await authClient.signUp.email(input);
    setPending(false);
    if (error) return setError(authErrorMessage(error));
    await refreshMe();
    navigate('/', { replace: true });
  }

  return (
    <AuthLayout
      title="Criar conta"
      subtitle="Comece grátis. Leva menos de um minuto."
      footer={
        <>
          Já tem conta?{' '}
          <Link to="/entrar" className={linkClass}>
            Entrar
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <Alert tone="error">{error}</Alert>}
        <TextField label="Nome" name="name" autoComplete="name" required maxLength={100} />
        <TextField label="E-mail" name="email" type="email" autoComplete="email" required />
        <TextField
          label="Senha"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          maxLength={128}
          hint="Mínimo de 8 caracteres."
        />
        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            name="acceptTerms"
            required
            className="mt-0.5 size-5 shrink-0 accent-brand-600"
          />
          <span>
            Li e aceito os{' '}
            <Link to="/termos" target="_blank" className={linkClass}>
              termos de uso
            </Link>{' '}
            e a{' '}
            <Link to="/privacidade" target="_blank" className={linkClass}>
              política de privacidade
            </Link>
            .
          </span>
        </label>
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? 'Criando conta…' : 'Criar conta'}
        </Button>
      </form>
    </AuthLayout>
  );
}
