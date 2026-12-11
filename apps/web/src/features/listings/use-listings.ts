import type { ListingGenerate, ListingUpdate } from '@mgai/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { toApiError } from '../../lib/api-error';
import { BUSINESS_KEY, useApiMutation } from '../business/use-business';

/** Anúncios ficam sob a chave de "Meu negócio": produtos excluídos ou renomeados refletem aqui. */
const LISTINGS_KEY = [...BUSINESS_KEY, 'listings'] as const;

const fetchListing = async (id: string) => {
  const res = await api.listings[':id'].$get({ param: { id } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error('Falha ao carregar o anúncio.');
  return res.json();
};
export type Listing = NonNullable<Awaited<ReturnType<typeof fetchListing>>>;

export const useListingUsage = () =>
  useQuery({
    queryKey: [...LISTINGS_KEY, 'usage'],
    queryFn: async () => {
      const res = await api.listings.usage.$get();
      if (!res.ok) throw new Error('Falha ao carregar o uso.');
      return res.json();
    },
  });

export const useListings = () =>
  useQuery({
    queryKey: [...LISTINGS_KEY, 'list'],
    queryFn: async () => {
      const res = await api.listings.$get({ query: {} });
      if (!res.ok) throw new Error('Falha ao carregar os anúncios.');
      return res.json();
    },
  });

export const useListing = (id: string) =>
  useQuery({ queryKey: [...LISTINGS_KEY, 'item', id], queryFn: () => fetchListing(id) });

/** Gera um anúncio e devolve o criado. */
export const useGenerateListing = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (json: ListingGenerate) => {
      const res = await api.listings.generate.$post({ json });
      if (!res.ok) throw await toApiError(res);
      return res.json();
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: BUSINESS_KEY }),
  });
};

export const useUpdateListing = () =>
  useApiMutation(({ id, ...json }: ListingUpdate & { id: string }) =>
    api.listings[':id'].$put({ param: { id }, json }),
  );
/** Exclui sem recarregar o próprio anúncio (que responderia 404). */
export const useDeleteListing = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await api.listings[':id'].$delete({ param: { id } });
      if (!res.ok) throw await toApiError(res);
    },
    onSuccess: async (_data, id) => {
      const itemKey = [...LISTINGS_KEY, 'item', id];
      queryClient.setQueryData(itemKey, null);
      await queryClient.invalidateQueries({
        queryKey: BUSINESS_KEY,
        predicate: (q) => JSON.stringify(q.queryKey) !== JSON.stringify(itemKey),
      });
    },
  });
};
