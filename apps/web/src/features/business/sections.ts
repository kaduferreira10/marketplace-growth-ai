import {
  Brain,
  ClipboardList,
  Factory,
  History,
  Package,
  Target,
  UserRound,
  type LucideIcon,
} from 'lucide-react';

export const BACK_TO_BUSINESS = { to: '/meu-negocio', label: 'Meu negócio' };

export interface BusinessSection {
  path: string;
  title: string;
  description: string;
  icon: LucideIcon;
}

/** Subpáginas de "Meu negócio" (Etapa 6). */
export const BUSINESS_SECTIONS: BusinessSection[] = [
  {
    path: 'perfil',
    title: 'Perfil',
    description: 'Nome do negócio, nicho e respostas do diagnóstico.',
    icon: UserRound,
  },
  { path: 'produtos', title: 'Produtos', description: 'Ideias, produtos e custos.', icon: Package },
  {
    path: 'fornecedores',
    title: 'Fornecedores',
    description: 'De quem você compra.',
    icon: Factory,
  },
  {
    path: 'planejamento',
    title: 'Planejamento',
    description: 'Metas, investimentos e decisões.',
    icon: Target,
  },
  {
    path: 'tarefas',
    title: 'Tarefas',
    description: 'Suas tarefas e as da jornada.',
    icon: ClipboardList,
  },
  {
    path: 'memoria',
    title: 'Memória do negócio',
    description: 'Fatos que o estrategista sempre considera.',
    icon: Brain,
  },
  { path: 'historico', title: 'Histórico', description: 'Tudo o que você já fez.', icon: History },
];
