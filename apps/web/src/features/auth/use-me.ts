import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { api } from '../../lib/api';

export const ME_QUERY_KEY = ['me'] as const;

async function fetchMe() {
  const res = await api.me.$get();
  if (res.status === 401) return null;
  if (!res.ok) throw new Error('Falha ao carregar a sessão.');
  return res.json();
}

/** Usuário autenticado (null se não houver sessão). Fonte única dos dados da sessão na interface. */
export function useMe() {
  return useQuery({ queryKey: ME_QUERY_KEY, queryFn: fetchMe, staleTime: 60_000 });
}

export type Me = NonNullable<Awaited<ReturnType<typeof fetchMe>>>;

/** Recarrega o usuário após login, logout ou confirmação de e-mail. */
export function useRefreshMe() {
  const queryClient = useQueryClient();
  return useCallback(
    () => queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY }),
    [queryClient],
  );
}

/** Usuário logado, para telas dentro da área protegida (a rota já garantiu a sessão). */
export function useCurrentUser(): Me {
  const { data } = useMe();
  if (!data) throw new Error('Sessão não encontrada.');
  return data;
}
