import { z } from 'zod';
import { marketplaceSchema } from './marketplaces';
import { BPS_PER_UNIT } from './money';

/**
 * Calculadora de precificação (RN-07, D-015). Determinística, sem IA: valores em centavos
 * inteiros e percentuais em pontos-base. Usada pelo frontend, pela API e, depois, pela IA.
 */

const MAX_CENTS = 1_000_000_000;

const cents = (label: string) =>
  z
    .number({ error: `${label}: valor inválido.` })
    .int(`${label}: valor inválido.`)
    .min(0, `${label}: o valor não pode ser negativo.`)
    .max(MAX_CENTS, `${label}: valor acima do permitido.`);

const bps = (label: string) =>
  z
    .number({ error: `${label}: percentual inválido.` })
    .int(`${label}: percentual inválido.`)
    .min(0, `${label}: o percentual não pode ser negativo.`)
    .max(BPS_PER_UNIT - 1, `${label}: use um percentual menor que 100%.`);

export const pricingInputSchema = z
  .object({
    costCents: cents('Custo do produto').min(1, 'Informe o custo do produto.'),
    shippingCents: cents('Frete').default(0),
    packagingCents: cents('Embalagem').default(0),
    otherCostsCents: cents('Outros custos').default(0),
    taxBps: bps('Impostos').default(0),
    feePercentBps: bps('Taxa percentual').default(0),
    feeFixedCents: cents('Taxa fixa').default(0),
    marginBps: bps('Margem desejada'),
  })
  .strict();
export type PricingInput = z.infer<typeof pricingInputSchema>;

/** Custos fixos por unidade (C): custo + frete + embalagem + outros + taxa fixa. */
export function fixedCostsCents(input: PricingInput): number {
  return (
    input.costCents +
    input.shippingCents +
    input.packagingCents +
    input.otherCostsCents +
    input.feeFixedCents
  );
}

/** Percentuais sobre o preço (P): taxa percentual + impostos. */
export function percentOfPriceBps(input: PricingInput): number {
  return input.feePercentBps + input.taxBps;
}

/**
 * Preço sugerido = C ÷ (1 − P − M), arredondado para cima no centavo.
 * Retorna null quando P + M ≥ 100% (combinação inviável).
 */
export function suggestedPriceCents(input: PricingInput): number | null {
  const remaining = BPS_PER_UNIT - percentOfPriceBps(input) - input.marginBps;
  if (remaining <= 0) return null;
  return Math.ceil((fixedCostsCents(input) * BPS_PER_UNIT) / remaining);
}

export interface PriceEvaluation {
  priceCents: number;
  /** C + V × P (a parte percentual arredondada ao centavo mais próximo). */
  totalCostCents: number;
  /** V − custo total; negativo = prejuízo. */
  profitCents: number;
  /** Lucro ÷ V, em pontos-base (arredondado). */
  marginBps: number;
}

/** Custo total, lucro e margem para um preço de venda (V > 0). */
export function evaluatePrice(input: PricingInput, priceCents: number): PriceEvaluation {
  if (!Number.isSafeInteger(priceCents) || priceCents <= 0) {
    throw new RangeError('O preço de venda precisa ser um valor positivo em centavos.');
  }
  const percentCents = Math.round((priceCents * percentOfPriceBps(input)) / BPS_PER_UNIT);
  const totalCostCents = fixedCostsCents(input) + percentCents;
  const profitCents = priceCents - totalCostCents;
  return {
    priceCents,
    totalCostCents,
    profitCents,
    marginBps: Math.round((profitCents * BPS_PER_UNIT) / priceCents),
  };
}

/** Variações da tabela de simulação, em pontos-base sobre o preço sugerido. */
export const SIMULATION_STEPS_BPS = [-1000, -500, 0, 500, 1000] as const;

export interface PricingResult {
  /** null = inviável (impostos + taxa + margem chegam a 100%). */
  suggested: PriceEvaluation | null;
  simulations: (PriceEvaluation & { stepBps: number })[];
}

