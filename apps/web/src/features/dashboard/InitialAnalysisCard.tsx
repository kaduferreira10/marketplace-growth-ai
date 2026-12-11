import { Sparkles } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { useGenerateInitialAnalysis, useInitialAnalysis } from '../strategist/use-strategist';

function List({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="space-y-1">
      <h3 className="text-sm font-semibold">{title}</h3>
      <ul className="list-disc space-y-1 pl-5 text-sm">
        {items.map((item) => (
          <li key={item} className="break-words">
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Análise inicial do estrategista (RN-02.3): gerada uma única vez depois do diagnóstico.
 * Se a geração falhar, o restante do app segue normal e dá para tentar de novo (RN-02.4).
 */
export function InitialAnalysisCard() {
  const analysis = useInitialAnalysis();
  const generate = useGenerateInitialAnalysis();
  const requested = useRef(false);

  useEffect(() => {
    if (analysis.data === null && !requested.current) {
      requested.current = true;
      generate.mutate();
    }
  }, [analysis.data, generate]);

  if (analysis.isError) return null;
  const data = analysis.data ?? generate.data;

  return (
    <Card className="space-y-3">
      <h2 className="flex items-center gap-2 font-semibold">
        <Sparkles className="size-5 text-brand-600" aria-hidden="true" />
        Análise inicial do estrategista
      </h2>
      {data ? (
        <>
          <p className="text-sm break-words">{data.profileSummary}</p>
          <List title="Pontos de atenção" items={data.attentionPoints} />
          <List title="Primeiros passos" items={data.firstSteps} />
        </>
      ) : generate.isError ? (
        <>
          <Alert tone="error">{generate.error.message}</Alert>
          <Button variant="secondary" className="w-full" onClick={() => generate.mutate()}>
            Tentar de novo
          </Button>
        </>
      ) : (
        <p className="text-sm text-text-muted">Preparando sua análise…</p>
      )}
    </Card>
  );
}
