import {
  formatCents,
  MARKETPLACE_LABELS,
  SALES_EXPERIENCE_LABELS,
  type DiagnosticDraft,
} from '@mgai/shared';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card } from '../../components/ui/Card';
import { ErrorBlock, LoadingBlock } from '../../components/ui/QueryState';
import { useDashboard } from '../dashboard/use-dashboard';
import { useDiagnostic } from '../diagnostic/use-diagnostic';

const yesNo = (value: boolean | undefined) => (value === undefined ? '—' : value ? 'Sim' : 'Não');

function rows(a: DiagnosticDraft): [string, string][] {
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

/** Meu negócio: por enquanto, as respostas do diagnóstico (edição e cadastros na Etapa 6). */
export function BusinessPage() {
  const diagnostic = useDiagnostic();
  const dashboard = useDashboard();

  return (
    <>
      <PageHeader
        title="Meu negócio"
        description={dashboard.data?.business?.name ?? 'Informações do seu negócio.'}
      />
      {diagnostic.isPending ? (
        <LoadingBlock />
      ) : diagnostic.isError ? (
        <ErrorBlock onRetry={() => diagnostic.refetch()} />
      ) : (
        <div className="space-y-4">
          <Card className="space-y-4">
            <h2 className="font-semibold">Seu perfil empreendedor</h2>
            <dl className="divide-y divide-border text-sm">
              {rows(diagnostic.data.answers).map(([label, value]) => (
                <div key={label} className="grid gap-1 py-2.5 sm:grid-cols-2">
                  <dt className="text-text-muted">{label}</dt>
                  <dd className="font-medium break-words">{value}</dd>
                </div>
              ))}
            </dl>
          </Card>
          <p className="text-sm text-text-muted">
            Em breve: editar estas respostas e cadastrar produtos, custos, fornecedores e metas.
          </p>
        </div>
      )}
    </>
  );
}
