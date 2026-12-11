/**
 * Contrato neutro com o fornecedor de IA (architecture.md, seção 7). Nenhum tipo de SDK
 * de fornecedor aparece aqui: trocar de fornecedor é escrever outro adaptador em `providers/`.
 */

export interface LlmMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface LlmRequest {
  model: string;
  /** Instruções fixas + contexto do usuário. */
  system: string;
  messages: LlmMessage[];
  maxOutputTokens: number;
}

/** Uso normalizado de tokens. */
export interface LlmUsage {
  inputTokens: number;
  outputTokens: number;
  cachedInputTokens: number;
}

export type LlmStreamEvent =
  { type: 'text'; text: string } | { type: 'done'; text: string; usage: LlmUsage };

export interface LlmProvider {
  /** Identificação gravada em `AiUsage.provider`. */
  readonly name: string;
  /** Respostas simuladas não vêm de um modelo de IA (a interface avisa o usuário). */
  readonly simulated: boolean;
  generate(request: LlmRequest): Promise<{ text: string; usage: LlmUsage }>;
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
}

export interface AiDeps {
  provider: LlmProvider;
  models: ModelRoles;
  limits: AiLimits;
}
