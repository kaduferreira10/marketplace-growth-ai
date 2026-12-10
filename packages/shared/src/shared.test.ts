import { describe, expect, it } from 'vitest';
import { MARKETPLACE_LABELS, MARKETPLACES, healthResponseSchema, marketplaceSchema } from './index';

describe('marketplaces', () => {
  it('aceita apenas Shopee e Mercado Livre', () => {
    expect(MARKETPLACES).toEqual(['SHOPEE', 'MERCADO_LIVRE']);
    expect(marketplaceSchema.safeParse('SHOPEE').success).toBe(true);
    expect(marketplaceSchema.safeParse('AMAZON').success).toBe(false);
  });

  it('possui rótulo para todo marketplace', () => {
    for (const marketplace of MARKETPLACES) {
      expect(MARKETPLACE_LABELS[marketplace]).toBeTruthy();
    }
  });
});

describe('healthResponseSchema', () => {
  it('valida a resposta esperada', () => {
    const result = healthResponseSchema.safeParse({
      status: 'ok',
      timestamp: new Date().toISOString(),
    });
    expect(result.success).toBe(true);
  });

  it('rejeita status ou data inválidos', () => {
    expect(healthResponseSchema.safeParse({ status: 'erro', timestamp: 'x' }).success).toBe(false);
  });
});
