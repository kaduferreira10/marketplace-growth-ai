import {
  formatCents,
  PLAN_ITEM_STATUS_LABELS,
  PLAN_ITEM_STATUSES,
  planItemInputSchema,
  type PlanItemKind,
  type PlanItemStatus,
} from '@mgai/shared';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { PageHeader } from '../../components/layout/PageHeader';
import { Alert } from '../../components/ui/Alert';
import { Card } from '../../components/ui/Card';
import { MoneyField } from '../../components/ui/MoneyField';
import { ErrorBlock, LoadingBlock } from '../../components/ui/QueryState';
import { SelectField } from '../../components/ui/SelectField';
import { TextArea } from '../../components/ui/TextArea';
import { TextField } from '../../components/ui/TextField';
import { EditableList, firstIssue, FormCard } from '../../components/ui/EditableList';
import { formatDate, today } from '../../lib/dates';
import { BACK_TO_BUSINESS } from './sections';
import {
  useCreatePlanItem,
  useDeletePlanItem,
  usePlan,
  useUpdatePlanItem,
  type PlanItem,
} from './use-business';

/** Textos de cada tipo (RN-10.2 a RN-10.4). */
const KINDS: Record<
  PlanItemKind,
  {
    tab: string;
    add: string;
    empty: string;
    title: string;
    description: string;
    amount: string | null;
    date: string | null;
  }
> = {
  GOAL: {
    tab: 'Metas',
    add: 'Adicionar meta',
    empty: 'Nenhuma meta ainda. Ex.: "Fazer a primeira venda".',
    title: 'Meta',
    description: 'Detalhes (opcional)',
    amount: 'Valor da meta (R$, opcional)',
    date: 'Data-alvo (opcional)',
  },
  INVESTMENT: {
    tab: 'Investimentos',
    add: 'Adicionar investimento',
    empty: 'Nenhum investimento planejado. Liste o que pretende comprar para começar.',
    title: 'Item',
    description: 'Detalhes (opcional)',
    amount: 'Valor (R$)',
    date: null,
  },
  DECISION: {
    tab: 'Decisões',
    add: 'Registrar decisão',
    empty: 'Nenhuma decisão registrada. Anote o que decidiu e por quê.',
    title: 'Decisão',
    description: 'Por que você decidiu assim? (opcional)',
    amount: null,
    date: 'Data da decisão',
  },
};
const KIND_ORDER: PlanItemKind[] = ['GOAL', 'INVESTMENT', 'DECISION'];
const STATUS_OPTIONS = PLAN_ITEM_STATUSES.map((value) => ({
  value,
  label: PLAN_ITEM_STATUS_LABELS[value],
}));

function PlanItemForm({
  kind,
  item,
  close,
}: {
  kind: PlanItemKind;
  item: PlanItem | null;
  close: () => void;
}) {
  const text = KINDS[kind];
  const create = useCreatePlanItem();
  const update = useUpdatePlanItem();
  const [form, setForm] = useState({
    title: item?.title ?? '',
    description: item?.description ?? '',
    targetDate: item?.targetDate ?? (kind === 'DECISION' ? today() : ''),
    status: (item?.status ?? 'ACTIVE') as PlanItemStatus,
  });
  const [amount, setAmount] = useState({ cents: item?.amountCents ?? undefined, text: '' });
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  async function submit() {
    if (amount.cents === undefined && amount.text.trim() !== '') return 'Valor inválido.';
    const parsed = planItemInputSchema.safeParse({
      kind,
      title: form.title,
      description: form.description,
      amountCents: text.amount ? (amount.cents ?? null) : null,
      targetDate: text.date ? form.targetDate || null : null,
      status: form.status,
    });
    if (!parsed.success) return firstIssue(parsed);
    if (kind === 'INVESTMENT' && parsed.data.amountCents == null) return 'Informe o valor.';
    if (item) {
      // Na edição o tipo não muda (a API recusa o campo).
      const { title, description, amountCents, targetDate, status } = parsed.data;
      await update.mutateAsync({
        id: item.id,
        title,
        description,
        amountCents,
        targetDate,
        status,
      });
    } else await create.mutateAsync(parsed.data);
    close();
    return null;
  }

  return (
    <FormCard
      title={item ? `Editar ${text.title.toLowerCase()}` : text.add}
      onSubmit={submit}
      onCancel={close}
    >
      <TextField
        label={text.title}
        value={form.title}
        onChange={(e) => set({ title: e.target.value })}
      />
      {text.amount && (
        <MoneyField
          label={text.amount}
          cents={amount.cents}
          onChange={(cents, value) => setAmount({ cents, text: value })}
        />
      )}
      {text.date && (
        <TextField
          label={text.date}
          type="date"
          value={form.targetDate}
          onChange={(e) => set({ targetDate: e.target.value })}
        />
      )}
      <TextArea
        label={text.description}
        value={form.description}
        onChange={(e) => set({ description: e.target.value })}
      />
      {item && kind !== 'DECISION' && (
        <SelectField
          label="Situação"
          options={STATUS_OPTIONS}
          value={form.status}
          onChange={(e) => set({ status: e.target.value as PlanItemStatus })}
        />
      )}
    </FormCard>
  );
}

