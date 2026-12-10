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
    const timestamp = new Date().toISOString();
    expect(
      healthResponseSchema.safeParse({ status: 'ok', database: 'ok', timestamp }).success,
    ).toBe(true);
    expect(
      healthResponseSchema.safeParse({ status: 'degraded', database: 'error', timestamp }).success,
    ).toBe(true);
  });

  it('rejeita status ou data inválidos', () => {
    expect(
      healthResponseSchema.safeParse({ status: 'erro', database: 'ok', timestamp: 'x' }).success,
    ).toBe(false);
  });
});