/** Resultado completo: preço sugerido e simulações (RN-07). */
export function calculatePricing(input: PricingInput): PricingResult {
  const suggested = suggestedPriceCents(input);
  if (suggested === null) return { suggested: null, simulations: [] };
  return {
    suggested: evaluatePrice(input, suggested),
    simulations: SIMULATION_STEPS_BPS.map((stepBps) => ({
      stepBps,
      ...evaluatePrice(
        input,
        Math.max(1, Math.round((suggested * (BPS_PER_UNIT + stepBps)) / BPS_PER_UNIT)),
      ),
    })),
  };
}

/* ---------- Perfis de taxa (RN-08) ---------- */

/** Aviso para reconferir a taxa depois deste prazo (RN-08.4 — sugestão do documento, a confirmar). */
export const FEE_PROFILE_STALE_DAYS = 90;

const optionalText = (label: string, max: number) =>
  z
    .string({ error: `${label}: texto inválido.` })
    .trim()
    .max(max, `${label}: use no máximo ${max} caracteres.`)
    .transform((v) => (v === '' ? null : v))
    .nullable()
    .optional();

export const feeProfileInputSchema = z
  .object({
    marketplace: marketplaceSchema,
    name: z
      .string()
      .trim()
      .min(1, 'Informe um nome.')
      .max(80, 'Nome: use no máximo 80 caracteres.'),
    percentFeeBps: bps('Taxa percentual'),
    fixedFeeCents: cents('Taxa fixa').default(0),
    sourceDescription: z
      .string()
      .trim()
      .min(1, 'Informe onde você conferiu a taxa.')
      .max(200, 'Fonte: use no máximo 200 caracteres.'),
    sourceUrl: z
      .union([z.literal(''), z.url({ protocol: /^https?$/, error: 'Link inválido.' }).max(500)])
      .transform((v) => (v === '' ? null : v))
      .nullable()
      .optional(),
    verifiedAt: z.iso.date('Data inválida.'),
    notes: optionalText('Observações', 500),
  })
  .strict();
export type FeeProfileInput = z.infer<typeof feeProfileInputSchema>;

/** A taxa deve ser reconferida? (data AAAA-MM-DD comparada a hoje, também AAAA-MM-DD). */
export function isFeeProfileStale(verifiedAt: string, today: string): boolean {
  const days = (Date.parse(today) - Date.parse(verifiedAt)) / 86_400_000;
  return days > FEE_PROFILE_STALE_DAYS;
}

/* ---------- Cálculo salvo no produto (RN-07.5) ---------- */

export const savePricingSchema = z
  .object({
    input: pricingInputSchema,
    /** Perfil de taxa usado; sem perfil = taxa digitada pelo usuário. */
    feeProfileId: z.string().min(1).nullable().optional(),
    /** Preço escolhido pelo usuário; sem ele, vale o sugerido. */
    chosenPriceCents: cents('Preço escolhido')
      .min(1, 'Preço escolhido inválido.')
      .nullable()
      .optional(),
  })
  .strict();
export type SavePricing = z.infer<typeof savePricingSchema>;

/** Origem da taxa registrada junto com o cálculo. */
export const feeSourceSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('PROFILE'),
    profileId: z.string(),
    name: z.string(),
    marketplace: marketplaceSchema,
    sourceDescription: z.string(),
    sourceUrl: z.string().nullable(),
    verifiedAt: z.string(),
  }),
  z.object({ type: z.literal('MANUAL') }),
]);
export type FeeSource = z.infer<typeof feeSourceSchema>;

const evaluationSchema = z.object({
  priceCents: z.number().int(),
  totalCostCents: z.number().int(),
  profitCents: z.number().int(),
  marginBps: z.number().int(),
});

/** Formato do campo `Product.pricing` (versão 1). Lido com validação: JSON inválido vira null. */
export const storedPricingSchema = z.object({
  version: z.literal(1),
  input: pricingInputSchema,
  feeSource: feeSourceSchema,
  suggestedPriceCents: z.number().int(),
  chosen: evaluationSchema,
  savedAt: z.string(),
});
export type StoredPricing = z.infer<typeof storedPricingSchema>;
