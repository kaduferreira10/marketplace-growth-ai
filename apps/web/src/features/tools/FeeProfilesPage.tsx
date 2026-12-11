import {
  feeProfileInputSchema,
  formatBps,
  formatCents,
  MARKETPLACE_LABELS,
  MARKETPLACES,
  type Marketplace,
} from '@mgai/shared';
import { useState } from 'react';
import { PageHeader } from '../../components/layout/PageHeader';
import { Alert } from '../../components/ui/Alert';
import { EditableList, firstIssue, FormCard } from '../../components/ui/EditableList';
import { MoneyField } from '../../components/ui/MoneyField';
import { PercentField } from '../../components/ui/PercentField';
import { ErrorBlock, LoadingBlock } from '../../components/ui/QueryState';
import { SelectField } from '../../components/ui/SelectField';
import { TextArea } from '../../components/ui/TextArea';
import { TextField } from '../../components/ui/TextField';
import { today } from '../../lib/dates';
import { FeeSourceNote } from './fee-source';
import { BACK_TO_TOOLS } from './sections';
import {
  useDeleteFeeProfile,
  useFeeProfiles,
  useSaveFeeProfile,
  type FeeProfile,
} from './use-tools';

const MARKETPLACE_OPTIONS = MARKETPLACES.map((value) => ({
  value,
  label: MARKETPLACE_LABELS[value],
}));

function FeeProfileForm({ profile, close }: { profile: FeeProfile | null; close: () => void }) {
  const save = useSaveFeeProfile();
  const [form, setForm] = useState({
    marketplace: (profile?.marketplace ?? 'SHOPEE') as Marketplace,
    name: profile?.name ?? '',
    sourceDescription: profile?.sourceDescription ?? '',
    sourceUrl: profile?.sourceUrl ?? '',
    verifiedAt: profile?.verifiedAt ?? today(),
    notes: profile?.notes ?? '',
  });
  const [percent, setPercent] = useState({ bps: profile?.percentFeeBps, text: '' });
  const [fixed, setFixed] = useState({ cents: profile?.fixedFeeCents, text: '' });
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  async function submit() {
    if (percent.bps === undefined) {
      return percent.text.trim()
        ? 'Taxa percentual inválida.'
        : 'Informe a taxa percentual (pode ser 0).';
    }
    if (fixed.cents === undefined && fixed.text.trim() !== '') return 'Taxa fixa inválida.';
    const parsed = feeProfileInputSchema.safeParse({
      ...form,
      percentFeeBps: percent.bps,
      fixedFeeCents: fixed.cents ?? 0,
    });
    if (!parsed.success) return firstIssue(parsed);
    await save.mutateAsync({ ...parsed.data, id: profile?.id });
    close();
    return null;
  }

  return (
    <FormCard title={profile ? 'Editar taxa' : 'Nova taxa'} onSubmit={submit} onCancel={close}>
      <SelectField
        label="Marketplace"
        options={MARKETPLACE_OPTIONS}
        value={form.marketplace}
        onChange={(e) => set({ marketplace: e.target.value as Marketplace })}
      />
      <TextField
        label="Nome"
        hint="Para você reconhecer depois. Ex.: categoria ou tipo de anúncio."
        value={form.name}
        onChange={(e) => set({ name: e.target.value })}
      />
      <PercentField
        label="Taxa percentual sobre a venda (%)"
        bps={percent.bps}
        onChange={(bps, text) => setPercent({ bps, text })}
      />
      <MoneyField
        label="Taxa fixa por venda (R$, opcional)"
        cents={fixed.cents}
        onChange={(cents, text) => setFixed({ cents, text })}
      />
      <TextField
        label="Onde você conferiu"
        hint="Ex.: página de tarifas do marketplace, central do vendedor."
        value={form.sourceDescription}
        onChange={(e) => set({ sourceDescription: e.target.value })}
      />
      <TextField
        label="Link da fonte (opcional)"
        type="url"
        inputMode="url"
        placeholder="https://"
        value={form.sourceUrl}
        onChange={(e) => set({ sourceUrl: e.target.value })}
      />
      <TextField
        label="Data em que você conferiu"
        type="date"
        max={today()}
        value={form.verifiedAt}
        onChange={(e) => set({ verifiedAt: e.target.value })}
      />
      <TextArea
        label="Observações (opcional)"
        value={form.notes}
        onChange={(e) => set({ notes: e.target.value })}
      />
    </FormCard>
  );
}

/** Perfis de taxa informados pelo usuário (RN-08). A plataforma não fornece valores. */
export function FeeProfilesPage() {
  const profiles = useFeeProfiles();
  const remove = useDeleteFeeProfile();

  return (
    <>
      <PageHeader
        title="Taxas dos marketplaces"
        description="As taxas que você usa na calculadora de preço."
        back={BACK_TO_TOOLS}
      />
      <div className="mb-4">
        <Alert>
          As taxas mudam com o tempo e variam por categoria e tipo de anúncio. Confira os valores
          nas páginas oficiais de cada marketplace e anote aqui a fonte e a data. O app não fornece
          taxas.
        </Alert>
      </div>
      {profiles.isPending ? (
        <LoadingBlock />
      ) : profiles.isError ? (
        <ErrorBlock onRetry={() => profiles.refetch()} />
      ) : (
        <EditableList
          items={profiles.data}
          addLabel="Adicionar taxa"
          empty="Nenhuma taxa cadastrada. Sem taxa, você pode digitá-la direto na calculadora."
          renderForm={(item, close) => <FeeProfileForm profile={item} close={close} />}
          onDelete={(item) => remove.mutateAsync(item.id)}
          deleteMessage={(item) =>
            `Excluir "${item.name}"? Preços já salvos em produtos mantêm o registro desta taxa.`
          }
          renderItem={(item) => (
            <>
              <p className="font-semibold break-words">
                {MARKETPLACE_LABELS[item.marketplace]} · {item.name}
              </p>
              <p>
                {formatBps(item.percentFeeBps)} sobre a venda
                {item.fixedFeeCents > 0 && ` + ${formatCents(item.fixedFeeCents)} por venda`}
              </p>
              <FeeSourceNote {...item} />
              {item.notes && <p className="text-text-muted break-words">{item.notes}</p>}
            </>
          )}
        />
      )}
    </>
  );
}
