import { Calculator, ChevronRight, Megaphone, Percent, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';
import { PageHeader } from '../../components/layout/PageHeader';

const TOOLS: { to: string | null; title: string; description: string; icon: LucideIcon }[] = [
  {
    to: '/ferramentas/precificacao',
    title: 'Calculadora de preço',
    description: 'Preço sugerido, lucro e margem, com simulações.',
    icon: Calculator,
  },
  {
    to: '/ferramentas/taxas',
    title: 'Taxas dos marketplaces',
    description: 'As taxas que você conferiu, com fonte e data.',
    icon: Percent,
  },
  {
    to: null,
    title: 'Gerador de anúncios',
    description: 'Em breve: títulos e descrições para Shopee e Mercado Livre.',
    icon: Megaphone,
  },
];

export function ToolsPage() {
  return (
    <>
      <PageHeader
        title="Ferramentas"
        description="Ferramentas práticas para o dia a dia da loja."
      />
      <ul className="grid gap-3 sm:grid-cols-2">
        {TOOLS.map(({ to, title, description, icon: Icon }) => {
          const content = (
            <>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{title}</span>
                <span className="block text-sm text-text-muted">{description}</span>
              </span>
            </>
          );
          const base =
            'flex min-h-16 items-center gap-3 rounded-card border border-border bg-surface p-4 shadow-sm';
          return (
            <li key={title}>
              {to ? (
                <Link to={to} className={`${base} hover:border-brand-500`}>
                  {content}
                  <ChevronRight className="size-5 shrink-0 text-text-muted" aria-hidden="true" />
                </Link>
              ) : (
                <div className={`${base} opacity-70`}>{content}</div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
