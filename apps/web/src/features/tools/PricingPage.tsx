import {
  calculatePricing,
  evaluatePrice,
  formatBps,
  formatCents,
  MARKETPLACE_LABELS,
  pricingInputSchema,
  type PriceEvaluation,
  type PricingInput,
} from '@mgai/shared';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { PageHeader } from '../../components/layout/PageHeader';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { MoneyField } from '../../components/ui/MoneyField';
import { PercentField } from '../../components/ui/PercentField';
import { ErrorBlock, LoadingBlock } from '../../components/ui/QueryState';
import { SelectField } from '../../components/ui/SelectField';
import { useProducts } from '../business/use-business';
import { FeeSourceNote } from './fee-source';
import { BACK_TO_TOOLS } from './sections';
import { useFeeProfiles, useProduct, useSavePricing, type FeeProfile } from './use-tools';

/** Campo numérico da calculadora: valor (centavos ou pontos-base) e o texto digitado. */
interface NumberValue {
  value: number | undefined;
  text: string;
}
type FieldKey = keyof PricingInput;
type Fields = Record<FieldKey, NumberValue>;

const MONEY_FIELDS: { key: FieldKey; label: string; hint?: string }[] = [
  {
    key: 'costCents',
    label: 'Custo do produto (R$)',
    hint: 'Quanto você paga por unidade.',
  },
  { key: 'shippingCents', label: 'Frete pago por você (R$, opcional)' },
  { key: 'packagingCents', label: 'Embalagem (R$, opcional)' },
  { key: 'otherCostsCents', label: 'Outros custos por unidade (R$, opcional)' },
];

function initialFields(input: Partial<PricingInput>): Fields {
  const keys: FieldKey[] = [
    'costCents',
    'shippingCents',
    'packagingCents',
    'otherCostsCents',
    'taxBps',
    'feePercentBps',
    'feeFixedCents',
    'marginBps',
  ];
  return Object.fromEntries(keys.map((k) => [k, { value: input[k], text: '' }])) as Fields;
}

/** Campo com texto digitado que não virou número válido. */
const isInvalid = (f: NumberValue) => f.value === undefined && f.text.trim() !== '';

export function PricingPage() {
  const [params] = useSearchParams();
  const productId = params.get('produto');
  const product = useProduct(productId);
  const profiles = useFeeProfiles();

  if (profiles.isPending || (productId && product.isPending)) return <LoadingBlock />;
  if (profiles.isError || product.isError) {
    return (
      <ErrorBlock
        onRetry={() => {
          void profiles.refetch();
          void product.refetch();
        }}
      />
    );
  }
  // Produto com cálculo salvo: retoma de onde parou; senão, usa o custo cadastrado.
  const saved = product.data?.pricing;
  const savedSource = saved?.feeSource;
  const savedProfileId =
    savedSource?.type === 'PROFILE' && profiles.data.some((p) => p.id === savedSource.profileId)
      ? savedSource.profileId
      : '';
  return (
    <Calculator
      key={productId ?? 'novo'}
      initial={saved?.input ?? { costCents: product.data?.costCents ?? undefined }}
      initialProfileId={savedProfileId}
      initialProductId={product.data?.id ?? ''}
      profiles={profiles.data}
    />
  );
}

