import { describe, expect, it } from 'vitest';
import { bpsToInput, formatBps, parsePercentToBps } from './money';
import {
  calculatePricing,
  evaluatePrice,
  feeProfileInputSchema,
  isFeeProfileStale,
  pricingInputSchema,
  suggestedPriceCents,
  type PricingInput,
} from './pricing';

const base = (patch: Partial<PricingInput> = {}): PricingInput =>
  pricingInputSchema.parse({ costCents: 2000, marginBps: 2000, ...patch });

// Exemplo calculado à mão (RN-07):
// C = 20,00 + 1,50 + 0,50 + 4,00 = 26,00; P = 14% + 6% = 20%; M = 20%
// Preço = 26,00 ÷ 0,60 = 43,333… → R$ 43,34 (para cima)
const example = base({
  packagingCents: 150,
  otherCostsCents: 50,
  feeFixedCents: 400,
  feePercentBps: 1400,
  taxBps: 600,
});

describe('calculadora de precificação (RN-07)', () => {
  it('padrões zerados; custo e margem obrigatórios', () => {
    expect(base()).toMatchObject({
      shippingCents: 0,
      taxBps: 0,
      feePercentBps: 0,
      feeFixedCents: 0,
    });
    expect(pricingInputSchema.safeParse({ marginBps: 1000 }).success).toBe(false);
    expect(pricingInputSchema.safeParse({ costCents: 100 }).success).toBe(false);
    expect(pricingInputSchema.safeParse({ costCents: 0, marginBps: 1000 }).success).toBe(false);
    expect(pricingInputSchema.safeParse({ costCents: 100, marginBps: 1000, x: 1 }).success).toBe(
      false,
    );
    expect(pricingInputSchema.safeParse({ costCents: 1.5, marginBps: 1000 }).success).toBe(false);
    expect(pricingInputSchema.safeParse({ costCents: 100, marginBps: 10_000 }).success).toBe(false);
  });

  it('preço sugerido = C ÷ (1 − P − M), arredondado para cima', () => {
    expect(suggestedPriceCents(example)).toBe(4334);
    // Divisão exata não arredonda: 30,00 ÷ 0,60 = 50,00.
    expect(suggestedPriceCents(base({ costCents: 3000, marginBps: 4000 }))).toBe(5000);
  });

  it('custo total, lucro e margem no preço sugerido', () => {
    // Percentuais: 20% de 43,34 = 8,668 → 8,67. Custo total 34,67; lucro 8,67; margem 20,00%.
    expect(evaluatePrice(example, 4334)).toEqual({
      priceCents: 4334,
      totalCostCents: 3467,
      profitCents: 867,
      marginBps: 2000,
    });
  });

  it('preço abaixo do custo mostra prejuízo e margem negativa', () => {
    expect(evaluatePrice(example, 3000)).toEqual({
      priceCents: 3000,
      totalCostCents: 3200,
      profitCents: -200,
      marginBps: -667,
    });
    expect(() => evaluatePrice(example, 0)).toThrow(RangeError);
  });

  it('inviável quando impostos + taxa + margem chegam a 100%', () => {
    const inviable = base({ feePercentBps: 5000, taxBps: 1000, marginBps: 4000 });
    expect(suggestedPriceCents(inviable)).toBeNull();
    expect(calculatePricing(inviable)).toEqual({ suggested: null, simulations: [] });
    expect(suggestedPriceCents(base({ feePercentBps: 5000, marginBps: 4999 }))).not.toBeNull();
  });

  it('simulações com −10%, −5%, sugerido, +5% e +10%', () => {
    const { simulations } = calculatePricing(example);
    expect(simulations.map((s) => [s.stepBps, s.priceCents])).toEqual([
      [-1000, 3901],
      [-500, 4117],
      [0, 4334],
      [500, 4551],
      [1000, 4767],
    ]);
    expect(simulations[0]!.marginBps).toBeLessThan(2000);
    expect(simulations[4]!.marginBps).toBeGreaterThan(2000);
  });

  it('em 2.000 combinações, o sugerido é o menor preço que atinge a margem', () => {
    let seed = 42;
    const rand = (max: number) => {
      seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648;
      return seed % max;
    };
    for (let i = 0; i < 2000; i++) {
      const input = base({
        costCents: 1 + rand(500_000),
        shippingCents: rand(5_000),
        packagingCents: rand(1_000),
        feeFixedCents: rand(1_000),
        feePercentBps: rand(3_000),
        taxBps: rand(2_000),
        marginBps: rand(5_000),
      });
      const price = suggestedPriceCents(input)!;
      // Lucro no sugerido cobre a margem (tolerância do arredondamento da parte percentual).
      const atPrice = evaluatePrice(input, price);
      expect(atPrice.profitCents * 10_000).toBeGreaterThanOrEqual(input.marginBps * price - 10_000);
      // Um centavo a menos já não cobre os custos com a margem exata (sem arredondamento).
      const remaining = 10_000 - input.feePercentBps - input.taxBps - input.marginBps;
      const fixed =
        input.costCents + input.shippingCents + input.packagingCents + input.feeFixedCents;
      expect((price - 1) * remaining).toBeLessThan(fixed * 10_000);
    }
  });
});

describe('percentuais em pontos-base', () => {
  it('converte e formata no padrão brasileiro', () => {
    expect(parsePercentToBps('12,5')).toBe(1250);
    expect(parsePercentToBps('12,5 %')).toBe(1250);
    expect(parsePercentToBps('0')).toBe(0);
    expect(parsePercentToBps('99,99')).toBe(9999);
    for (const bad of ['', 'abc', '12.5', '1,234', '-3', '1000']) {
      expect(parsePercentToBps(bad)).toBeNull();
    }
    expect(bpsToInput(1250)).toBe('12,5');
    expect(formatBps(2000)).toBe('20%');
    expect(formatBps(-667)).toBe('-6,67%');
  });
});

describe('perfis de taxa (RN-08)', () => {
  const valid = {
    marketplace: 'SHOPEE',
    name: 'Meu plano atual',
    percentFeeBps: 1400,
    sourceDescription: 'Central do vendedor',
    verifiedAt: '2026-12-01',
  };

  it('exige fonte e data; link só http(s)', () => {
    expect(feeProfileInputSchema.parse({ ...valid, sourceUrl: '' })).toMatchObject({
      fixedFeeCents: 0,
      sourceUrl: null,
    });
    expect(feeProfileInputSchema.safeParse({ ...valid, sourceDescription: ' ' }).success).toBe(
      false,
    );
    expect(feeProfileInputSchema.safeParse({ ...valid, verifiedAt: '01/12/2026' }).success).toBe(
      false,
    );
    expect(
      feeProfileInputSchema.safeParse({ ...valid, sourceUrl: 'javascript:alert(1)' }).success,
    ).toBe(false);
    expect(
      feeProfileInputSchema.safeParse({ ...valid, sourceUrl: 'https://exemplo.test/taxas' })
        .success,
    ).toBe(true);
  });

  it('aviso de reconferir depois de 90 dias', () => {
    expect(isFeeProfileStale('2026-09-12', '2026-12-11')).toBe(false);
    expect(isFeeProfileStale('2026-09-11', '2026-12-11')).toBe(true);
  });
});
