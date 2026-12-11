import { AppError } from '../../lib/errors';
import type { Database } from '../../lib/prisma';
import type { UserId } from '../../lib/user-scope';

/** Id do negócio do usuário. Sem negócio (diagnóstico não concluído): 409. */
export async function requireBusinessId(db: Database, userId: UserId): Promise<string> {
  const business = await db.business.findUnique({ where: { userId }, select: { id: true } });
  if (!business) {
    throw new AppError(
      409,
      'DIAGNOSTIC_REQUIRED',
      'Conclua o diagnóstico inicial antes de cadastrar dados do negócio.',
    );
  }
  return business.id;
}
