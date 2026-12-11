import type { ReactNode } from 'react';

export function PageHeader({ title, description }: { title: ReactNode; description?: string }) {
  return (
    <header className="mb-6 space-y-1">
      <h1 className="text-2xl font-bold tracking-tight break-words">{title}</h1>
      {description && <p className="text-text-muted">{description}</p>}
    </header>
  );
}
