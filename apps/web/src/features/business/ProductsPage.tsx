import {
  formatBps,
  formatCents,
  PRODUCT_STATUS_LABELS,
  PRODUCT_STATUSES,
  productInputSchema,
  type ProductStatus,
} from '@mgai/shared';
import { useState } from 'react';
import { Link } from 'react-router';
import { PageHeader } from '../../components/layout/PageHeader';
import { MoneyField } from '../../components/ui/MoneyField';
import { ErrorBlock, LoadingBlock } from '../../components/ui/QueryState';
import { SelectField } from '../../components/ui/SelectField';
import { TextArea } from '../../components/ui/TextArea';
import { TextField } from '../../components/ui/TextField';
import { EditableList, firstIssue, FormCard } from '../../components/ui/EditableList';
import { BACK_TO_BUSINESS } from './sections';
import {
  useDeleteProduct,
  useProducts,
  useSaveProduct,
  useSuppliers,
  type Product,
} from './use-business';

const STATUS_OPTIONS = PRODUCT_STATUSES.map((value) => ({
  value,
  label: PRODUCT_STATUS_LABELS[value],
}));

function ProductForm({ product, close }: { product: Product | null; close: () => void }) {
  const save = useSaveProduct();
  const suppliers = useSuppliers();
  const [form, setForm] = useState({
    name: product?.name ?? '',
    description: product?.description ?? '',
    status: (product?.status ?? 'IDEA') as ProductStatus,
    supplierId: product?.supplier?.id ?? '',
  });
  const [cost, setCost] = useState({ cents: product?.costCents ?? undefined, text: '' });
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  async function submit() {
    if (cost.cents === undefined && cost.text.trim() !== '') return 'Custo inválido.';
    const parsed = productInputSchema.safeParse({
      ...form,
      costCents: cost.cents ?? null,
      supplierId: form.supplierId || null,
    });
    if (!parsed.success) return firstIssue(parsed);
    await save.mutateAsync({ ...parsed.data, id: product?.id });
    close();
    return null;
  }

  return (
    <FormCard
      title={product ? 'Editar produto' : 'Novo produto'}
      onSubmit={submit}
      onCancel={close}
    >
      <TextField label="Nome" value={form.name} onChange={(e) => set({ name: e.target.value })} />
      <SelectField
        label="Situação"
        options={STATUS_OPTIONS}
        value={form.status}
        onChange={(e) => set({ status: e.target.value as ProductStatus })}
      />
      <MoneyField
        label="Custo por unidade (R$, opcional)"
        hint="Quanto você paga por unidade: compra, embalagem e frete até você."
        cents={cost.cents}
        onChange={(cents, text) => setCost({ cents, text })}
      />
      <SelectField
        label="Fornecedor (opcional)"
        options={[
          { value: '', label: 'Nenhum' },
          ...(suppliers.data ?? []).map((s) => ({ value: s.id, label: s.name })),
        ]}
        value={form.supplierId}
        onChange={(e) => set({ supplierId: e.target.value })}
      />
      <TextArea
        label="Descrição (opcional)"
        value={form.description}
        onChange={(e) => set({ description: e.target.value })}
      />
    </FormCard>
  );
}

export function ProductsPage() {
  const products = useProducts();
  const remove = useDeleteProduct();

  return (
    <>
      <PageHeader
        title="Produtos"
        description="Ideias, produtos em validação e os que você já vende, com o custo de cada um."
        back={BACK_TO_BUSINESS}
      />
      {products.isPending ? (
        <LoadingBlock />
      ) : products.isError ? (
        <ErrorBlock onRetry={() => products.refetch()} />
      ) : (
        <EditableList
          items={products.data}
          addLabel="Adicionar produto"
          empty={
            <>
              Nenhum produto cadastrado ainda. Pode começar por uma ideia. Fornecedores são
              cadastrados em{' '}
              <Link to="/meu-negocio/fornecedores" className="font-medium text-brand-600 underline">
                Fornecedores
              </Link>
              .
            </>
          }
          renderForm={(item, close) => <ProductForm product={item} close={close} />}
          onDelete={(item) => remove.mutateAsync(item.id)}
          deleteMessage={(item) => `Excluir "${item.name}"?`}
          renderItem={(item) => (
            <>
              <p className="font-semibold break-words">{item.name}</p>
              <p>
                <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">
                  {PRODUCT_STATUS_LABELS[item.status]}
                </span>
              </p>
              <p className="text-text-muted">
                Custo: {item.costCents === null ? 'não informado' : formatCents(item.costCents)}
                {item.supplier && ` · ${item.supplier.name}`}
              </p>
              <p className="text-text-muted">
                {item.pricing
                  ? `Preço salvo: ${formatCents(item.pricing.chosen.priceCents)} · margem ${formatBps(item.pricing.chosen.marginBps)}`
                  : 'Preço ainda não calculado'}
                {' · '}
                <Link
                  to={`/ferramentas/precificacao?produto=${item.id}`}
                  className="font-medium text-brand-600 underline underline-offset-2"
                >
                  {item.pricing ? 'Recalcular' : 'Calcular preço'}
                </Link>
                {' · '}
                <Link
                  to={`/ferramentas/anuncios?produto=${item.id}`}
                  className="font-medium text-brand-600 underline underline-offset-2"
                >
                  Gerar anúncio
                </Link>
              </p>
              {item.description && (
                <p className="text-text-muted break-words">{item.description}</p>
              )}
            </>
          )}
        />
      )}
    </>
  );
}
