import { describe, expect, it } from 'vitest';
import { asUserId } from '../../lib/user-scope';
import type { createMeRepository } from './repository';
import { createMeService } from './service';

type Sub = Awaited<ReturnType<ReturnType<typeof createMeRepository>['findPlan']>>;

function serviceWith(subscription: Sub) {
  return createMeService({
    findPlan: async () => subscription,
    isDiagnosticCompleted: async () => false,
  });
}

const user = { id: asUserId('u1'), name: 'Maria', email: 'm@exemplo.test', emailVerified: true };
const day = 24 * 60 * 60 * 1000;

describe('plano vigente', () => {
  it('Pro ativo dentro do período', async () => {
    const me = await serviceWith({
      plan: 'PRO',
      status: 'ACTIVE',
      endsAt: new Date(Date.now() + day),
    }).getMe(user);
    expect(me.plan).toBe('PRO');
  });

  it('Pro sem data de término', async () => {
    expect(
      (await serviceWith({ plan: 'PRO', status: 'ACTIVE', endsAt: null }).getMe(user)).plan,
    ).toBe('PRO');
  });

  it('Pro vencido, cancelado ou ausente conta como Gratuito', async () => {
    const expired = {
      plan: 'PRO' as const,
      status: 'ACTIVE' as const,
      endsAt: new Date(Date.now() - day),
    };
    const canceled = { plan: 'PRO' as const, status: 'CANCELED' as const, endsAt: null };
    for (const sub of [expired, canceled, null]) {
      expect((await serviceWith(sub).getMe(user)).plan).toBe('FREE');
    }
  });
});
