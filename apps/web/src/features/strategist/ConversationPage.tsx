import { MAX_STRATEGIST_MESSAGE, strategistMessageSchema } from '@mgai/shared';
import { useQueryClient } from '@tanstack/react-query';
import { SendHorizontal } from 'lucide-react';
import { Fragment, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import Markdown from 'react-markdown';
import { useParams } from 'react-router';
import { PageHeader } from '../../components/layout/PageHeader';
import { Alert } from '../../components/ui/Alert';
import { Card } from '../../components/ui/Card';
import { ErrorBlock, LoadingBlock } from '../../components/ui/QueryState';
import { ProposalCard } from './ProposalCard';
import { UsageNote } from '../../components/ui/UsageNote';
import { sendMessage, STRATEGIST_KEY, useConversation, useStrategistUsage } from './use-strategist';

const BACK = { to: '/estrategista', label: 'Conversas' };

/** Resposta do estrategista em Markdown, sem HTML bruto (D-017). */
function AssistantText({ text }: { text: string }) {
  return (
    <div className="space-y-2 break-words [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5">
      <Markdown skipHtml>{text}</Markdown>
    </div>
  );
}

function Bubble({ role, children }: { role: 'USER' | 'ASSISTANT'; children: React.ReactNode }) {
  const user = role === 'USER';
  return (
    <li className={`flex ${user ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
          user
            ? 'bg-brand-600 whitespace-pre-wrap break-words text-white'
            : 'border border-border bg-surface'
        }`}
      >
        <span className="sr-only">{user ? 'Você: ' : 'Estrategista: '}</span>
        {children}
      </div>
    </li>
  );
}

export function ConversationPage() {
  const { id = '' } = useParams();
  const conversation = useConversation(id);
  const usage = useStrategistUsage();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState<{ question: string; answer: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [conversation.data?.messages.length, pending?.answer]);

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    if (pending) return;
    const parsed = strategistMessageSchema.safeParse({ content: draft });
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? 'Mensagem inválida.');
    const question = parsed.data.content;
    setError(null);
    setDraft('');
    setPending({ question, answer: '' });
    abortRef.current = new AbortController();
    try {
      await sendMessage(
        id,
        question,
        (ev) => {
          if (ev.type === 'text') {
            setPending((p) => (p ? { ...p, answer: p.answer + ev.text } : p));
          } else if (ev.type === 'error') {
            setError(ev.message);
          }
        },
        abortRef.current.signal,
      );
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      setError(err instanceof Error ? err.message : 'Não foi possível enviar.');
      setDraft(question);
    }
    await queryClient.invalidateQueries({ queryKey: STRATEGIST_KEY });
    setPending(null);
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    // Enter envia no computador; Shift+Enter quebra linha.
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void submit();
    }
  }

  if (conversation.isPending) return <LoadingBlock />;
  if (conversation.isError) return <ErrorBlock onRetry={() => conversation.refetch()} />;
  if (!conversation.data) {
    return (
      <>
        <PageHeader title="Conversa não encontrada" back={BACK} />
        <Card className="text-sm text-text-muted">Esta conversa não existe ou foi excluída.</Card>
      </>
    );
  }

  const { title, messages } = conversation.data;
  // Enquanto a resposta chega, a pergunta já gravada não aparece duas vezes.
  const saved =
    pending && messages.at(-1)?.content === pending.question ? messages.slice(0, -1) : messages;

  return (
    <>
      <PageHeader title={title} back={BACK} />
      <div className="space-y-4 pb-36 md:pb-28">
        <UsageNote usage={usage.data} unit="consultas" />
        {saved.length === 0 && !pending && (
          <Card className="text-sm text-text-muted">
            Pergunte o que quiser sobre o seu negócio: por onde começar, como escolher produtos,
            como calcular o preço. O estrategista não promete resultados nem inventa taxas ou dados
            de mercado.
            {usage.data?.simulated && (
              <span className="mt-2 block">
                No modo simulado, experimente as sugestões com:{' '}
                <code>/tarefa Comprar etiquetas</code>, <code>/meta Primeira venda</code>,{' '}
                <code>/fato Prefiro produtos leves</code> ou <code>/preco 20 30</code> (custo em
                reais e margem em %).
              </span>
            )}
          </Card>
        )}
        <ol className="space-y-3" aria-live="polite">
          {saved.map((m) => (
            <Fragment key={m.id}>
              <Bubble role={m.role}>
                {m.role === 'USER' ? m.content : <AssistantText text={m.content} />}
              </Bubble>
              {m.proposals.length > 0 && (
                <li>
                  <ul className="space-y-2 sm:max-w-[85%]">
                    {m.proposals.map((p) => (
                      <ProposalCard key={p.id} messageId={m.id} proposal={p} />
                    ))}
                  </ul>
                </li>
              )}
            </Fragment>
          ))}
          {pending && (
            <>
              <Bubble role="USER">{pending.question}</Bubble>
              <Bubble role="ASSISTANT">
                {pending.answer ? (
                  <AssistantText text={pending.answer} />
                ) : (
                  <span className="text-text-muted">Pensando…</span>
                )}
              </Bubble>
            </>
          )}
        </ol>
        {error && <Alert tone="error">{error}</Alert>}
        <div ref={endRef} />
      </div>

      {/* Campo fixo acima do menu inferior no celular. */}
      <form
        onSubmit={submit}
        className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 border-t border-border bg-surface/95 p-3 backdrop-blur md:bottom-0 md:left-60"
      >
        <div className="mx-auto flex max-w-3xl items-end gap-2">
          <label htmlFor="mensagem" className="sr-only">
            Sua mensagem
          </label>
          <textarea
            id="mensagem"
            rows={1}
            maxLength={MAX_STRATEGIST_MESSAGE}
            placeholder="Escreva sua pergunta…"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            className="max-h-40 min-h-11 flex-1 resize-none rounded-lg border border-border bg-surface px-3 py-2.5 text-base outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
          <button
            type="submit"
            aria-label="Enviar"
            disabled={pending !== null || draft.trim() === ''}
            className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-white disabled:opacity-50"
          >
            <SendHorizontal className="size-5" aria-hidden="true" />
          </button>
        </div>
      </form>
    </>
  );
}
