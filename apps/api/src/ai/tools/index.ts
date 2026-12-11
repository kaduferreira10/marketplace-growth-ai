import { randomUUID } from 'node:crypto';
import {
  calculatePricing,
  formatBps,
  formatCents,
  pricingInputSchema,
  proposalPayloadSchema,
  taskInputSchema,
  type Proposal,
} from '@mgai/shared';
import { z } from 'zod';
import type { Database } from '../../lib/prisma';
import { ownedBy, type UserId } from '../../lib/user-scope';
import type { LlmTool, LlmToolCall } from '../provider';

/** Ferramentas do estrategista (architecture.md, seção 7). Entradas validadas com Zod. */

const calculatePricingInput = pricingInputSchema.extend({
  /** Perfil de taxa do usuário; com ele, valem as taxas do perfil. */
  feeProfileId: z.string().min(1).optional(),
});

const businessUpdateInput = proposalPayloadSchema.options.filter(
  (o) => o.shape.type.value !== 'CREATE_TASK',
);
const proposeBusinessUpdateInput = z.discriminatedUnion(
  'type',
  businessUpdateInput as unknown as [
    (typeof businessUpdateInput)[number],
    ...(typeof businessUpdateInput)[number][],
  ],
);

const jsonSchema = (schema: z.ZodType) =>
  z.toJSONSchema(schema, { io: 'input' }) as Record<string, unknown>;

export const STRATEGIST_TOOLS: LlmTool[] = [
  {
    name: 'calculate_pricing',
    description:
      'Calcula preço sugerido, custo total, lucro e margem com a mesma fórmula da calculadora do app. ' +
      'Valores em centavos e percentuais em pontos-base (12,5% = 1250). Use taxas apenas do cadastro ' +
      'do usuário (feeProfileId) ou informadas por ele; nunca invente taxas.',
    inputSchema: jsonSchema(calculatePricingInput),
  },
  {
    name: 'propose_task',
    description:
      'Propõe uma tarefa para o planejador do usuário. Só é criada se o usuário confirmar.',
    inputSchema: jsonSchema(taskInputSchema),
  },
  {
    name: 'propose_business_update',
    description:
      'Propõe uma alteração nos dados do negócio: atualizar nome/nicho/descrição, cadastrar produto, ' +
      'fornecedor, meta, investimento ou decisão, ou guardar um fato na memória do negócio. ' +
      'Nada é gravado sem confirmação do usuário.',
    inputSchema: jsonSchema(proposeBusinessUpdateInput),
  },
];

export const MAX_TOOL_ROUNDS = 3;

export interface ToolOutcome {
  /** Texto devolvido ao modelo como resultado da ferramenta. */
  result: string;
  /** Proposta criada (aguardando confirmação). */
  proposal?: Proposal;
}

const newProposal = (payload: Proposal['payload']): Proposal => ({
  id: randomUUID(),
  payload,
  status: 'PENDING',
  resolvedAt: null,
});

const PENDING_NOTE =
  'Proposta registrada e mostrada ao usuário. Ela só será aplicada se ele confirmar; não diga que já foi feita.';

/** Executa uma chamada de ferramenta no nosso servidor, só com dados do usuário autenticado. */
export async function runTool(
  db: Database,
  userId: UserId,
  call: LlmToolCall,
): Promise<ToolOutcome> {
  switch (call.name) {
    case 'calculate_pricing': {
      const parsed = calculatePricingInput.safeParse(call.input);
      if (!parsed.success)
        return { result: `Entrada inválida: ${parsed.error.issues[0]?.message}` };
      const { feeProfileId, ...input } = parsed.data;
      let source = 'taxa informada na conversa';
      if (feeProfileId) {
        const profile = await db.feeProfile.findFirst({ where: ownedBy(userId, feeProfileId) });
        if (!profile) return { result: 'Perfil de taxa não encontrado no cadastro do usuário.' };
        input.feePercentBps = profile.percentFeeBps;
        input.feeFixedCents = profile.fixedFeeCents;
        source = `perfil de taxa "${profile.name}", informado pelo usuário`;
      }
      const { suggested } = calculatePricing(input);
      if (!suggested) {
        return {
          result:
            'Inviável: impostos, taxa e margem somam 100% ou mais. Não existe preço possível.',
        };
      }
      return {
        result:
          `Preço sugerido: ${formatCents(suggested.priceCents)}. Custo total: ${formatCents(suggested.totalCostCents)}. ` +
          `Lucro: ${formatCents(suggested.profitCents)}. Margem: ${formatBps(suggested.marginBps)}. ` +
          `Taxa usada: ${formatBps(input.feePercentBps)} + ${formatCents(input.feeFixedCents)} (${source}). Estimativa.`,
      };
    }
    case 'propose_task': {
      const parsed = taskInputSchema.safeParse(call.input);
      if (!parsed.success)
        return { result: `Entrada inválida: ${parsed.error.issues[0]?.message}` };
      return {
        result: PENDING_NOTE,
        proposal: newProposal({ type: 'CREATE_TASK', data: parsed.data }),
      };
    }
    case 'propose_business_update': {
      const parsed = proposeBusinessUpdateInput.safeParse(call.input);
      if (!parsed.success)
        return { result: `Entrada inválida: ${parsed.error.issues[0]?.message}` };
      return { result: PENDING_NOTE, proposal: newProposal(parsed.data) };
    }
    default:
      return { result: `Ferramenta desconhecida: ${call.name}` };
  }
}
