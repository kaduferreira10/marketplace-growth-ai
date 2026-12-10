import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestDb, createTestUser, resetData } from '../test/db';
import { NotFoundError, ownedBy, requireAffected, requireFound } from './user-scope';

const db = createTestDb();

beforeEach(() => resetData(db));
afterAll(() => db.$disconnect());

/** Cenário: usuário A possui um fornecedor; usuário B tenta acessá-lo. */
async function scenario() {
  const a = await createTestUser(db, 'a');
  const b = await createTestUser(db, 'b');
  const supplier = await db.supplier.create({
    data: { userId: a.userId, businessId: a.businessId, name: 'Fornecedor de A' },
  });
  return { a, b, supplierId: supplier.id };
}

describe('isolamento de dados entre usuários (acesso cruzado)', () => {
  it('B não lê o registro de A — resposta 404', async () => {
    const { b, supplierId } = await scenario();
    const found = await db.supplier.findFirst({ where: ownedBy(b.userId, supplierId) });
    expect(() => requireFound(found)).toThrow(NotFoundError);
    try {
      requireFound(found);
    } catch (error) {
      expect((error as NotFoundError).status).toBe(404);
    }
  });

  it('B não altera o registro de A', async () => {
    const { b, supplierId } = await scenario();
    const result = await db.supplier.updateMany({
      where: ownedBy(b.userId, supplierId),
      data: { name: 'Alterado por B' },
    });
    expect(() => requireAffected(result)).toThrow(NotFoundError);
    const intact = await db.supplier.findUniqueOrThrow({ where: { id: supplierId } });
    expect(intact.name).toBe('Fornecedor de A');
  });

  it('B não exclui o registro de A', async () => {
    const { b, supplierId } = await scenario();
    const result = await db.supplier.deleteMany({ where: ownedBy(b.userId, supplierId) });
    expect(() => requireAffected(result)).toThrow(NotFoundError);
    expect(await db.supplier.count({ where: { id: supplierId } })).toBe(1);
  });

  it('A lê, altera e exclui o próprio registro', async () => {
    const { a, supplierId } = await scenario();
    const found = requireFound(
      await db.supplier.findFirst({ where: ownedBy(a.userId, supplierId) }),
    );
    expect(found.name).toBe('Fornecedor de A');

    requireAffected(
      await db.supplier.updateMany({
        where: ownedBy(a.userId, supplierId),
        data: { name: 'Novo' },
      }),
    );
    expect((await db.supplier.findUniqueOrThrow({ where: { id: supplierId } })).name).toBe('Novo');

    requireAffected(await db.supplier.deleteMany({ where: ownedBy(a.userId, supplierId) }));
    expect(await db.supplier.count({ where: { id: supplierId } })).toBe(0);
  });

  it('id inexistente também responde 404', async () => {
    const { a } = await scenario();
    const found = await db.supplier.findFirst({ where: ownedBy(a.userId, 'id-inexistente') });
    expect(() => requireFound(found)).toThrow(NotFoundError);
  });
});
