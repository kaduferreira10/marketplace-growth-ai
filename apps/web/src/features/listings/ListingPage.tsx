import { countPlaceholders, listingUpdateSchema, MARKETPLACE_LABELS } from '@mgai/shared';
import { Check, Copy, Pencil, Trash2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router';
import { PageHeader } from '../../components/layout/PageHeader';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { firstIssue, FormCard } from '../../components/ui/EditableList';
import { ErrorBlock, LoadingBlock } from '../../components/ui/QueryState';
import { TextArea } from '../../components/ui/TextArea';
import { TextField } from '../../components/ui/TextField';
import { useDeleteListing, useListing, useUpdateListing, type Listing } from './use-listings';

const BACK = { to: '/ferramentas/anuncios', label: 'Anúncios' };

const LISTS = [
  ['features', 'Características'],
  ['benefits', 'Benefícios'],
  ['sellingPoints', 'Argumentos de venda'],
  ['keywords', 'Palavras-chave'],
] as const;
type ListKey = (typeof LISTS)[number][0];

/** Destaca os trechos "[preencher: ...]" que o usuário precisa completar (RN-09.4). */
function Highlighted({ text }: { text: string }) {
  const parts = text.split(/(\[preencher:[^\]]*\])/gi);
  return (
    <>
      {parts.map((part, i) =>
        /^\[preencher:/i.test(part) ? (
          <mark key={i} className="rounded bg-amber-100 px-0.5 text-amber-900">
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  );
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`Copiar ${label}`}
      className="-my-2 -mr-2 flex size-11 shrink-0 items-center justify-center rounded-lg text-text-muted hover:bg-surface-muted hover:text-text"
    >
      {copied ? (
        <Check className="size-4 text-green-700" aria-hidden="true" />
      ) : (
        <Copy className="size-4" aria-hidden="true" />
      )}
    </button>
  );
}

function Section({ title, copy, children }: { title: string; copy: string; children: ReactNode }) {
  return (
    <Card className="space-y-2">
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-semibold">{title}</h2>
        <CopyButton text={copy} label={title.toLowerCase()} />
      </div>
      <div className="text-sm break-words">{children}</div>
    </Card>
  );
}

const toLines = (items: string[]) => items.join('\n');
const fromLines = (text: string) =>
  text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

function EditForm({ listing, close }: { listing: Listing; close: () => void }) {
  const update = useUpdateListing();
  const [form, setForm] = useState({
    title: listing.title,
    titleOptions: toLines(listing.titleOptions),
    description: listing.description,
    features: toLines(listing.features),
    benefits: toLines(listing.benefits),
    sellingPoints: toLines(listing.sellingPoints),
    keywords: toLines(listing.keywords),
    differentiation: listing.differentiation ?? '',
  });
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  async function submit() {
    const parsed = listingUpdateSchema.safeParse({
      title: form.title,
      titleOptions: fromLines(form.titleOptions),
      description: form.description,
      features: fromLines(form.features),
      benefits: fromLines(form.benefits),
      sellingPoints: fromLines(form.sellingPoints),
      keywords: fromLines(form.keywords),
      differentiation: form.differentiation.trim() || null,
    });
    if (!parsed.success) return firstIssue(parsed);
    await update.mutateAsync({ id: listing.id, ...parsed.data });
    close();
    return null;
  }

  return (
    <FormCard title="Editar anúncio" onSubmit={submit} onCancel={close}>
      <TextField
        label="Título escolhido"
        value={form.title}
        onChange={(e) => set({ title: e.target.value })}
      />
      <TextArea
        label="Opções de título"
        hint="Uma por linha."
        rows={4}
        value={form.titleOptions}
        onChange={(e) => set({ titleOptions: e.target.value })}
      />
      <TextArea
        label="Descrição"
        rows={8}
        value={form.description}
        onChange={(e) => set({ description: e.target.value })}
      />
      {LISTS.map(([key, label]) => (
        <TextArea
          key={key}
          label={label}
          hint="Um item por linha."
          rows={4}
          value={form[key]}
          onChange={(e) => set({ [key]: e.target.value } as Partial<typeof form>)}
        />
      ))}
      <TextArea
        label="Diferenciação (opcional)"
        value={form.differentiation}
        onChange={(e) => set({ differentiation: e.target.value })}
      />
    </FormCard>
  );
}

/** Um anúncio gerado: ver, copiar, escolher o título, editar e excluir (RN-09.5). */
export function ListingPage() {
  const { id = '' } = useParams();
  const listing = useListing(id);
  const update = useUpdateListing();
  const remove = useDeleteListing();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (listing.isPending) return <LoadingBlock />;
  if (listing.isError) return <ErrorBlock onRetry={() => listing.refetch()} />;
  if (!listing.data) {
    return (
      <>
        <PageHeader title="Anúncio não encontrado" back={BACK} />
        <Card className="text-sm text-text-muted">Este anúncio não existe ou foi excluído.</Card>
      </>
    );
  }
  const l = listing.data;
  const pending = countPlaceholders([
    l.title,
    ...l.titleOptions,
    l.description,
    ...l.features,
    ...l.benefits,
    ...l.sellingPoints,
    l.differentiation,
  ]);

  async function chooseTitle(title: string) {
    setError(null);
    const {
      id: listingId,
      titleOptions,
      description,
      features,
      benefits,
      sellingPoints,
      keywords,
      differentiation,
    } = l;
    try {
      await update.mutateAsync({
        id: listingId,
        title,
        titleOptions,
        description,
        features,
        benefits,
        sellingPoints,
        keywords,
        differentiation,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar.');
    }
  }

  async function onDelete() {
    if (!window.confirm('Excluir este anúncio?')) return;
    try {
      await remove.mutateAsync(l.id);
      navigate('/ferramentas/anuncios');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível excluir.');
    }
  }

  return (
    <>
      <PageHeader
        title={l.product?.name ?? 'Produto excluído'}
        description={`${MARKETPLACE_LABELS[l.marketplace]} · versão ${l.version}`}
        back={BACK}
      />
      <div className="space-y-4">
        {pending > 0 && (
          <Alert>
            {pending === 1 ? 'Há 1 trecho' : `Há ${pending} trechos`} marcado
            {pending === 1 ? '' : 's'} com <strong>[preencher: …]</strong>: complete com as
            informações reais do produto antes de publicar.
          </Alert>
        )}
        <p className="text-xs text-text-muted">
          Limites de caracteres, regras de categoria e políticas mudam: confira no portal do{' '}
          {MARKETPLACE_LABELS[l.marketplace]} antes de publicar.
        </p>
        {error && <Alert tone="error">{error}</Alert>}

        {editing ? (
          <EditForm listing={l} close={() => setEditing(false)} />
        ) : (
          <>
            <Section title="Título" copy={l.title}>
              <p className="font-medium">
                <Highlighted text={l.title} />
              </p>
              {l.titleOptions.length > 1 && (
                <div className="mt-3 space-y-2">
                  <p className="text-xs text-text-muted">Outras opções:</p>
                  <ul className="space-y-2">
                    {l.titleOptions
                      .filter((t) => t !== l.title)
                      .map((t) => (
                        <li
                          key={t}
                          className="flex items-center justify-between gap-2 rounded-lg border border-border p-2"
                        >
                          <span className="min-w-0 break-words">
                            <Highlighted text={t} />
                          </span>
                          <Button
                            variant="secondary"
                            className="shrink-0"
                            disabled={update.isPending}
                            onClick={() => chooseTitle(t)}
                          >
                            Usar
                          </Button>
                        </li>
                      ))}
                  </ul>
                </div>
              )}
            </Section>
            <Section title="Descrição" copy={l.description}>
              <p className="whitespace-pre-line">
                <Highlighted text={l.description} />
              </p>
            </Section>
            {LISTS.map(([key, label]) =>
              l[key as ListKey].length > 0 ? (
                <Section
                  key={key}
                  title={label}
                  copy={key === 'keywords' ? l.keywords.join(', ') : toLines(l[key])}
                >
                  <ul className="list-disc space-y-1 pl-5">
                    {l[key].map((item) => (
                      <li key={item}>
                        <Highlighted text={item} />
                      </li>
                    ))}
                  </ul>
                </Section>
              ) : null,
            )}
            {l.differentiation && (
              <Section title="Diferenciação" copy={l.differentiation}>
                <p className="whitespace-pre-line">
                  <Highlighted text={l.differentiation} />
                </p>
              </Section>
            )}
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button className="sm:flex-1" onClick={() => setEditing(true)}>
                <Pencil className="mr-1.5 size-4" aria-hidden="true" />
                Editar
              </Button>
              <Button variant="secondary" className="sm:flex-1" onClick={onDelete}>
                <Trash2 className="mr-1.5 size-4" aria-hidden="true" />
                Excluir
              </Button>
            </div>
          </>
        )}
      </div>
    </>
  );
}
