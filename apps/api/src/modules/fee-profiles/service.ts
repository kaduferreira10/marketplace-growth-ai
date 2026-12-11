import type { FeeProfileInput } from '@mgai/shared';
import { formatDateOnly, parseDateOnly } from '../../lib/dates';
import { AppError } from '../../lib/errors';
import type { Database } from '../../lib/prisma';
import { requireAffected, requireFound, type UserId } from '../../lib/user-scope';
import { createFeeProfileRepository } from './repository';

type FeeProfile = NonNullable<
  Awaited<ReturnType<ReturnType<typeof createFeeProfileRepository>['find']>>
>;
export const toFeeProfileDto = ({ verifiedAt, ...p }: FeeProfile) => ({
  ...p,
  verifiedAt: formatDateOnly(verifiedAt),
});
export type FeeProfileDto = ReturnType<typeof toFeeProfileDto>;

/** Data de verificação não pode estar no futuro (folga de um dia para fusos). */
function toData({ verifiedAt, ...input }: FeeProfileInput) {
  const date = parseDateOnly(verifiedAt);
  if (date.getTime() > Date.now() + 86_400_000) {
    throw new AppError(400, 'VALIDATION_ERROR', 'A data de verificação não pode estar no futuro.');
  }
  return { ...input, verifiedAt: date };
}

/** Taxas informadas pelo usuário, com fonte e data (RN-08). A plataforma não fornece valores. */
export function createFeeProfileService(db: Database) {
  const repo = createFeeProfileRepository(db);
  const get = async (userId: UserId, id: string) =>
    toFeeProfileDto(requireFound(await repo.find(userId, id)));
  return {
    list: async (userId: UserId) => (await repo.list(userId)).map(toFeeProfileDto),
    get,
    async create(userId: UserId, input: FeeProfileInput) {
      const { id } = await repo.create(userId, toData(input));
      return get(userId, id);
    },
    async update(userId: UserId, id: string, input: FeeProfileInput) {
      requireAffected(await repo.update(userId, id, toData(input)));
      return get(userId, id);
    },
    remove: async (userId: UserId, id: string) => requireAffected(await repo.remove(userId, id)),
  };
}
