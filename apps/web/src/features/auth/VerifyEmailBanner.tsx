import { useState } from 'react';
import { Alert } from '../../components/ui/Alert';
import { authClient } from '../../lib/auth-client';
import { authErrorMessage } from '../../lib/auth-errors';

/** Aviso para quem ainda não confirmou o e-mail (a IA exigirá a confirmação — D-020). */
export function VerifyEmailBanner({ email }: { email: string }) {
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState<string | null>(null);

  async function resend() {
    setState('sending');
    setError(null);
    const { error } = await authClient.sendVerificationEmail({
      email,
      callbackURL: '/email-confirmado',
    });
    if (error) {
      setState('idle');
      return setError(authErrorMessage(error));
    }
    setState('sent');
  }

  return (
    <Alert tone={error ? 'error' : 'info'}>
      <p>
        Confirme seu e-mail <strong className="break-all">{email}</strong> para liberar todos os
        recursos.
      </p>
      {error && <p className="mt-1">{error}</p>}
      {state === 'sent' ? (
        <p className="mt-2 font-medium">Link reenviado. Confira sua caixa de entrada e o spam.</p>
      ) : (
        <button
          type="button"
          onClick={resend}
          disabled={state === 'sending'}
          className="mt-2 min-h-11 font-semibold underline underline-offset-2 disabled:opacity-60"
        >
          {state === 'sending' ? 'Enviando…' : 'Reenviar link de confirmação'}
        </button>
      )}
    </Alert>
  );
}
