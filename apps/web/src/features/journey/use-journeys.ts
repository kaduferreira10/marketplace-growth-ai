import type { TaskStatusUpdate } from '@mgai/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { toApiError } from '../../lib/api-error';
import { DASHBOARD_QUERY_KEY } from '../dashboard/use-dashboard';

export const JOURNEYS_QUERY_KEY = ['journeys'] as const;

export function useJourneys() {
  return useQuery({
    queryKey: JOURNEYS_QUERY_KEY,
    queryFn: async () => {
      const res = await api.journeys.$get();
      if (!res.ok) throw new Error('Falha ao carregar as jornadas.');
      return res.json();
    },
  });
}

async function fetchJourney(id: string) {
  const res = await api.journeys[':id'].$get({ param: { id } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error('Falha ao carregar a jornada.');
  return res.json();
}

export type JourneyDetail = NonNullable<Awaited<ReturnType<typeof fetchJourney>>>;
export type JourneyPhaseDetail = JourneyDetail['phases'][number];
export type JourneyTask = JourneyPhaseDetail['tasks'][number];

export function useJourney(id: string) {
  return useQuery({ queryKey: [...JOURNEYS_QUERY_KEY, id], queryFn: () => fetchJourney(id) });
}

/** Atualiza jornadas e Início depois de qualquer mudança. */
function useInvalidateJourneys() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: JOURNEYS_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY }),
    ]);
}

export function useUpdateTask() {
  const invalidate = useInvalidateJourneys();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string } & TaskStatusUpdate) => {
      const res = await api.tasks[':id'].$patch({ param: { id }, json: { status } });
      if (!res.ok) throw await toApiError(res);
    },
    onSettled: invalidate,
  });
}

export function useCompletePhase() {
  const invalidate = useInvalidateJourneys();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await api.journeys[':id']['complete-phase'].$post({ param: { id } });
      if (!res.ok) throw await toApiError(res);
    },
    onSettled: invalidate,
  });
}
