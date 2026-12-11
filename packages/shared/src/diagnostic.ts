import { z } from 'zod';
import { marketplaceSchema } from './marketplaces';

/** Diagnóstico inicial (RN-02, D-021). Mesmas regras no frontend e na API. */

export const SALES_EXPERIENCES = ['NEVER_SOLD', 'SOLD_A_LITTLE', 'SELLS_REGULARLY'] as const;

export const SALES_EXPERIENCE_LABELS: Record<(typeof SALES_EXPERIENCES)[number], string> = {
  NEVER_SOLD: 'Nunca vendi pela internet',
  SOLD_A_LITTLE: 'Já vendi um pouco',
  SELLS_REGULARLY: 'Já vendo com frequência',
};

/** Sugestões de dificuldades. O usuário também pode escrever a própria. */
export const DIFFICULTY_SUGGESTIONS = [
  'Escolher o que vender',
  'Encontrar fornecedores',
  'Definir o preço',
  'Criar anúncios',
  'Conseguir as primeiras vendas',
  'Organizar o tempo',
  'Controlar custos e lucro',
] as const;

/** Limite de valores em reais: R$ 10 milhões (em centavos). */
const MAX_CENTS = 1_000_000_000;

const centsSchema = z
  .number({ error: 'Informe um valor em reais.' })
  .int('Valor inválido.')
  .min(0, 'O valor não pode ser negativo.')
  .max(MAX_CENTS, 'Valor acima do permitido.');

const shortTextList = (label: string, max: number) =>
  z
    .array(
      z
        .string({ error: `${label}: texto inválido.` })
        .trim()
        .min(2, `${label}: use pelo menos 2 caracteres.`)
        .max(80, `${label}: use no máximo 80 caracteres.`),
      { error: `Informe pelo menos um item em ${label.toLowerCase()}.` },
    )
    .min(1, `Informe pelo menos um item em ${label.toLowerCase()}.`)
    .max(max, `Informe no máximo ${max} itens em ${label.toLowerCase()}.`)
    .refine(
      (items) => new Set(items.map((i) => i.toLowerCase())).size === items.length,
      'Há itens repetidos.',
    );

/** Respostas completas, exigidas para concluir o diagnóstico. */
export const diagnosticAnswersSchema = z.object({
  salesExperience: z.enum(SALES_EXPERIENCES, { error: 'Escolha uma opção.' }),
  marketplaces: z
    .array(marketplaceSchema, { error: 'Escolha pelo menos um marketplace.' })
    .min(1, 'Escolha pelo menos um marketplace.')
    .refine((items) => new Set(items).size === items.length, 'Há marketplaces repetidos.'),
  capitalAvailableCents: centsSchema,
  hoursPerWeek: z
    .number({ error: 'Informe quantas horas por semana.' })
    .int('Informe horas inteiras.')
    .min(1, 'Informe pelo menos 1 hora por semana.')
    .max(112, 'Informe no máximo 112 horas por semana.'),
  revenueGoalCents: centsSchema,
  nichesOfInterest: shortTextList('Nichos', 5),
  hasProducts: z.boolean({ error: 'Responda se já tem produtos.' }),
  hasSuppliers: z.boolean({ error: 'Responda se já tem fornecedores.' }),
  mainDifficulties: shortTextList('Dificuldades', 8),
});

export type DiagnosticAnswers = z.infer<typeof diagnosticAnswersSchema>;

/** Rascunho: qualquer subconjunto das respostas, salvo a cada passo para poder retomar. */
export const diagnosticDraftSchema = diagnosticAnswersSchema.partial().strict();

export type DiagnosticDraft = z.infer<typeof diagnosticDraftSchema>;
