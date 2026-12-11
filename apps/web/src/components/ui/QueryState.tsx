import { Alert } from './Alert';
import { Button } from './Button';

/** Carregamento dentro de uma página. */
export function LoadingBlock({ label = 'Carregando…' }: { label?: string }) {
  return (
    <div className="space-y-3" role="status" aria-label={label}>
      <div className="h-24 animate-pulse rounded-card bg-border/60" />
      <div className="h-24 animate-pulse rounded-card bg-border/60" />
    </div>
  );
}

/** Erro de carregamento com opção de tentar novamente. */
export function ErrorBlock({ onRetry }: { onRetry?: () => void }) {
  return (
    <div className="space-y-3">
      <Alert tone="error">Não foi possível carregar. Verifique sua conexão.</Alert>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          Tentar novamente
        </Button>
      )}
    </div>
  );
}
