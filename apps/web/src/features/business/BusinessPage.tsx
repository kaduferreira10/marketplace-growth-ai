import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { PageHeader } from '../../components/layout/PageHeader';
import { useDashboard } from '../dashboard/use-dashboard';
import { BUSINESS_SECTIONS } from './sections';

/** Meu negócio: entrada para perfil, cadastros, planejamento, tarefas e histórico. */
export function BusinessPage() {
  const dashboard = useDashboard();

  return (
    <>
      <PageHeader
        title="Meu negócio"
        description={dashboard.data?.business?.name ?? 'Informações do seu negócio.'}
      />
      <ul className="grid gap-3 sm:grid-cols-2">
        {BUSINESS_SECTIONS.map(({ path, title, description, icon: Icon }) => (
          <li key={path}>
            <Link
              to={`/meu-negocio/${path}`}
              className="flex min-h-16 items-center gap-3 rounded-card border border-border bg-surface p-4 shadow-sm hover:border-brand-500"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{title}</span>
                <span className="block text-sm text-text-muted">{description}</span>
              </span>
              <ChevronRight className="size-5 shrink-0 text-text-muted" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