function Calculator({
  initial,
  initialProfileId,
  initialProductId,
  profiles,
}: {
  initial: Partial<PricingInput>;
  initialProfileId: string;
  initialProductId: string;
  profiles: FeeProfile[];
}) {
  const [fields, setFields] = useState<Fields>(() => initialFields(initial));
  const [profileId, setProfileId] = useState(initialProfileId);
  const [tested, setTested] = useState<NumberValue>({ value: undefined, text: '' });
  const set = (key: FieldKey) => (value: number | undefined, text: string) =>
    setFields((f) => ({ ...f, [key]: { value, text } }));

  const profile = profiles.find((p) => p.id === profileId) ?? null;
  const feePercent = profile ? profile.percentFeeBps : fields.feePercentBps.value;
  const feeFixed = profile ? profile.fixedFeeCents : fields.feeFixedCents.value;

  const anyInvalid = Object.values(fields).some(isInvalid);
  const parsed = pricingInputSchema.safeParse({
    costCents: fields.costCents.value,
    shippingCents: fields.shippingCents.value ?? 0,
    packagingCents: fields.packagingCents.value ?? 0,
    otherCostsCents: fields.otherCostsCents.value ?? 0,
    taxBps: fields.taxBps.value ?? 0,
    feePercentBps: feePercent ?? 0,
    feeFixedCents: feeFixed ?? 0,
    marginBps: fields.marginBps.value,
  });
  const missing = fields.costCents.value === undefined || fields.marginBps.value === undefined;
  const input = parsed.success && !anyInvalid ? parsed.data : null;
  const result = input ? calculatePricing(input) : null;
  const testedEval =
    input && tested.value !== undefined && tested.value > 0
      ? evaluatePrice(input, tested.value)
      : null;

  return (
    <>
      <PageHeader
        title="Calculadora de preço"
        description="Descubra por quanto vender para cobrir custos, taxas e ter a margem que você quer."
        back={BACK_TO_TOOLS}
      />
      <div className="space-y-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6 lg:space-y-0">
        <div className="space-y-4">
          <Card className="space-y-4">
            <h2 className="font-semibold">Custos por unidade</h2>
            {MONEY_FIELDS.map(({ key, label, hint }) => (
              <MoneyField
                key={key}
                label={label}
                hint={hint}
                cents={fields[key].value}
                onChange={set(key)}
              />
            ))}
          </Card>

          <Card className="space-y-4">
            <h2 className="font-semibold">Taxa do marketplace e impostos</h2>
            <SelectField
              label="Taxa do marketplace"
              options={[
                { value: '', label: 'Digitar a taxa' },
                ...profiles.map((p) => ({
                  value: p.id,
                  label: `${MARKETPLACE_LABELS[p.marketplace]} · ${p.name}`,
                })),
              ]}
              value={profileId}
              onChange={(e) => setProfileId(e.target.value)}
            />
            {profile && <FeeSourceNote {...profile} />}
            <PercentField
              label="Taxa percentual sobre a venda (%)"
              bps={feePercent}
              disabled={profile !== null}
              onChange={set('feePercentBps')}
            />
            <MoneyField
              label="Taxa fixa por venda (R$)"
              cents={feeFixed}
              disabled={profile !== null}
              onChange={set('feeFixedCents')}
            />
            <p className="text-xs text-text-muted">
              {profile
                ? 'Para mudar a taxa, edite o perfil em '
                : 'Confira a taxa no marketplace e, se quiser, salve em '}
              <Link to="/ferramentas/taxas" className="font-medium text-brand-600 underline">
                Taxas dos marketplaces
              </Link>
              .
            </p>
            <PercentField
              label="Impostos sobre a venda (%, opcional)"
              hint="Depende do seu enquadramento. Na dúvida, confirme com um contador."
              bps={fields.taxBps.value}
              onChange={set('taxBps')}
            />
          </Card>

          <Card className="space-y-4">
            <h2 className="font-semibold">Margem</h2>
            <PercentField
              label="Margem desejada sobre o preço de venda (%)"
              bps={fields.marginBps.value}
              onChange={set('marginBps')}
            />
            <details className="text-sm text-text-muted">
              <summary className="min-h-8 cursor-pointer font-medium text-brand-600">
                Margem não é markup
              </summary>
              <p className="mt-2">
                Margem é quanto do preço de venda sobra como lucro. Com 20% de margem, a cada R$
                100,00 vendidos sobram R$ 20,00. Markup é quanto se soma ao custo: somar 20% ao
                custo deixa uma margem menor que 20%, porque as taxas e impostos incidem sobre o
                preço.
              </p>
            </details>
          </Card>
        </div>

        <div className="space-y-4 lg:sticky lg:top-6">
          <Card className="space-y-3 border-brand-500" aria-live="polite">
            <h2 className="font-semibold">Resultado</h2>
            {anyInvalid ? (
              <p className="text-sm text-text-muted">Corrija os campos destacados.</p>
            ) : missing ? (
              <p className="text-sm text-text-muted">
                Preencha o custo do produto e a margem desejada para ver o preço.
              </p>
            ) : !parsed.success ? (
              <Alert tone="error">{parsed.error.issues[0]?.message ?? 'Revise os valores.'}</Alert>
            ) : !result?.suggested ? (
              <Alert tone="error">
                Impostos, taxa e margem somam 100% ou mais: não existe preço que cubra tudo. Reduza
                a margem ou revise as taxas.
              </Alert>
            ) : (
              <>
                <div>
                  <p className="text-sm text-text-muted">Preço sugerido</p>
                  <p className="text-3xl font-bold tracking-tight">
                    {formatCents(result.suggested.priceCents)}
                  </p>
                </div>
                <EvaluationList evaluation={result.suggested} />
              </>
            )}
            <p className="text-xs text-text-muted">
              Resultado estimado. Confirme as taxas e os impostos antes de definir o preço.
            </p>
          </Card>

          {result?.suggested && input && (
            <>
              <Simulations simulations={result.simulations} tested={testedEval} />
              <Card className="space-y-3">
                <h2 className="font-semibold">Testar um preço</h2>
                <MoneyField
                  label="Preço de venda (R$)"
                  cents={tested.value}
                  onChange={(value, text) => setTested({ value, text })}
                />
                {testedEval && <EvaluationList evaluation={testedEval} />}
              </Card>
              <SaveToProduct
                input={input}
                profileId={profile?.id ?? null}
                initialProductId={initialProductId}
                suggestedCents={result.suggested.priceCents}
                testedCents={testedEval?.priceCents ?? null}
              />
            </>
          )}
        </div>
      </div>
    </>
  );
}

