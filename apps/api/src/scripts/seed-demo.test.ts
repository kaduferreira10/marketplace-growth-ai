import { diagnosticAnswersSchema } from '@mgai/shared';
import { describe, expect, it } from 'vitest';
import { assertLocalDevelopment, DEMO_ANSWERS, DEMO_EMAIL } from './seed-demo';

describe('dados de demonstração', () => {
  it('só rodam em desenvolvimento e em banco local', () => {
    const local = 'postgresql://u:p@localhost:5432/mgai_dev';
    expect(() => assertLocalDevelopment('development', local)).not.toThrow();
    expect(() => assertLocalDevelopment('production', local)).toThrow();
    expect(() => assertLocalDevelopment('test', local)).toThrow();
    expect(() =>
      assertLocalDevelopment('development', 'postgresql://u:p@ep-x.neon.tech/db'),
    ).toThrow();
  });

  it('são válidos e identificados como demonstração', () => {
    expect(diagnosticAnswersSchema.safeParse(DEMO_ANSWERS).success).toBe(true);
    expect(DEMO_EMAIL.endsWith('@exemplo.test')).toBe(true);
    expect(DEMO_ANSWERS.nichesOfInterest.join(' ')).toMatch(/demonstração/);
  });
});
