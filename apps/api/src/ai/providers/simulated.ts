import type { LlmProvider, LlmRequest, LlmStreamEvent, LlmUsage } from '../provider';

/** Estimativa grosseira (≈ 4 caracteres por token), só para o registro de uso simulado. */
const estimateTokens = (text: string) => Math.ceil(text.length / 4);

function reply(request: LlmRequest): string {
  const last = [...request.messages].reverse().find((m) => m.role === 'user');
  const question = (last?.content ?? '').slice(0, 300);
  return [
    '**Modo simulado:** esta resposta não foi gerada por inteligência artificial.',
    '',
    `Recebi sua mensagem: "${question}"`,
    '',
    'Quando a IA estiver ativada, o estrategista vai responder considerando o seu diagnóstico, ' +
      'a fase das suas jornadas, seus produtos, custos, metas e as taxas que você cadastrou. ' +
      'Por enquanto, nenhum dado é enviado a um fornecedor de IA e não há custo.',
  ].join('\n');
}

function usageOf(request: LlmRequest, text: string): LlmUsage {
  const input = request.system + request.messages.map((m) => m.content).join('\n');
  return {
    inputTokens: estimateTokens(input),
    outputTokens: estimateTokens(text),
    cachedInputTokens: 0,
  };
}

/**
 * Fornecedor simulado (D-025): determinístico, sem rede e sem custo. Permite construir e testar
 * chat, streaming, contexto, registro de uso e limites antes de aprovar o uso pago.
 */
export class SimulatedLlmProvider implements LlmProvider {
  readonly name = 'simulated';
  readonly simulated = true;

  /** `delayMs`: pausa entre pedaços do streaming (0 nos testes). */
  constructor(private readonly delayMs = 25) {}

  async generate(request: LlmRequest) {
    const text = reply(request);
    return { text, usage: usageOf(request, text) };
  }

  async *stream(request: LlmRequest, signal?: AbortSignal): AsyncIterable<LlmStreamEvent> {
    const text = reply(request);
    for (const piece of text.match(/\S+\s*/g) ?? []) {
      if (signal?.aborted) return;
      if (this.delayMs > 0) await new Promise((r) => setTimeout(r, this.delayMs));
      yield { type: 'text', text: piece };
    }
    yield { type: 'done', text, usage: usageOf(request, text) };
  }

  estimateCostMicros() {
    return 0;
  }
}