function EvaluationList({ evaluation }: { evaluation: PriceEvaluation }) {
  const loss = evaluation.profitCents < 0;
  return (
    <dl className="grid grid-cols-3 gap-2 text-sm">
      <div>
        <dt className="text-text-muted">Custo total</dt>
        <dd className="font-semibold">{formatCents(evaluation.totalCostCents)}</dd>
      </div>
      <div>
        <dt className="text-text-muted">{loss ? 'Prejuízo' : 'Lucro'}</dt>
        <dd className={`font-semibold ${loss ? 'text-danger' : ''}`}>
          {formatCents(evaluation.profitCents)}
        </dd>
      </div>
      <div>
        <dt className="text-text-muted">Margem</dt>
        <dd className={`font-semibold ${loss ? 'text-danger' : ''}`}>
          {formatBps(evaluation.marginBps)}
        </dd>
      </div>
    </dl>
  );
}

function stepLabel(stepBps: number) {
  if (stepBps === 0) return 'Sugerido';
  return `${stepBps > 0 ? '+' : '−'}${formatBps(Math.abs(stepBps))}`;
}

function Simulations({
  simulations,
  tested,
}: {
  simulations: (PriceEvaluation & { stepBps: number })[];
  tested: PriceEvaluation | null;
}) {
  const rows = [
    ...simulations.map((s) => ({ ...s, label: stepLabel(s.stepBps), highlight: s.stepBps === 0 })),
    ...(tested ? [{ ...tested, label: 'Seu preço', highlight: false }] : []),
  ];
  return (
    <Card className="space-y-3 p-0! pt-5!">
      <h2 className="px-5 font-semibold">Simulações</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-text-muted">
            <tr>
              <th className="px-3 py-2 font-medium sm:px-5">Preço</th>
              <th className="px-2 py-2 font-medium">Custo total</th>
              <th className="px-2 py-2 font-medium">Lucro</th>
              <th className="px-3 py-2 text-right font-medium sm:px-5">Margem</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((r) => (
              <tr key={r.label} className={r.highlight ? 'bg-brand-50' : ''}>
                <td className="px-3 py-2 sm:px-5">
                  <span className="block font-semibold whitespace-nowrap">
                    {formatCents(r.priceCents)}
                  </span>
                  <span className="block text-xs text-text-muted">{r.label}</span>
                </td>
                <td className="px-2 py-2 whitespace-nowrap">{formatCents(r.totalCostCents)}</td>
                <td
                  className={`px-2 py-2 whitespace-nowrap ${r.profitCents < 0 ? 'text-danger' : ''}`}
                >
                  {formatCents(r.profitCents)}
                </td>
                <td
                  className={`px-3 py-2 text-right whitespace-nowrap sm:px-5 ${r.marginBps < 0 ? 'text-danger' : ''}`}
                >
                  {formatBps(r.marginBps)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function SaveToProduct({
  input,
  profileId,
  initialProductId,
  suggestedCents,
  testedCents,
}: {
  input: PricingInput;
  profileId: string | null;
  initialProductId: string;
  suggestedCents: number;
  testedCents: number | null;
}) {
  const products = useProducts();
  const save = useSavePricing();
  const [productId, setProductId] = useState(initialProductId);
  const [useTested, setUseTested] = useState(false);
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const chosen = useTested && testedCents !== null ? testedCents : suggestedCents;

  async function handleSave() {
    setMessage(null);
    if (!productId) return setMessage({ tone: 'error', text: 'Escolha um produto.' });
    try {
      await save.mutateAsync({
        productId,
        input,
        feeProfileId: profileId,
        chosenPriceCents: chosen,
      });
      const name = products.data?.find((p) => p.id === productId)?.name ?? 'produto';
      setMessage({ tone: 'success', text: `Preço de ${formatCents(chosen)} salvo em ${name}.` });
    } catch (err) {
      setMessage({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Não foi possível salvar.',
      });
    }
  }

  if (products.isSuccess && products.data.length === 0) {
    return (
      <Card className="text-sm text-text-muted">
        Para guardar este cálculo, cadastre o produto em{' '}
        <Link to="/meu-negocio/produtos" className="font-medium text-brand-600 underline">
          Produtos
        </Link>
        .
      </Card>
    );
  }

  return (
    <Card className="space-y-3">
      <h2 className="font-semibold">Salvar no produto</h2>
      <SelectField
        label="Produto"
        options={[
          { value: '', label: products.isPending ? 'Carregando…' : 'Escolha um produto' },
          ...(products.data ?? []).map((p) => ({ value: p.id, label: p.name })),
        ]}
        value={productId}
        onChange={(e) => setProductId(e.target.value)}
      />
      {testedCents !== null && (
        <SelectField
          label="Preço a salvar"
          options={[
            { value: 'suggested', label: `Sugerido (${formatCents(suggestedCents)})` },
            { value: 'tested', label: `Testado (${formatCents(testedCents)})` },
          ]}
          value={useTested ? 'tested' : 'suggested'}
          onChange={(e) => setUseTested(e.target.value === 'tested')}
        />
      )}
      {message && <Alert tone={message.tone}>{message.text}</Alert>}
      <Button className="w-full" onClick={handleSave} disabled={save.isPending}>
        {save.isPending ? 'Salvando…' : `Salvar ${formatCents(chosen)}`}
      </Button>
      <p className="text-xs text-text-muted">
        Ficam registrados os custos, a margem e a origem da taxa usada.
      </p>
    </Card>
  );
}
