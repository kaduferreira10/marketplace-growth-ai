import type { FeeProfileInput, SavePricing } from '@mgai/shared';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { BUSINESS_KEY, useApiMutation } from '../business/use-business';

const fetchFeeProfiles = async () => {
  const res = await api['fee-profiles'].$get();
  if (!res.ok) throw new Error('Falha ao carregar as taxas.');
  return res.json();
};
const fetchProduct = async (id: string) => {
  const res = await api.products[':id'].$get({ param: { id } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error('Falha ao carregar o produto.');
  return res.json();
};

export type FeeProfile = Awaited<ReturnType<typeof fetchFeeProfiles>>[number];

export const useFeeProfiles = () =>
  useQuery({ queryKey: [...BUSINESS_KEY, 'fee-profiles'], queryFn: fetchFeeProfiles });

/** Produto para preencher a calculadora (sem id: nada a carregar). */
export const useProduct = (id: string | null) =>
  useQuery({
    queryKey: [...BUSINESS_KEY, 'product', id],
    queryFn: () => fetchProduct(id!),
    enabled: id !== null,
  });

export const useSaveFeeProfile = () =>
  useApiMutation(
    ({
      id,
      ...json
    }: (FeeProfileInput & { id: string }) | (FeeProfileInput & { id?: undefined })) =>
      id
        ? api['fee-profiles'][':id'].$patch({ param: { id }, json })
        : api['fee-profiles'].$post({ json }),
  );
export const useDeleteFeeProfile = () =>
  useApiMutation((id: string) => api['fee-profiles'][':id'].$delete({ param: { id } }));

export const useSavePricing = () =>
  useApiMutation(({ productId, ...json }: SavePricing & { productId: string }) =>
    api.products[':id'].pricing.$put({ param: { id: productId }, json }),
  );
