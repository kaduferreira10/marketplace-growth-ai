import { JOURNEY_PHASES, MARKETPLACES, SALES_EXPERIENCES, TASK_STATUSES } from '@mgai/shared';
import { describe, expect, it } from 'vitest';
import { JourneyPhase, Marketplace, SalesExperience, TaskStatus } from '../generated/prisma/enums';

/** As listas de `@mgai/shared` (usadas no frontend) precisam bater com os enums do banco. */
describe('enums compartilhados', () => {
  it('coincidem com o schema do Prisma, na mesma ordem', () => {
    expect(JOURNEY_PHASES).toEqual(Object.values(JourneyPhase));
    expect(MARKETPLACES).toEqual(Object.values(Marketplace));
    expect(SALES_EXPERIENCES).toEqual(Object.values(SalesExperience));
    expect(TASK_STATUSES).toEqual(Object.values(TaskStatus));
  });
});
