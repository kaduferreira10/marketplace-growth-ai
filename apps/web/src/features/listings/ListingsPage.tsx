import {
  listingGenerateSchema,
  MARKETPLACE_LABELS,
  MARKETPLACES,
  type Marketplace,
} from '@mgai/shared';
import { ChevronRight, Sparkles } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { PageHeader } from '../../components/layout/PageHeader';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { firstIssue } from '../../components/ui/EditableList';
import { ErrorBlock, LoadingBlock } from '../../components/ui/QueryState';
import { SelectField } from '../../components/ui/SelectField';
import { TextArea } from '../../components/ui/TextArea';
import { UsageNote } from '../../components/ui/UsageNote';
import { useProducts } from '../business/use-business';
import { BACK_TO_TOOLS } from '../tools/sections';
import { useGenerateListing, useListings, useListingUsage } from './use-listings';

const MARKETPLACE_OPTIONS = MARKETPLACES.map((m) => ({ value: m, label: MARKETPLACE_LABELS[m] }));

function GenerateForm() {
  const products = useProducts();
  const generate = useGenerateListing();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [form, setForm] = useState({
    productId: params.get('produto') ?? '',
    marketplace: 'SHOPEE' as Marketplace,
    notes: '',
  });
  const [error, setError] = useState<string | null>(null);

  if (products.isPending) return <LoadingBlock />;
  if (products.isError) return <ErrorBlock onRetry={() => products.refetch()} />;
  if (products.data.length === 0) {
    return (
      <Card className="text-sm">
        Cadastre um produto primeiro: o anúncio é escrito a partir do que você informar sobre ele.{' '}
        <Link to="/meu-negocio/produtos" className="font-medium text-brand-600 underline">
          Ir para Produtos
        </Link>
      </Card>
    );
  }
  const productId = form.productId || products.data[0]!.id;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const parsed = listingGenerateSchema.safeParse({ ...form, productId });
    const issue = firstIssue(parsed);
    if (issue || !parsed.success) return setError(issue);
    try {
      const listing = await generate.mutateAsync(parsed.data);
      navigate(`/ferramentas/anuncios/${listing.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível gerar o anúncio.');
    }
  }

  return (
    <Card>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <h2 className="font-semibold">Novo anúncio</h2>
        <SelectField
          label="Produto"
          value={productId}
          onChange={(e) => setForm((f) => ({ ...f, productId: e.target.value }))}
          options={products.data.map((p) => ({ value: p.id, label: p.name }))}
        />
        <SelectField
          label="Marketplace"
          value={form.marketplace}
          onChange={(e) => setForm((f) => ({ ...f, marketplace: e.target.value as Marketplace }))}
          options={MARKETPLACE_OPTIONS}
        />
        <TextArea
          label="Detalhes do produto (opcional)"
          hint="Medidas, material, cores, o que vem na embalagem. O anúncio usa só o que você informar; o que faltar vem marcado para você preencher."
          maxLength={1000}
          value={form.notes}
          onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
        />
        {error && <Alert tone="error">{error}</Alert>}
        <Button type="submit" className="w-full" disabled={generate.isPending}>
          <Sparkles className="mr-1.5 size-4" aria-hidden="true" />
          {generate.isPending ? 'Gerando…' : 'Gerar anúncio'}
        </Button>
      </form>
    </Card>
  );
}

const dateFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' });

/** Gerador de anúncios (RN-09): gerar e ver os anúncios já gerados. */
export function ListingsPage() {
  const usage = useListingUsage();
  const listings = useListings();

  return (
    <>
      <PageHeader
        title="Gerador de anúncios"
        description="Títulos, descrição, características e palavras-chave para cada marketplace."
        back={BACK_TO_TOOLS}
      />
      <div className="space-y-4">
        <UsageNote usage={usage.data} unit="gerações de anúncio" />
        <GenerateForm />
        <section aria-labelledby="listings-title" className="space-y-3">
          <h2 id="listings-title" className="font-semibold">
            Seus anúncios
          </h2>
          {listings.isPending ? (
            <LoadingBlock />
          ) : listings.isError ? (
            <ErrorBlock onRetry={() => listings.refetch()} />
          ) : listings.data.length === 0 ? (
            <p className="text-sm text-text-muted">Nenhum anúncio gerado ainda.</p>
          ) : (
            <ul className="space-y-3">
              {listings.data.map((l) => (
                <li key={l.id}>
                  <Link to={`/ferramentas/anuncios/${l.id}`} className="block">
                    <Card className="flex items-center gap-3 p-4 transition-colors hover:border-brand-500">
                      <div className="min-w-0 flex-1 space-y-1 text-sm">
                        <p className="font-semibold break-words">{l.title}</p>
                        <p className="text-text-muted">
                          {l.product?.name ?? 'Produto excluído'} ·{' '}
                          {MARKETPLACE_LABELS[l.marketplace]} · versão {l.version} ·{' '}
                          {dateFormat.format(new Date(l.updatedAt))}
                        </p>
                      </div>
                      <ChevronRight
                        className="size-5 shrink-0 text-text-muted"
                        aria-hidden="true"
                      />
                    </Card>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
