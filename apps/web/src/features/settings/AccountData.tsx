import { useQueryClient } from '@tanstack/react-query';
import { Download, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { TextField } from '../../components/ui/TextField';
import { authClient } from '../../lib/auth-client';
import { authErrorMessage } from '../../lib/auth-errors';

/** Baixa todos os dados da conta em JSON (RN-13.2). */
function ExportButton() {
  const [state, setState] = useState<'idle' | 'loading' | 'error'>('idle');

  async function download() {
    setState('loading');
    try {
      const res = await fetch('/api/account/export');
      if (!res.ok) throw new Error();
      const name =
        /filename="([^"]+)"/.exec(res.headers.get('content-disposition') ?? '')?.[1] ??
        'meus-dados.json';
      const url = URL.createObjectURL(await res.blob());
      const link = Object.assign(document.createElement('a'), { href: url, download: name });
      link.click();
      URL.revokeObjectURL(url);
      setState('idle');
    } catch {
      setState('error');
    }
  }

  return (
    <div className="space-y-2">
      <Button
        variant="secondary"
        className="w-full"
        onClick={download}
        disabled={state === 'loading'}
      >
        <Download className="mr-1.5 size-4" aria-hidden="true" />
        {state === 'loading' ? 'Preparando…' : 'Baixar meus dados'}
      </Button>
      {state === 'error' && (
        <Alert tone="error">Não foi possível baixar agora. Tente novamente.</Alert>
      )}
    </div>
  );
}

/** Exclusão definitiva da conta, com a senha (RN-13.2). */
function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!password) return setError('Informe sua senha para excluir a conta.');
    setError(null);
    setPending(true);
    const { error: err } = await authClient.deleteUser({ password });
    if (err) {
      setPending(false);
      return setError(authErrorMessage(err));
    }
    queryClient.clear();
    navigate('/entrar?conta=excluida', { replace: true });
  }

  if (!open) {
    return (
      <Button variant="secondary" className="w-full text-red-700" onClick={() => setOpen(true)}>
        <Trash2 className="mr-1.5 size-4" aria-hidden="true" />
        Excluir minha conta
      </Button>
    );
  }
  return (
    <form onSubmit={submit} className="space-y-3 rounded-lg border border-red-300 p-4" noValidate>
      <p className="text-sm font-semibold text-red-800">Excluir a conta definitivamente</p>
      <p className="text-sm">
        Todos os seus dados serão apagados — diagnóstico, jornadas, produtos, conversas, anúncios e
        histórico — e não poderão ser recuperados. Se quiser, baixe seus dados antes.
      </p>
      <TextField
        label="Sua senha"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      {error && <Alert tone="error">{error}</Alert>}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={() => setOpen(false)} disabled={pending}>
          Cancelar
        </Button>
        <Button type="submit" className="bg-red-700 hover:bg-red-800" disabled={pending}>
          {pending ? 'Excluindo…' : 'Excluir definitivamente'}
        </Button>
      </div>
    </form>
  );
}

/** Seus dados (LGPD): exportar e excluir a conta. */
export function AccountData() {
  return (
    <Card className="space-y-3">
      <h2 className="font-semibold">Seus dados</h2>
      <p className="text-sm text-text-muted">
        Baixe uma cópia de tudo o que você cadastrou (arquivo JSON) ou exclua a sua conta.
      </p>
      <ExportButton />
      <DeleteAccount />
    </Card>
  );
}
