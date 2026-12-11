import { supplierInputSchema } from '@mgai/shared';
import { useState } from 'react';
import { PageHeader } from '../../components/layout/PageHeader';
import { ErrorBlock, LoadingBlock } from '../../components/ui/QueryState';
import { TextArea } from '../../components/ui/TextArea';
import { TextField } from '../../components/ui/TextField';
import { EditableList, firstIssue, FormCard } from '../../components/ui/EditableList';
import { BACK_TO_BUSINESS } from './sections';
import { useDeleteSupplier, useSaveSupplier, useSuppliers, type Supplier } from './use-business';

function SupplierForm({ supplier, close }: { supplier: Supplier | null; close: () => void }) {
  const save = useSaveSupplier();
  const [form, setForm] = useState({
    name: supplier?.name ?? '',
    contact: supplier?.contact ?? '',
    channel: supplier?.channel ?? '',
    notes: supplier?.notes ?? '',
  });
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  async function submit() {
    const parsed = supplierInputSchema.safeParse(form);
    if (!parsed.success) return firstIssue(parsed);
    await save.mutateAsync({ ...parsed.data, id: supplier?.id });
    close();
    return null;
  }

  return (
    <FormCard
      title={supplier ? 'Editar fornecedor' : 'Novo fornecedor'}
      onSubmit={submit}
      onCancel={close}
    >
      <TextField label="Nome" value={form.name} onChange={(e) => set({ name: e.target.value })} />
      <TextField
        label="Contato (opcional)"
        hint="Telefone, e-mail ou nome de quem atende."
        value={form.contact}
        onChange={(e) => set({ contact: e.target.value })}
      />
      <TextField
        label="Onde encontrou (opcional)"
        hint="Ex.: loja física, site, feira, indicação."
        value={form.channel}
        onChange={(e) => set({ channel: e.target.value })}
      />
      <TextArea
        label="Observações (opcional)"
        value={form.notes}
        onChange={(e) => set({ notes: e.target.value })}
      />
    </FormCard>
  );
}

export function SuppliersPage() {
  const suppliers = useSuppliers();
  const remove = useDeleteSupplier();

  return (
    <>
      <PageHeader
        title="Fornecedores"
        description="De quem você compra ou pretende comprar."
        back={BACK_TO_BUSINESS}
      />
      {suppliers.isPending ? (
        <LoadingBlock />
      ) : suppliers.isError ? (
        <ErrorBlock onRetry={() => suppliers.refetch()} />
      ) : (
        <EditableList
          items={suppliers.data}
          addLabel="Adicionar fornecedor"
          empty="Nenhum fornecedor cadastrado ainda."
          renderForm={(item, close) => <SupplierForm supplier={item} close={close} />}
          onDelete={(item) => remove.mutateAsync(item.id)}
          deleteMessage={(item) =>
            item.productCount > 0
              ? `Excluir "${item.name}"? Os ${item.productCount === 1 ? 'produto ligado a ele fica' : `${item.productCount} produtos ligados a ele ficam`} sem fornecedor.`
              : `Excluir "${item.name}"?`
          }
          renderItem={(item) => (
            <>
              <p className="font-semibold break-words">{item.name}</p>
              {item.contact && <p className="break-words">{item.contact}</p>}
              {item.channel && <p className="text-text-muted break-words">{item.channel}</p>}
              {item.notes && <p className="text-text-muted break-words">{item.notes}</p>}
              <p className="text-xs text-text-muted">
                {item.productCount === 1 ? '1 produto' : `${item.productCount} produtos`}
              </p>
            </>
          )}
        />
      )}
    </>
  );
}
