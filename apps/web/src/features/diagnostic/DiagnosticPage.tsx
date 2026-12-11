import {
  diagnosticAnswersSchema,
  type DiagnosticAnswers,
  type DiagnosticDraft,
} from '@mgai/shared';
import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ErrorBlock } from '../../components/ui/QueryState';
import { FullPageSpinner } from '../../components/ui/Spinner';
import { STEPS, type Step } from './steps';
import { useCompleteDiagnostic, useDiagnostic, useSaveDiagnosticDraft } from './use-diagnostic';

/** Valida só as perguntas do passo; devolve a primeira mensagem de erro, se houver. */
function validateStep(step: Step, answers: DiagnosticDraft): string | null {
  const mask: Partial<Record<keyof DiagnosticAnswers, true>> = Object.fromEntries(
    step.fields.map((field) => [field, true]),
  );
  const result = diagnosticAnswersSchema.pick(mask).safeParse(answers);
  return result.success ? null : (result.error.issues[0]?.message ?? 'Resposta inválida.');
}

/** Retoma no primeiro passo ainda não respondido (RN-02.1). */
function firstPendingStep(answers: DiagnosticDraft) {
  const index = STEPS.findIndex((step) => validateStep(step, answers) !== null);
  return index === -1 ? STEPS.length - 1 : index;
}

function pickFields(step: Step, answers: DiagnosticDraft): DiagnosticDraft {
  return Object.fromEntries(step.fields.map((field) => [field, answers[field]]));
}

export function DiagnosticPage() {
  const diagnostic = useDiagnostic();

  if (diagnostic.isPending) return <FullPageSpinner />;
  if (diagnostic.isError) {
    return (
      <main className="mx-auto max-w-md px-5 py-10">
        <ErrorBlock onRetry={() => diagnostic.refetch()} />
      </main>
    );
  }
  if (diagnostic.data.completed) return <Navigate to="/" replace />;
  return <DiagnosticWizard initial={diagnostic.data.answers} />;
}

function DiagnosticWizard({ initial }: { initial: DiagnosticDraft }) {
  const navigate = useNavigate();
  const [answers, setAnswers] = useState<DiagnosticDraft>(initial);
  const [index, setIndex] = useState(() => firstPendingStep(initial));
  const [error, setError] = useState<string | null>(null);
  const saveDraft = useSaveDiagnosticDraft();
  const completeDiagnostic = useCompleteDiagnostic();

  const step = STEPS[index]!;
  const isLast = index === STEPS.length - 1;
  const pending = saveDraft.isPending || completeDiagnostic.isPending;

  function update(patch: DiagnosticDraft) {
    setError(null);
    setAnswers((current) => ({ ...current, ...patch }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const stepError = validateStep(step, answers);
    if (stepError) return setError(stepError);

    try {
      if (isLast) {
        const parsed = diagnosticAnswersSchema.safeParse(answers);
        if (!parsed.success) {
          // Alguma resposta anterior ficou inválida: volta ao passo dela.
          setIndex(firstPendingStep(answers));
          return setError(parsed.error.issues[0]?.message ?? 'Revise suas respostas.');
        }
        await completeDiagnostic.mutateAsync(parsed.data);
        navigate('/', { replace: true });
      } else {
        await saveDraft.mutateAsync(pickFields(step, answers));
        setIndex(index + 1);
        window.scrollTo({ top: 0 });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar. Tente novamente.');
    }
  }

  function back() {
    setError(null);
    setIndex(index - 1);
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col gap-6 px-5 py-8">
      <header className="space-y-3">
        <p className="text-sm font-semibold text-brand-600">Diagnóstico inicial</p>
        <div
          className="h-2 overflow-hidden rounded-full bg-border"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={STEPS.length}
          aria-valuenow={index + 1}
          aria-label={`Passo ${index + 1} de ${STEPS.length}`}
        >
          <div
            className="h-full rounded-full bg-brand-600 transition-all"
            style={{ width: `${((index + 1) / STEPS.length) * 100}%` }}
          />
        </div>
        <p className="text-sm text-text-muted">
          Passo {index + 1} de {STEPS.length}
          {index === 0 && ' · Suas respostas ficam salvas a cada passo.'}
        </p>
      </header>

      <form onSubmit={handleSubmit} className="space-y-6" noValidate>
        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight">{step.title}</h1>
          {step.description && <p className="text-sm text-text-muted">{step.description}</p>}
        </div>

        <Card>{step.render({ answers, update })}</Card>

        {error && <Alert tone="error">{error}</Alert>}

        <div className="flex gap-3">
          {index > 0 && (
            <Button variant="secondary" onClick={back} disabled={pending} className="flex-1">
              Voltar
            </Button>
          )}
          <Button type="submit" disabled={pending} className="flex-[2]">
            {pending ? 'Salvando…' : isLast ? 'Concluir diagnóstico' : 'Continuar'}
          </Button>
        </div>
      </form>
    </main>
  );
}
