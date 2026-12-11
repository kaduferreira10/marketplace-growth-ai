/**
 * Contrato neutro com o fornecedor de IA (architecture.md, seção 7). Nenhum tipo de SDK
 * de fornecedor aparece aqui: trocar de fornecedor é escrever outro adaptador em `providers/`.
 */

export interface LlmToolCall {
  id: string;
  name: string;
  input: unknown;
}

export type LlmMessage =
  | { role: 'user'; content: string }
  | { role: 'assistant'; content: string; toolCalls?: LlmToolCall[] }
  /** Resultado de uma ferramenta executada no nosso servidor. */
  | { role: 'tool'; toolCallId: string; content: string };

/** Ferramenta oferecida ao modelo (schema JSON gerado a partir do Zod). */
export interface LlmTool {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export interface LlmRequest {
  model: string;
  /** Instruções fixas + contexto do usuário. */
  system: string;
  messages: LlmMessage[];
  maxOutputTokens: number;
  tools?: LlmTool[];
  /** Saída estruturada: o texto devolvido é um JSON nesse formato (validado com Zod por quem chama). */
  output?: { name: string; schema: Record<string, unknown> };
}

/** Uso normalizado de tokens. */
export interface LlmUsage {
  inputTokens: number;
  outputTokens: number;
  cachedInputTokens: number;
}

export type LlmStreamEvent =
  | { type: 'text'; text: string }
  | { type: 'done'; text: string; toolCalls: LlmToolCall[]; usage: LlmUsage };

export interface LlmProvider {
  /** Identificação gravada em `AiUsage.provider`. */
  readonly name: string;
  /** Respostas simuladas não vêm de um modelo de IA (a interface avisa o usuário). */
  readonly simulated: boolean;
  generate(request: LlmRequest): Promise<{ text: string; usage: LlmUsage }>;
  /** Streaming de texto; chamadas de ferramenta chegam no evento final (`done`). */
  stream(request: LlmRequest, signal?: AbortSignal): AsyncIterable<LlmStreamEvent>;
  /** Custo estimado em milionésimos de dólar (US$ 1 = 1.000.000). */
  estimateCostMicros(model: string, usage: LlmUsage): number;
}

/** Papéis de modelo (CLAUDE.md, seção 6): o código de negócio nunca fixa um modelo. */
export interface ModelRoles {
  strategist: string;
  fast: string;
}

/** Limites mensais por plano (RN-11). */
export interface AiLimits {
  strategist: { FREE: number; PRO: number };
  listing: { FREE: number; PRO: number };
}

export interface AiDeps {
  provider: LlmProvider;
  models: ModelRoles;
  limits: AiLimits;
}
