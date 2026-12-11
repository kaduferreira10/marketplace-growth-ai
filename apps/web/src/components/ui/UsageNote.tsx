import { Alert } from './Alert';

const dateFormat = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});

export interface Usage {
  used: number;
  limit: number;
  plan: 'FREE' | 'PRO';
  resetsAt: string;
  simulated: boolean;
}

/** Uso do mês de um recurso de IA (RN-11) e aviso do modo simulado. */
export function UsageNote({ usage, unit }: { usage: Usage | undefined; unit: string }) {
  if (!usage) return null;
  const { used, limit, plan, resetsAt, simulated } = usage;
  return (
    <div className="space-y-2">
      {simulated && (
        <Alert>
          <strong>Modo simulado:</strong> o conteúdo ainda não é gerado por inteligência artificial
          e nenhum dado é enviado a um fornecedor de IA.
        </Alert>
      )}
      <p className="text-xs text-text-muted">
        {used} de {limit} {unit} usadas neste mês (plano {plan === 'PRO' ? 'Pro' : 'Gratuito'}).
        Renova em {dateFormat.format(new Date(resetsAt))}.
      </p>
    </div>
  );
}
