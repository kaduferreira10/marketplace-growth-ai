import { Alert } from '../../components/ui/Alert';
import { useStrategistUsage } from './use-strategist';

const dateFormat = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});

/** Consultas usadas no mês e aviso do modo simulado. */
export function UsageNote() {
  const usage = useStrategistUsage();
  if (!usage.data) return null;
  const { used, limit, plan, resetsAt, simulated } = usage.data;
  return (
    <div className="space-y-2">
      {simulated && (
        <Alert>
          <strong>Modo simulado:</strong> as respostas ainda não são geradas por inteligência
          artificial e nenhum dado é enviado a um fornecedor de IA.
        </Alert>
      )}
      <p className="text-xs text-text-muted">
        {used} de {limit} consultas usadas neste mês (plano {plan === 'PRO' ? 'Pro' : 'Gratuito'}).
        Renova em {dateFormat.format(new Date(resetsAt))}.
      </p>
    </div>
  );
}
