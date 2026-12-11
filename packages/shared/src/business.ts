import { z } from 'zod';

/** Cadastros de "Meu negócio" e do planejador (RN-10, D-023). Mesmas regras no frontend e na API. */

const MAX_CENTS = 1_000_000_000;

const text = (label: string, max: number) =>
  z
    .string({ error: `${label}: texto inválido.` })
    .trim()
    .min(1, `Informe ${label.toLowerCase()}.`)
    .max(max, `${label}: use no máximo ${max} caracteres.`);

/** Texto opcional: vazio vira null (apaga o valor). */
const optionalText = (label: string, max: number) =>
  z
    .string({ error: `${label}: texto inválido.` })
    .trim()
    .max(max, `${label}: use no máximo ${max} caracteres.`)
    .transform((v) => (v === '' ? null : v))
    .nullable()
    .optional();

const optionalCents = z
  .number({ error: 'Valor inválido.' })
  .int('Valor inválido.')
  .min(0, 'O valor não pode ser negativo.')
  .max(MAX_CENTS, 'Valor acima do permitido.')
  .nullable()
  .optional();

/** Data no formato AAAA-MM-DD (sem horário). */
const optionalDate = z.iso.date('Data inválida.').nullable().optional();

export const businessUpdateSchema = z
  .object({
    name: text('Nome do negócio', 80),
    description: optionalText('Descrição', 500),
    niche: optionalText('Nicho principal', 80),
  })
  .partial()
  .strict();
export type BusinessUpdate = z.infer<typeof businessUpdateSchema>;

export const supplierInputSchema = z
  .object({
    name: text('Nome do fornecedor', 80),
    contact: optionalText('Contato', 120),
    channel: optionalText('Canal', 80),
    notes: optionalText('Observações', 500),
  })
  .strict();
export type SupplierInput = z.infer<typeof supplierInputSchema>;

export const PRODUCT_STATUSES = ['IDEA', 'VALIDATING', 'ACTIVE', 'PAUSED', 'DISCONTINUED'] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];
export const PRODUCT_STATUS_LABELS: Record<ProductStatus, string> = {
  IDEA: 'Ideia',
  VALIDATING: 'Em validação',
  ACTIVE: 'À venda',
  PAUSED: 'Pausado',
  DISCONTINUED: 'Descontinuado',
};

export const productInputSchema = z
  .object({
    name: text('Nome do produto', 100),
    description: optionalText('Descrição', 1000),
    status: z.enum(PRODUCT_STATUSES, { error: 'Status inválido.' }).optional(),
    /** Custo por unidade (compra, embalagem, transporte até você), em centavos. */
    costCents: optionalCents,
    supplierId: z.string().min(1).nullable().optional(),
  })
  .strict();
export type ProductInput = z.infer<typeof productInputSchema>;

export const PLAN_ITEM_KINDS = ['GOAL', 'INVESTMENT', 'DECISION'] as const;
export type PlanItemKind = (typeof PLAN_ITEM_KINDS)[number];
export const PLAN_ITEM_STATUSES = ['ACTIVE', 'DONE', 'CANCELED'] as const;
export type PlanItemStatus = (typeof PLAN_ITEM_STATUSES)[number];
export const PLAN_ITEM_STATUS_LABELS: Record<PlanItemStatus, string> = {
  ACTIVE: 'Ativo',
  DONE: 'Concluído',
  CANCELED: 'Cancelado',
};

export const planItemInputSchema = z
  .object({
    kind: z.enum(PLAN_ITEM_KINDS, { error: 'Tipo inválido.' }),
    title: text('Título', 120),
    /** Decisão: justificativa. Meta e investimento: detalhes. */
    description: optionalText('Descrição', 1000),
    amountCents: optionalCents,
    /** Meta: data-alvo. Decisão: data da decisão. */
    targetDate: optionalDate,
    status: z.enum(PLAN_ITEM_STATUSES, { error: 'Status inválido.' }).optional(),
  })
  .strict();
export type PlanItemInput = z.infer<typeof planItemInputSchema>;
/** Na edição o tipo não muda. */
export const planItemUpdateSchema = planItemInputSchema.omit({ kind: true }).partial().strict();
export type PlanItemUpdate = z.infer<typeof planItemUpdateSchema>;

/** Tarefa avulsa do planejador (sem jornada). */
export const taskInputSchema = z
  .object({
    title: text('Título', 120),
    description: optionalText('Descrição', 1000),
    dueDate: optionalDate,
  })
  .strict();
export type TaskInput = z.infer<typeof taskInputSchema>;

/** Filtro do quadro: todas, só avulsas ou só da fase atual das jornadas. */
export const TASK_SCOPES = ['ALL', 'USER', 'JOURNEY'] as const;
export type TaskScope = (typeof TASK_SCOPES)[number];
