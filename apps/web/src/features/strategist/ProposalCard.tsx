import {
  describeProposal,
  formatCents,
  PRODUCT_STATUS_LABELS,
  type Proposal,
  type ProposalPayload,
} from '@mgai/shared';
import { Check, X } from 'lucide-react';
import { useState } from 'react';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { formatDate } from '../../lib/dates';
import { useResolveProposal } from './use-strategist';

const PLAN_TITLES = {
  GOAL: 'Nova meta',
  INVESTMENT: 'Novo investimento',
  DECISION: 'Nova decisão',
};

function title(p: ProposalPayload) {
  switch (p.type) {
    case 'UPDATE_BUSINESS':
      return 'Atualizar dados do negócio';
    case 'CREATE_PRODUCT':
      return 'Novo produto';
    case 'CREATE_SUPPLIER':
      return 'Novo fornecedor';
    case 'CREATE_PLAN_ITEM':
      return PLAN_TITLES[p.data.kind];
    case 'CREATE_TASK':
      return 'Nova tarefa';
    case 'ADD_FACT':
      return 'Guardar na memória do negócio';
  }
}

/** Campos da proposta em "rótulo: valor", só os preenchidos. */
function details(p: ProposalPayload): [string, string][] {
  const rows: [string, string | null | undefined][] = (() => {
    switch (p.type) {
      case 'UPDATE_BUSINESS':
        return [
          ['Nome', p.data.name],
          ['Nicho', p.data.niche],
          ['Descrição', p.data.description],
        ];
      case 'CREATE_PRODUCT':
        return [
          ['Nome', p.data.name],
          ['Situação', p.data.status && PRODUCT_STATUS_LABELS[p.data.status]],
          ['Custo', p.data.costCents != null ? formatCents(p.data.costCents) : null],
          ['Descrição', p.data.description],
        ];
      case 'CREATE_SUPPLIER':
        return [
          ['Nome', p.data.name],
          ['Contato', p.data.contact],
          ['Onde encontrou', p.data.channel],
          ['Observações', p.data.notes],
        ];
      case 'CREATE_PLAN_ITEM':
        return [
          ['Título', p.data.title],
          ['Valor', p.data.amountCents != null ? formatCents(p.data.amountCents) : null],
          ['Data', p.data.targetDate && formatDate(p.data.targetDate)],
          ['Detalhes', p.data.description],
        ];
      case 'CREATE_TASK':
        return [
          ['Título', p.data.title],
          ['Prazo', p.data.dueDate && formatDate(p.data.dueDate)],
          ['Descrição', p.data.description],
        ];
      case 'ADD_FACT':
        return [['Fato', p.data.text]];
    }
  })();
  return rows.filter((r): r is [string, string] => Boolean(r[1]));
}

const STATUS_TEXT: Record<Proposal['status'], string> = {
  PENDING: 'Aguardando',
  ACCEPTED: 'Confirmada',
  REJECTED: 'Descartada',
};

/** Sugestão do estrategista: só vira dado se o usuário confirmar (RN-05). */
export function ProposalCard({ messageId, proposal }: { messageId: string; proposal: Proposal }) {
  const resolve = useResolveProposal();
  const [error, setError] = useState<string | null>(null);
  const pending = proposal.status === 'PENDING';

  async function act(action: 'accept' | 'reject') {
    setError(null);
    try {
      await resolve.mutateAsync({ messageId, proposalId: proposal.id, action });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível concluir.');
    }
  }

  return (
    <li
      aria-label={`Sugestão: ${describeProposal(proposal.payload)}`}
      className={`space-y-3 rounded-xl border bg-surface p-4 text-sm ${pending ? 'border-brand-500' : 'border-border'}`}
    >
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-semibold">{title(proposal.payload)}</p>
        {!pending && (
          <span className="shrink-0 text-xs font-semibold text-text-muted">
            {STATUS_TEXT[proposal.status]}
          </span>
        )}
      </div>
      <dl className="space-y-1">
        {details(proposal.payload).map(([label, value]) => (
          <div key={label} className="break-words">
            <dt className="inline text-text-muted">{label}: </dt>
            <dd className="inline">{value}</dd>
          </div>
        ))}
      </dl>
      {error && <Alert tone="error">{error}</Alert>}
      {pending && (
        <>
          <p className="text-xs text-text-muted">Nada é gravado sem a sua confirmação.</p>
          <div className="flex gap-2">
            <Button className="flex-1" disabled={resolve.isPending} onClick={() => act('accept')}>
              <Check className="mr-1.5 size-4" aria-hidden="true" />
              Confirmar
            </Button>
            <Button
              variant="secondary"
              className="flex-1"
              disabled={resolve.isPending}
              onClick={() => act('reject')}
            >
              <X className="mr-1.5 size-4" aria-hidden="true" />
              Descartar
            </Button>
          </div>
        </>
      )}
    </li>
  );
}
