export function ProgressBar({ percent, label }: { percent: number; label: string }) {
  return (
    <div
      className="h-2 overflow-hidden rounded-full bg-border"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-label={label}
    >
      <div
        className="h-full rounded-full bg-brand-600 transition-all"
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