/** Total planejado comparado ao capital informado no diagnóstico (RN-10.3). */
function InvestmentSummary({ total, capital }: { total: number; capital: number | null }) {
  return (
    <Card className="space-y-2">
      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-text-muted">Total planejado</dt>
          <dd className="text-lg font-semibold">{formatCents(total)}</dd>
        </div>
        <div>
          <dt className="text-text-muted">Capital disponível</dt>
          <dd className="text-lg font-semibold">
            {capital === null ? 'não informado' : formatCents(capital)}
          </dd>
        </div>
      </dl>
      {capital !== null && total > capital && (
        <Alert tone="error">
          O total planejado passa {formatCents(total - capital)} do capital que você informou.
        </Alert>
      )}
      <p className="text-xs text-text-muted">
        Itens cancelados não entram no total. O capital vem do seu perfil.
      </p>
    </Card>
  );
}

export function PlanPage() {
  const [params, setParams] = useSearchParams();
  const kind = KIND_ORDER.find((k) => k === params.get('tipo')) ?? 'GOAL';
  const plan = usePlan(kind);
  const remove = useDeletePlanItem();

  return (
    <>
      <PageHeader
        title="Planejamento"
        description="Metas, investimentos e decisões do seu negócio."
        back={BACK_TO_BUSINESS}
      />
      <div
        role="tablist"
        aria-label="Tipo"
        className="mb-4 grid grid-cols-3 gap-1 rounded-lg bg-surface-muted p-1"
      >
        {KIND_ORDER.map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={k === kind}
            onClick={() => setParams({ tipo: k }, { replace: true })}
            className={`min-h-10 rounded-md px-2 text-sm font-medium ${
              k === kind ? 'bg-surface shadow-sm' : 'text-text-muted'
            }`}
          >
            {KINDS[k].tab}
          </button>
        ))}
      </div>
      {plan.isPending ? (
        <LoadingBlock />
      ) : plan.isError ? (
        <ErrorBlock onRetry={() => plan.refetch()} />
      ) : (
        <div className="space-y-4">
          {kind === 'INVESTMENT' && (
            <InvestmentSummary
              total={plan.data.investmentTotalCents}
              capital={plan.data.capitalAvailableCents}
            />
          )}
          <EditableList
            key={kind}
            items={plan.data.items}
            addLabel={KINDS[kind].add}
            empty={KINDS[kind].empty}
            renderForm={(item, close) => <PlanItemForm kind={kind} item={item} close={close} />}
            onDelete={(item) => remove.mutateAsync(item.id)}
            deleteMessage={(item) => `Excluir "${item.title}"?`}
            renderItem={(item) => (
              <>
                <p
                  className={`font-semibold break-words ${item.status === 'CANCELED' ? 'text-text-muted line-through' : ''}`}
                >
                  {item.title}
                </p>
                <p className="text-text-muted">
                  {[
                    item.amountCents !== null && formatCents(item.amountCents),
                    item.targetDate && formatDate(item.targetDate),
                    kind !== 'DECISION' && PLAN_ITEM_STATUS_LABELS[item.status],
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                {item.description && (
                  <p className="text-text-muted break-words">{item.description}</p>
                )}
              </>
            )}
          />
        </div>
      )}
    </>
  );
}
