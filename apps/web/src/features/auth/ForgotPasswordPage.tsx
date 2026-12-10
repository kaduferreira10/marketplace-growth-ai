import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { AuthLayout, linkClass } from '../../components/layout/AuthLayout';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { TextField } from '../../components/ui/TextField';
import { authClient } from '../../lib/auth-client';
import { authErrorMessage } from '../../lib/auth-errors';

export function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    const { error } = await authClient.requestPasswordReset({
      email: String(form.get('email')),
      redirectTo: '/redefinir-senha',
    });
    setPending(false);
    if (error) return setError(authErrorMessage(error));
    setSent(true);
  }

  return (
    <AuthLayout
      title="Esqueci minha senha"
      subtitle="Enviaremos um link para você criar uma nova senha."
      footer={
        <Link to="/entrar" className={linkClass}>
          Voltar para Entrar
        </Link>
      }
    >
      {sent ? (
        // Mesma mensagem exista ou não a conta, para não revelar quais e-mails estão cadastrados.
        <Alert tone="success">
          Se houver uma conta com este e-mail, você receberá o link em instantes. Ele vale por 1
          hora. Confira também a caixa de spam.
        </Alert>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <Alert tone="error">{error}</Alert>}
          <TextField label="E-mail" name="email" type="email" autoComplete="email" required />
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? 'Enviando…' : 'Enviar link'}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
