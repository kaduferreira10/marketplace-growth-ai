import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';

export const DASHBOARD_QUERY_KEY = ['dashboard'] as const;

async function fetchDashboard() {
  const res = await api.dashboard.$get();
  if (!res.ok) throw new Error('Falha ao carregar o início.');
  return res.json();
}

export function useDashboard() {
  return useQuery({ queryKey: DASHBOARD_QUERY_KEY, queryFn: fetchDashboard });
}

export type Dashboard = Awaited<ReturnType<typeof fetchDashboard>>;
