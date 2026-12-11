import type { DiagnosticAnswers, DiagnosticDraft } from '@mgai/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { ME_QUERY_KEY } from '../auth/use-me';
import { DASHBOARD_QUERY_KEY } from '../dashboard/use-dashboard';

export const DIAGNOSTIC_QUERY_KEY = ['diagnostic'] as const;

/** Erro com a mensagem (em português) devolvida pela API. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly code?: string,
  ) {
    super(message);
  }
}

async function toApiError(res: Response) {
  const body = (await res.json().catch(() => null)) as {
    error?: { code?: string; message?: string };
  } | null;
  return new ApiError(
    body?.error?.message ?? 'Não foi possível salvar. Tente novamente.',
    body?.error?.code,
  );
}

export function useDiagnostic() {
  return useQuery({
    queryKey: DIAGNOSTIC_QUERY_KEY,
    queryFn: async () => {
      const res = await api.diagnostic.$get();
      if (!res.ok) throw new Error('Falha ao carregar o diagnóstico.');
      return res.json();
    },
  });
}

export function useSaveDiagnosticDraft() {
  return useMutation({
    mutationFn: async (draft: DiagnosticDraft) => {
      const res = await api.diagnostic.$put({ json: draft });
      if (!res.ok) throw await toApiError(res);
    },
  });
}

export function useCompleteDiagnostic() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (answers: DiagnosticAnswers) => {
      const res = await api.diagnostic.complete.$post({ json: answers });
      if (!res.ok) throw await toApiError(res);
    },
    onSuccess: () =>
      Promise.all(
        [ME_QUERY_KEY, DASHBOARD_QUERY_KEY, DIAGNOSTIC_QUERY_KEY].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  });
}
