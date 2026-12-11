import {
  House,
  MessageCircle,
  Route,
  Settings,
  Store,
  Wrench,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  /** Rótulo curto do menu inferior (celular). */
  short: string;
  icon: LucideIcon;
}

/** Navegação principal (Documento Mestre, seção 5). */
export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Início', short: 'Início', icon: House },
  { to: '/estrategista', label: 'Estrategista', short: 'Estrategista', icon: MessageCircle },
  { to: '/jornada', label: 'Minha jornada', short: 'Jornada', icon: Route },
  { to: '/ferramentas', label: 'Ferramentas', short: 'Ferramentas', icon: Wrench },
  { to: '/meu-negocio', label: 'Meu negócio', short: 'Negócio', icon: Store },
  { to: '/configuracoes', label: 'Configurações', short: 'Ajustes', icon: Settings },
];

export const SETTINGS_ITEM = NAV_ITEMS[5]!;
/** No celular, Configurações fica no topo; o menu inferior mostra as outras cinco seções. */
export const BOTTOM_NAV_ITEMS = NAV_ITEMS.slice(0, 5);
