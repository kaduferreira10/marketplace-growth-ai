type Status = 'loading' | 'ok' | 'error';

const styles: Record<Status, { dot: string; label: string }> = {
  loading: { dot: 'bg-text-muted animate-pulse', label: 'Verificando…' },
  ok: { dot: 'bg-success', label: 'Conectado' },
  error: { dot: 'bg-danger', label: 'Indisponível' },
};

export function StatusBadge({ status }: { status: Status }) {
  const { dot, label } = styles[status];
  return (
    <span className="inline-flex items-center gap-2 text-sm text-text-muted" role="status">
      <span className={`size-2.5 rounded-full ${dot}`} aria-hidden="true" />
      {label}
    </span>
  );
}
