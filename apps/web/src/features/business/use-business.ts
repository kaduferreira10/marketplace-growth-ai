import type {
  BusinessUpdate,
  DiagnosticAnswers,
  PlanItemInput,
  PlanItemKind,
  PlanItemUpdate,
  ProductInput,
  SupplierInput,
  TaskInput,
  TaskScope,
  TaskStatusUpdate,
} from '@mgai/shared';
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryKey,
} from '@tanstack/react-query';
import { api } from '../../lib/api';
import { toApiError } from '../../lib/api-error';
import { DASHBOARD_QUERY_KEY } from '../dashboard/use-dashboard';
import { DIAGNOSTIC_QUERY_KEY } from '../diagnostic/use-diagnostic';
import { JOURNEYS_QUERY_KEY } from '../journey/use-journeys';

/** Todas as consultas de "Meu negócio" começam com esta chave. */
export const BUSINESS_KEY = ['business'] as const;

const loadError = (what: string) => new Error(`Falha ao carregar ${what}.`);

const fetchBusiness = async () => {
  const res = await api.business.$get();
  if (!res.ok) throw loadError('o negócio');
  return res.json();
};
const fetchSuppliers = async () => {
  const res = await api.suppliers.$get();
  if (!res.ok) throw loadError('os fornecedores');
  return res.json();
};
const fetchProducts = async () => {
  const res = await api.products.$get();
  if (!res.ok) throw loadError('os produtos');
  return res.json();
};
const fetchPlan = async (kind: PlanItemKind) => {
  const res = await api['plan-items'].$get({ query: { kind } });
  if (!res.ok) throw loadError('o planejamento');
  return res.json();
};
const fetchTasks = async (scope: TaskScope) => {
  const res = await api.tasks.$get({ query: { scope } });
  if (!res.ok) throw loadError('as tarefas');
  return res.json();
};
const fetchActivities = async (cursor?: string) => {
  const res = await api.activities.$get({ query: cursor ? { cursor } : {} });
  if (!res.ok) throw loadError('o histórico');
  return res.json();
};

export type Supplier = Awaited<ReturnType<typeof fetchSuppliers>>[number];
export type Product = Awaited<ReturnType<typeof fetchProducts>>[number];
export type PlanItem = Awaited<ReturnType<typeof fetchPlan>>['items'][number];
export type PlannerTask = Awaited<ReturnType<typeof fetchTasks>>[number];

export const useBusiness = () =>
  useQuery({ queryKey: [...BUSINESS_KEY, 'profile'], queryFn: fetchBusiness });
export const useSuppliers = () =>
  useQuery({ queryKey: [...BUSINESS_KEY, 'suppliers'], queryFn: fetchSuppliers });
export const useProducts = () =>
  useQuery({ queryKey: [...BUSINESS_KEY, 'products'], queryFn: fetchProducts });
export const usePlan = (kind: PlanItemKind) =>
  useQuery({ queryKey: [...BUSINESS_KEY, 'plan', kind], queryFn: () => fetchPlan(kind) });
export const usePlannerTasks = (scope: TaskScope) =>
  useQuery({ queryKey: [...BUSINESS_KEY, 'tasks', scope], queryFn: () => fetchTasks(scope) });
export const useActivities = () =>
  useInfiniteQuery({
    queryKey: [...BUSINESS_KEY, 'activities'],
    queryFn: ({ pageParam }) => fetchActivities(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });

/**
 * Mutação que converte o erro da API e, ao terminar, atualiza "Meu negócio", Início e
 * jornadas (produtos, decisões e tarefas também aparecem no histórico e no progresso).
 */
export function useApiMutation<V>(
  request: (vars: V) => Promise<Response>,
  extraKeys: QueryKey[] = [],
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (vars: V) => {
      const res = await request(vars);
      if (!res.ok) throw await toApiError(res);
    },
    onSettled: () =>
      Promise.all(
        [BUSINESS_KEY, DASHBOARD_QUERY_KEY, JOURNEYS_QUERY_KEY, ...extraKeys].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  });
}

type WithId<T> = T & { id: string };

export const useUpdateBusiness = () =>
  useApiMutation((json: BusinessUpdate) => api.business.$patch({ json }));

export const useUpdateDiagnosticAnswers = () =>
  useApiMutation(
    (json: DiagnosticAnswers) => api.diagnostic.answers.$put({ json }),
    [DIAGNOSTIC_QUERY_KEY],
  );

export const useSaveSupplier = () =>
  useApiMutation(({ id, ...json }: WithId<SupplierInput> | (SupplierInput & { id?: undefined })) =>
    id ? api.suppliers[':id'].$patch({ param: { id }, json }) : api.suppliers.$post({ json }),
  );
export const useDeleteSupplier = () =>
  useApiMutation((id: string) => api.suppliers[':id'].$delete({ param: { id } }));

export const useSaveProduct = () =>
  useApiMutation(({ id, ...json }: WithId<ProductInput> | (ProductInput & { id?: undefined })) =>
    id ? api.products[':id'].$patch({ param: { id }, json }) : api.products.$post({ json }),
  );
export const useDeleteProduct = () =>
  useApiMutation((id: string) => api.products[':id'].$delete({ param: { id } }));

export const useCreatePlanItem = () =>
  useApiMutation((json: PlanItemInput) => api['plan-items'].$post({ json }));
export const useUpdatePlanItem = () =>
  useApiMutation(({ id, ...json }: WithId<PlanItemUpdate>) =>
    api['plan-items'][':id'].$patch({ param: { id }, json }),
  );
export const useDeletePlanItem = () =>
  useApiMutation((id: string) => api['plan-items'][':id'].$delete({ param: { id } }));

export const useCreateTask = () => useApiMutation((json: TaskInput) => api.tasks.$post({ json }));
export const useUpdatePlannerTask = () =>
  useApiMutation(({ id, ...json }: WithId<TaskStatusUpdate>) =>
    api.tasks[':id'].$patch({ param: { id }, json }),
  );
export const useDeleteTask = () =>
  useApiMutation((id: string) => api.tasks[':id'].$delete({ param: { id } }));

const fetchMemory = async () => {
  const res = await api.business.memory.$get();
  if (!res.ok) throw loadError('a memória do negócio');
  return res.json();
};
export const useMemory = () =>
  useQuery({ queryKey: [...BUSINESS_KEY, 'memory'], queryFn: fetchMemory });
export const useSaveFact = () =>
  useApiMutation(({ id, text }: { id?: string; text: string }) =>
    id
      ? api.business.memory.facts[':id'].$patch({ param: { id }, json: { text } })
      : api.business.memory.facts.$post({ json: { text } }),
  );
export const useDeleteFact = () =>
  useApiMutation((id: string) => api.business.memory.facts[':id'].$delete({ param: { id } }));
