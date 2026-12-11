import { describe, expect, it } from 'vitest';
import { countPlaceholders, listingContentSchema, listingGenerateSchema } from './listing';

describe('anúncios', () => {
  it('conta os trechos para preencher (RN-09.4)', () => {
    expect(
      countPlaceholders([
        'Medidas: [preencher: medidas]',
        null,
        '[Preencher: cor] e [preencher:x]',
      ]),
    ).toBe(3);
    expect(countPlaceholders(['Sem pendências', undefined])).toBe(0);
  });

  it('valida o conteúdo e o pedido', () => {
    const base = {
      titleOptions: ['Título'],
      description: 'Descrição',
      features: [],
      benefits: [],
      sellingPoints: [],
      keywords: [],
      differentiation: null,
    };
    expect(listingContentSchema.safeParse(base).success).toBe(true);
    expect(listingContentSchema.safeParse({ ...base, titleOptions: [] }).success).toBe(false);
    expect(listingContentSchema.safeParse({ ...base, keywords: ['  '] }).success).toBe(false);
    expect(listingContentSchema.safeParse({ ...base, extra: 1 }).success).toBe(false);
    expect(
      listingGenerateSchema.parse({ productId: 'p', marketplace: 'SHOPEE', notes: '  ' }),
    ).toEqual({
      productId: 'p',
      marketplace: 'SHOPEE',
    });
  });
});
