import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Card } from '../ui/Card';

interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}

/** Moldura das telas públicas (entrar, cadastro, senha). Mobile-first: coluna única. */
export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 px-5 py-10">
      <header className="space-y-2">
        <Link to="/" className="text-sm font-semibold text-brand-600">
          Marketplace Growth AI
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="text-text-muted">{subtitle}</p>}
      </header>
      <Card className="space-y-4">{children}</Card>
      {footer && <div className="text-center text-sm text-text-muted">{footer}</div>}
    </main>
  );
}

export const linkClass = 'font-medium text-brand-600 underline-offset-2 hover:underline';
