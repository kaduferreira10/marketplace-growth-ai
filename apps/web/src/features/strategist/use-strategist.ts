import type { StrategistStreamEvent } from '@mgai/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { toApiError } from '../../lib/api-error';
import { useApiMutation } from '../business/use-business';

export const STRATEGIST_KEY = ['strategist'] as const;

const fetchUsage = async () => {
  const res = await api.strategist.usage.$get();
  if (!res.ok) throw new Error('Falha ao carregar o uso.');
  return res.json();
};
const fetchConversations = async () => {
  const res = await api.strategist.conversations.$get();
  if (!res.ok) throw new Error('Falha ao carregar as conversas.');
  return res.json();
};
const fetchConversation = async (id: string) => {
  const res = await api.strategist.conversations[':id'].$get({ param: { id } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error('Falha ao carregar a conversa.');
  return res.json();
};

export type ChatMessage = NonNullable<
  Awaited<ReturnType<typeof fetchConversation>>
>['messages'][number];

export const useStrategistUsage = () =>
  useQuery({ queryKey: [...STRATEGIST_KEY, 'usage'], queryFn: fetchUsage });
export const useConversations = () =>
  useQuery({ queryKey: [...STRATEGIST_KEY, 'conversations'], queryFn: fetchConversations });
export const useConversation = (id: string) =>
  useQuery({
    queryKey: [...STRATEGIST_KEY, 'conversation', id],
    queryFn: () => fetchConversation(id),
  });

export const useDeleteConversation = () =>
  useApiMutation(
    (id: string) => api.strategist.conversations[':id'].$delete({ param: { id } }),
    [STRATEGIST_KEY],
  );

/** Cria uma conversa e devolve o id. */
export async function createConversation() {
  const res = await api.strategist.conversations.$post();
  if (!res.ok) throw await toApiError(res);
  return (await res.json()).id;
}

/**
 * Envia a mensagem e lê a resposta em streaming (Server-Sent Events). Erros antes do
 * streaming (limite, conversa inexistente) chegam como ApiError com a mensagem da API.
 */
export async function sendMessage(
  conversationId: string,
  content: string,
  onEvent: (event: StrategistStreamEvent) => void,
  signal?: AbortSignal,
) {
  const res = await fetch(`/api/strategist/conversations/${conversationId}/messages`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ content }),
    signal,
  });
  if (!res.ok || !res.body) throw await toApiError(res);
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value;
    // Cada evento SSE termina com uma linha em branco.
    let end: number;
    while ((end = buffer.indexOf('\n\n')) !== -1) {
      const block = buffer.slice(0, end);
      buffer = buffer.slice(end + 2);
      const data = block
        .split('\n')
        .filter((line) => line.startsWith('data: '))
        .map((line) => line.slice(6))
        .join('\n');
      if (data) onEvent(JSON.parse(data) as StrategistStreamEvent);
    }
  }
}

/** Confirma ou descarta uma sugestão; ao confirmar, os dados do negócio mudam. */
export const useResolveProposal = () =>
  useApiMutation(
    ({
      messageId,
      proposalId,
      action,
    }: {
      messageId: string;
      proposalId: string;
      action: 'accept' | 'reject';
    }) =>
      api.strategist.messages[':messageId'].proposals[':proposalId'][action].$post({
        param: { messageId, proposalId },
      }),
    [STRATEGIST_KEY],
  );

const INITIAL_ANALYSIS_KEY = [...STRATEGIST_KEY, 'initial-analysis'] as const;

export const useInitialAnalysis = () =>
  useQuery({
    queryKey: INITIAL_ANALYSIS_KEY,
    queryFn: async () => {
      const res = await api.strategist['initial-analysis'].$get();
      if (!res.ok) throw new Error('Falha ao carregar a análise inicial.');
      return (await res.json()).analysis;
    },
  });

/** Gera a análise inicial (uma única vez; a API devolve a existente se já houver). */
export const useGenerateInitialAnalysis = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await api.strategist['initial-analysis'].$post();
      if (!res.ok) throw await toApiError(res);
      return (await res.json()).analysis;
    },
    onSuccess: (analysis) => queryClient.setQueryData(INITIAL_ANALYSIS_KEY, analysis),
  });
};
