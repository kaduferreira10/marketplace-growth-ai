import {
  businessUpdateSchema,
  diagnosticAnswersSchema,
  formatCents,
  MARKETPLACE_LABELS,
  SALES_EXPERIENCE_LABELS,
  type DiagnosticDraft,
} from '@mgai/shared';
import { useState } from 'react';
import { PageHeader } from '../../components/layout/PageHeader';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ErrorBlock, LoadingBlock } from '../../components/ui/QueryState';
import { TextArea } from '../../components/ui/TextArea';
import { TextField } from '../../components/ui/TextField';
import { STEPS } from '../diagnostic/steps';
import { useDiagnostic } from '../diagnostic/use-diagnostic';
import { firstIssue, FormCard } from '../../components/ui/EditableList';
import { BACK_TO_BUSINESS } from './sections';
import { useBusiness, useUpdateBusiness, useUpdateDiagnosticAnswers } from './use-business';

type Business = NonNullable<ReturnType<typeof useBusiness>['data']>;

const yesNo = (value: boolean | undefined) => (value === undefined ? '—' : value ? 'Sim' : 'Não');

function answerRows(a: DiagnosticDraft): [string, string][] {
  return [
    ['Experiência', a.salesExperience ? SALES_EXPERIENCE_LABELS[a.salesExperience] : '—'],
    ['Marketplaces', a.marketplaces?.map((m) => MARKETPLACE_LABELS[m]).join(', ') ?? '—'],
    [
      'Capital para começar',
      a.capitalAvailableCents !== undefined ? formatCents(a.capitalAvailableCents) : '—',
    ],
    ['Tempo por semana', a.hoursPerWeek !== undefined ? `${a.hoursPerWeek} h` : '—'],
    [
      'Objetivo de faturamento mensal',
      a.revenueGoalCents !== undefined ? formatCents(a.revenueGoalCents) : '—',
    ],
    ['Nichos de interesse', a.nichesOfInterest?.join(', ') ?? '—'],
    ['Já tem produtos', yesNo(a.hasProducts)],
    ['Já tem fornecedores', yesNo(a.hasSuppliers)],
    ['Principais dificuldades', a.mainDifficulties?.join(', ') ?? '—'],
  ];
}

function DataList({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="divide-y divide-border text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="grid gap-1 py-2.5 sm:grid-cols-2">
          <dt className="text-text-muted">{label}</dt>
          <dd className="font-medium break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function BusinessCard({ business }: { business: Business }) {
  const update = useUpdateBusiness();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    name: business.name,
    niche: business.niche ?? '',
    description: business.description ?? '',
  });

  if (!editing) {
    return (
      <Card className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-semibold">Seu negócio</h2>
          <Button variant="secondary" onClick={() => setEditing(true)}>
            Editar
          </Button>
        </div>
        <DataList
          rows={[
            ['Nome', business.name],
            ['Nicho principal', business.niche ?? '—'],
            ['Descrição', business.description ?? '—'],
          ]}
        />
      </Card>
    );
  }

  async function submit() {
    const parsed = businessUpdateSchema.safeParse(form);
    if (!parsed.success) return firstIssue(parsed);
    await update.mutateAsync(parsed.data);
    setEditing(false);
    return null;
  }

  return (
    <FormCard title="Seu negócio" onSubmit={submit} onCancel={() => setEditing(false)}>
      <TextField
        label="Nome do negócio"
        value={form.name}
        onChange={(e) => setForm({ ...form, name: e.target.value })}
      />
      <TextField
        label="Nicho principal (opcional)"
        hint="O tipo de produto em que você quer focar."
        value={form.niche}
        onChange={(e) => setForm({ ...form, niche: e.target.value })}
      />
      <TextArea
        label="Descrição (opcional)"
        value={form.description}
        onChange={(e) => setForm({ ...form, description: e.target.value })}
      />
    </FormCard>
  );
}

function DiagnosticCard({ answers }: { answers: DiagnosticDraft }) {
  const update = useUpdateDiagnosticAnswers();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<DiagnosticDraft>(answers);
  const [saved, setSaved] = useState(false);

  if (!editing) {
    return (
      <Card className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-semibold">Seu perfil empreendedor</h2>
          <Button
            variant="secondary"
            onClick={() => {
              setDraft(answers);
              setSaved(false);
              setEditing(true);
            }}
          >
            Editar
          </Button>
        </div>
        {saved && <Alert tone="success">Respostas atualizadas.</Alert>}
        <DataList rows={answerRows(answers)} />
      </Card>
    );
  }

  async function submit() {
    const parsed = diagnosticAnswersSchema.safeParse(draft);
    if (!parsed.success) return firstIssue(parsed);
    await update.mutateAsync(parsed.data);
    setSaved(true);
    setEditing(false);
    return null;
  }

  return (
    <FormCard title="Seu perfil empreendedor" onSubmit={submit} onCancel={() => setEditing(false)}>
      <p className="text-sm text-text-muted">
        Marketplaces podem ser acrescentados (cada um ganha sua jornada), mas não removidos depois
        que a jornada começou.
      </p>
      {STEPS.map((step) => (
        <fieldset key={step.title} className="space-y-2 border-t border-border pt-4">
          <legend className="sr-only">{step.title}</legend>
          <p className="font-medium" aria-hidden="true">
            {step.title}
          </p>
          {step.render({
            answers: draft,
            update: (patch) => setDraft((d) => ({ ...d, ...patch })),
          })}
        </fieldset>
      ))}
    </FormCard>
  );
}

export function ProfilePage() {
  const business = useBusiness();
  const diagnostic = useDiagnostic();

  return (
    <>
      <PageHeader title="Perfil" back={BACK_TO_BUSINESS} />
      {business.isPending || diagnostic.isPending ? (
        <LoadingBlock />
      ) : business.isError || diagnostic.isError ? (
        <ErrorBlock
          onRetry={() => {
            void business.refetch();
            void diagnostic.refetch();
          }}
        />
      ) : (
        <div className="space-y-4">
          <BusinessCard business={business.data} />
          <DiagnosticCard answers={diagnostic.data.answers} />
        </div>
      )}
    </>
  );
}
