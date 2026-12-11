import {
  evaluatePrice,
  formatCents,
  storedPricingSchema,
  suggestedPriceCents,
  type FeeSource,
  type ProductInput,
  type SavePricing,
  type StoredPricing,
} from '@mgai/shared';
import { formatDateOnly } from '../../lib/dates';
import { AppError } from '../../lib/errors';
import type { Database } from '../../lib/prisma';
import { requireAffected, requireFound, type UserId } from '../../lib/user-scope';
import { requireBusinessId } from '../business/require-business';
import { createFeeProfileRepository } from '../fee-profiles/repository';
import { createProductRepository } from './repository';

type Product = NonNullable<Awaited<ReturnType<ReturnType<typeof createProductRepository>['find']>>>;
const toDto = ({ updatedAt, pricing, ...p }: Product) => ({
  ...p,
  // JSON gravado é validado na leitura: formato desconhecido vira null.
  pricing: storedPricingSchema.safeParse(pricing).data ?? null,
  updatedAt: updatedAt.toISOString(),
});

export function createProductService(db: Database) {
  const repo = createProductRepository(db);
  const feeProfiles = createFeeProfileRepository(db);
  const get = async (userId: UserId, id: string) =>
    toDto(requireFound(await repo.find(userId, id)));

  /** O fornecedor precisa ser do próprio usuário (mesma resposta se não existir). */
  async function checkSupplier(userId: UserId, supplierId: string | null | undefined) {
    if (supplierId && !(await repo.supplierExists(userId, supplierId))) {
      throw new AppError(400, 'INVALID_SUPPLIER', 'Fornecedor não encontrado.');
    }
  }

  return {
    list: async (userId: UserId) => (await repo.list(userId)).map(toDto),
    get,
    async create(userId: UserId, data: ProductInput) {
      const businessId = await requireBusinessId(db, userId);
      await checkSupplier(userId, data.supplierId);
      const { id } = await repo.create(userId, businessId, data);
      return get(userId, id);
    },
    async update(userId: UserId, id: string, data: ProductInput) {
      await checkSupplier(userId, data.supplierId);
      requireAffected(await repo.update(userId, id, data));
      return get(userId, id);
    },
    /**
     * Salva o cálculo no produto (RN-07.5). O resultado é recalculado aqui; com perfil de taxa,
     * valem os valores do perfil (do próprio usuário) e a origem fica registrada.
     */
    async savePricing(userId: UserId, id: string, body: SavePricing) {
      const product = requireFound(await repo.find(userId, id));
      let input = body.input;
      let feeSource: FeeSource = { type: 'MANUAL' };
      if (body.feeProfileId) {
        const profile = await feeProfiles.find(userId, body.feeProfileId);
        if (!profile)
          throw new AppError(400, 'INVALID_FEE_PROFILE', 'Perfil de taxa não encontrado.');
        input = {
          ...input,
          feePercentBps: profile.percentFeeBps,
          feeFixedCents: profile.fixedFeeCents,
        };
        feeSource = {
          type: 'PROFILE',
          profileId: profile.id,
          name: profile.name,
          marketplace: profile.marketplace,
          sourceDescription: profile.sourceDescription,
          sourceUrl: profile.sourceUrl,
          verifiedAt: formatDateOnly(profile.verifiedAt),
        };
      }
      const suggested = suggestedPriceCents(input);
      if (suggested === null) {
        throw new AppError(
          400,
          'PRICING_INVIABLE',
          'Impostos, taxa e margem somam 100% ou mais: não há preço possível.',
        );
      }
      const chosen = evaluatePrice(input, body.chosenPriceCents ?? suggested);
      const pricing: StoredPricing = {
        version: 1,
        input,
        feeSource,
        suggestedPriceCents: suggested,
        chosen,
        savedAt: new Date().toISOString(),
      };
      const summary = `Preço salvo: ${product.name} a ${formatCents(chosen.priceCents)}.`;
      requireAffected(await repo.savePricing(userId, id, pricing, summary));
      return get(userId, id);
    },
    remove: async (userId: UserId, id: string) => requireAffected(await repo.remove(userId, id)),
  };
}
