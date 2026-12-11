import { randomUUID } from 'node:crypto';
import type { LlmProvider, LlmRequest, LlmStreamEvent, LlmToolCall, LlmUsage } from '../provider';

/** Estimativa grosseira (≈ 4 caracteres por token), só para o registro de uso simulado. */
const estimateTokens = (text: string) => Math.ceil(text.length / 4);

const NOTICE = '**Modo simulado:** esta resposta não foi gerada por inteligência artificial.';

/**
 * Comandos do modo simulado, só para experimentar as ferramentas sem IA (D-026).
 * Ex.: "/tarefa Comprar etiquetas", "/meta Primeira venda", "/fato Prefiro produtos leves",
 * "/preco 20 30" (custo em reais e margem em %).
 */
function simulatedToolCall(request: LlmRequest, text: string): LlmToolCall | null {
  const offered = new Set((request.tools ?? []).map((t) => t.name));
  const match = /^\/(tarefa|meta|fato|preco)\s+(.+)$/s.exec(text.trim());
  if (!match) return null;
  const [, command, arg = ''] = match;
  const call = (name: string, input: unknown) =>
    offered.has(name) ? { id: randomUUID(), name, input } : null;
  switch (command) {
    case 'tarefa':
      return call('propose_task', { title: arg.slice(0, 120) });
    case 'meta':
      return call('propose_business_update', {
        type: 'CREATE_PLAN_ITEM',
        data: { kind: 'GOAL', title: arg.slice(0, 120) },
      });
    case 'fato':
      return call('propose_business_update', {
        type: 'ADD_FACT',
        data: { text: arg.slice(0, 300) },
      });
    default: {
      const [cost = '', margin = ''] = arg.split(/\s+/);
      return call('calculate_pricing', {
        costCents: Math.round(Number(cost.replace(',', '.')) * 100),
        marginBps: Math.round(Number(margin.replace(',', '.')) * 100),
      });
    }
  }
}

function reply(request: LlmRequest): { text: string; toolCalls: LlmToolCall[] } {
  const last = request.messages.at(-1);
  if (last?.role === 'tool') {
    // Propostas: o texto da ferramenta é instrução ao modelo, não ao usuário.
    const call = request.messages
      .flatMap((m) => (m.role === 'assistant' ? (m.toolCalls ?? []) : []))
      .find((c) => c.id === last.toolCallId);
    const text = call?.name.startsWith('propose_')
      ? 'Preparei a sugestão abaixo. Ela só será aplicada se você confirmar.'
      : `Resultado da ferramenta:\n\n${last.content}`;
    return { text: `${NOTICE}\n\n${text}`, toolCalls: [] };
  }
  const question = last?.role === 'user' ? last.content : '';
  const toolCall = simulatedToolCall(request, question);
  if (toolCall) return { text: '', toolCalls: [toolCall] };
  return {
    text: [
      NOTICE,
      '',
      `Recebi sua mensagem: "${question.slice(0, 300)}"`,
      '',
      'Quando a IA estiver ativada, o estrategista vai responder considerando o seu diagnóstico, ' +
        'a fase das suas jornadas, seus produtos, custos, metas e as taxas que você cadastrou. ' +
        'Por enquanto, nenhum dado é enviado a um fornecedor de IA e não há custo.',
    ].join('\n'),
    toolCalls: [],
  };
}

/** Saídas estruturadas conhecidas do modo simulado (conteúdo claramente marcado como simulado). */
function simulatedOutput(request: LlmRequest): string {
  const name = request.output?.name;
  if (name === 'initial_analysis') {
    return JSON.stringify({
      profileSummary:
        'Análise simulada: quando a IA estiver ativada, aqui aparecerá um resumo do seu perfil a partir do diagnóstico.',
      attentionPoints: ['Simulado: pontos de atenção do seu perfil aparecerão aqui.'],
      firstSteps: ['Simulado: siga a próxima tarefa da sua jornada enquanto isso.'],
    });
  }
  if (name === 'conversation_summary') {
    return JSON.stringify({ summary: 'Resumo simulado das mensagens anteriores.' });
  }
  if (name === 'listing') {
    // Só o nome que o usuário cadastrou; o resto fica marcado para preencher (RN-09.4).
    const last = request.messages.at(-1);
    const product =
      (last?.role === 'user' && /^Produto: (.+)$/m.exec(last.content)?.[1]?.trim()) || 'Produto';
    return JSON.stringify({
      titleOptions: [
        `${product} [preencher: característica principal]`,
        `${product} — título simulado 2`,
        `${product} — título simulado 3`,
      ],
      description:
        `Texto simulado: quando a IA estiver ativada, aqui aparecerá a descrição de "${product}" ` +
        'escrita a partir do que você cadastrou.\n\nMaterial: [preencher: material]\n' +
        'Medidas: [preencher: medidas]\nO que vem na embalagem: [preencher: itens inclusos]',
      features: ['Simulado: características aparecerão aqui.'],
      benefits: ['Simulado: benefícios para quem compra aparecerão aqui.'],
      sellingPoints: ['Simulado: argumentos de venda aparecerão aqui.'],
      keywords: [product.toLowerCase()],
      differentiation: 'Simulado: sugestões de diferenciação aparecerão aqui.',
    });
  }
  throw new Error(`Saída simulada desconhecida: ${name}`);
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
 * chat, streaming, ferramentas, contexto, registro de uso e limites antes do uso pago.
 */
export class SimulatedLlmProvider implements LlmProvider {
  readonly name = 'simulated';
  readonly simulated = true;

  /** `delayMs`: pausa entre pedaços do streaming (0 nos testes). */
  constructor(private readonly delayMs = 25) {}

  async generate(request: LlmRequest) {
    const text = request.output ? simulatedOutput(request) : reply(request).text;
    return { text, usage: usageOf(request, text) };
  }

  async *stream(request: LlmRequest, signal?: AbortSignal): AsyncIterable<LlmStreamEvent> {
    const { text, toolCalls } = reply(request);
    for (const piece of text.match(/\S+\s*/g) ?? []) {
      if (signal?.aborted) return;
      if (this.delayMs > 0) await new Promise((r) => setTimeout(r, this.delayMs));
      yield { type: 'text', text: piece };
    }
    yield { type: 'done', text, toolCalls, usage: usageOf(request, text) };
  }

  estimateCostMicros() {
    return 0;
  }
}
