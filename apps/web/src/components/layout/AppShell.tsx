import { LogOut } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router';
import { useSignOut } from '../../features/auth/use-sign-out';
import { BOTTOM_NAV_ITEMS, NAV_ITEMS, SETTINGS_ITEM } from './nav';

/**
 * Estrutura da área logada. Celular: topo com Configurações e menu inferior fixo.
 * Telas médias em diante: menu lateral com as seis seções.
 */
export function AppShell() {
  const { signOut, pending } = useSignOut();
  const SettingsIcon = SETTINGS_ITEM.icon;

  return (
    <div className="min-h-dvh md:flex">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-border bg-surface px-3 py-5 md:flex">
        <Link to="/" className="px-3 text-sm font-semibold text-brand-600">
          Marketplace Growth AI
        </Link>
        <nav aria-label="Navegação principal" className="mt-6 flex flex-1 flex-col gap-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-text-muted hover:bg-surface-muted hover:text-text'
                }`
              }
            >
              <Icon className="size-5" aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>
        <button
          type="button"
          onClick={signOut}
          disabled={pending}
          className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-text-muted hover:bg-surface-muted hover:text-text disabled:opacity-60"
        >
          <LogOut className="size-5" aria-hidden="true" />
          {pending ? 'Saindo…' : 'Sair'}
        </button>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-border bg-surface/95 px-4 backdrop-blur md:hidden">
          <Link to="/" className="text-sm font-semibold text-brand-600">
            Marketplace Growth AI
          </Link>
          <NavLink
            to={SETTINGS_ITEM.to}
            aria-label={SETTINGS_ITEM.label}
            className={({ isActive }) =>
              `flex size-11 items-center justify-center rounded-lg ${
                isActive ? 'bg-brand-50 text-brand-700' : 'text-text-muted'
              }`
            }
          >
            <SettingsIcon className="size-5" aria-hidden="true" />
          </NavLink>
        </header>

        <main className="mx-auto w-full max-w-3xl min-w-0 flex-1 px-4 pt-6 pb-28 md:px-8 md:pt-10 md:pb-10">
          <Outlet />
        </main>

        <nav
          aria-label="Navegação principal"
          className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-5 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
        >
          {BOTTOM_NAV_ITEMS.map(({ to, short, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium ${
                  isActive ? 'text-brand-600' : 'text-text-muted'
                }`
              }
            >
              <Icon className="size-5" aria-hidden="true" />
              {short}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
