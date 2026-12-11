import { z } from 'zod';
import {
  businessUpdateSchema,
  type PlanItemKind,
  planItemInputSchema,
  productInputSchema,
  supplierInputSchema,
  taskInputSchema,
} from './business';

/* ---------- Memória do negócio (RN-06) ---------- */

export const MAX_MEMORY_FACTS = 30;

export const memoryFactTextSchema = z
  .string({ error: 'Texto inválido.' })
  .trim()
  .min(1, 'Escreva o fato.')
  .max(300, 'Use no máximo 300 caracteres.');

export const memoryFactInputSchema = z.object({ text: memoryFactTextSchema }).strict();
export type MemoryFactInput = z.infer<typeof memoryFactInputSchema>;

/** Formato de `Business.memory`. Lido com validação: formato desconhecido vira lista vazia. */
export const businessMemorySchema = z.object({
  facts: z.array(z.object({ id: z.string(), text: z.string() })).max(MAX_MEMORY_FACTS),
});
export type BusinessMemory = z.infer<typeof businessMemorySchema>;

/* ---------- Propostas do estrategista (RN-05.6, RN-06.2) ---------- */

/** Produto proposto pela IA: sem fornecedor (o usuário escolhe depois). */
const proposedProductSchema = productInputSchema.omit({ supplierId: true });

/**
 * O que o estrategista pode propor. Nada é gravado sem confirmação do usuário; ao confirmar,
 * os dados passam pelas mesmas regras dos cadastros feitos à mão.
 */
export const proposalPayloadSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('UPDATE_BUSINESS'), data: businessUpdateSchema }),
  z.object({ type: z.literal('CREATE_PRODUCT'), data: proposedProductSchema }),
  z.object({ type: z.literal('CREATE_SUPPLIER'), data: supplierInputSchema }),
  z.object({ type: z.literal('CREATE_PLAN_ITEM'), data: planItemInputSchema }),
  z.object({ type: z.literal('CREATE_TASK'), data: taskInputSchema }),
  z.object({ type: z.literal('ADD_FACT'), data: memoryFactInputSchema }),
]);
export type ProposalPayload = z.infer<typeof proposalPayloadSchema>;
export type ProposalType = ProposalPayload['type'];

export const PROPOSAL_STATUSES = ['PENDING', 'ACCEPTED', 'REJECTED'] as const;
export type ProposalStatus = (typeof PROPOSAL_STATUSES)[number];

export const proposalSchema = z.object({
  id: z.string(),
  payload: proposalPayloadSchema,
  status: z.enum(PROPOSAL_STATUSES),
  resolvedAt: z.string().nullable(),
});
export type Proposal = z.infer<typeof proposalSchema>;

/* ---------- Análise inicial (RN-02.3) ---------- */

const analysisItem = z.string().trim().min(1).max(400);

/** Saída estruturada da análise inicial, validada antes de salvar. */
export const initialAnalysisSchema = z
  .object({
    profileSummary: z.string().trim().min(1).max(1200),
    attentionPoints: z.array(analysisItem).min(1).max(5),
    firstSteps: z.array(analysisItem).min(1).max(5),
  })
  .strict();
export type InitialAnalysis = z.infer<typeof initialAnalysisSchema>;

/** `Message.metadata` das respostas do estrategista (e da análise inicial). */
export const messageMetadataSchema = z.object({
  proposals: z.array(proposalSchema).default([]),
  analysis: initialAnalysisSchema.optional(),
});
export type MessageMetadata = z.infer<typeof messageMetadataSchema>;

export const PLAN_ITEM_KIND_NAMES: Record<PlanItemKind, string> = {
  GOAL: 'meta',
  INVESTMENT: 'investimento',
  DECISION: 'decisão',
};

/** Descrição curta da proposta (histórico e cartão no chat). */
export function describeProposal(p: ProposalPayload): string {
  switch (p.type) {
    case 'UPDATE_BUSINESS':
      return 'dados do negócio atualizados';
    case 'CREATE_PRODUCT':
      return `produto ${p.data.name}`;
    case 'CREATE_SUPPLIER':
      return `fornecedor ${p.data.name}`;
    case 'CREATE_PLAN_ITEM':
      return `${PLAN_ITEM_KIND_NAMES[p.data.kind]} ${p.data.title}`;
    case 'CREATE_TASK':
      return `tarefa ${p.data.title}`;
    case 'ADD_FACT':
      return 'fato guardado na memória';
  }
}
