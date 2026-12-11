import {
  DIFFICULTY_SUGGESTIONS,
  MARKETPLACE_LABELS,
  MARKETPLACES,
  SALES_EXPERIENCE_LABELS,
  SALES_EXPERIENCES,
  type DiagnosticAnswers,
  type DiagnosticDraft,
} from '@mgai/shared';
import type { ReactNode } from 'react';
import { ChoiceCard } from '../../components/ui/ChoiceCard';
import { MoneyField } from '../../components/ui/MoneyField';
import { TagInput } from '../../components/ui/TagInput';
import { TextField } from '../../components/ui/TextField';

export interface StepProps {
  answers: DiagnosticDraft;
  update: (patch: DiagnosticDraft) => void;
}

export interface Step {
  title: string;
  description?: string;
  fields: (keyof DiagnosticAnswers)[];
  render: (props: StepProps) => ReactNode;
}

function toggle<T>(list: T[] | undefined, item: T, on: boolean): T[] {
  const current = list ?? [];
  return on ? [...current, item] : current.filter((value) => value !== item);
}

function YesNo({
  name,
  legend,
  value,
  onChange,
}: {
  name: string;
  legend: string;
  value: boolean | undefined;
  onChange: (value: boolean) => void;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      <div className="grid grid-cols-2 gap-2">
        <ChoiceCard
          type="radio"
          name={name}
          checked={value === true}
          onChange={() => onChange(true)}
        >
          Sim
        </ChoiceCard>
        <ChoiceCard
          type="radio"
          name={name}
          checked={value === false}
          onChange={() => onChange(false)}
        >
          Não
        </ChoiceCard>
      </div>
    </fieldset>
  );
}

/** Perguntas do diagnóstico (RN-02.2) — somente as do Documento Mestre. */
export const STEPS: Step[] = [
  {
    title: 'Qual é a sua experiência com vendas pela internet?',
    fields: ['salesExperience'],
    render: ({ answers, update }) => (
      <div className="space-y-2" role="radiogroup">
        {SALES_EXPERIENCES.map((value) => (
          <ChoiceCard
            key={value}
            type="radio"
            name="salesExperience"
            checked={answers.salesExperience === value}
            onChange={() => update({ salesExperience: value })}
          >
            {SALES_EXPERIENCE_LABELS[value]}
          </ChoiceCard>
        ))}
      </div>
    ),
  },
  {
    title: 'Em quais marketplaces você quer vender?',
    description: 'Você terá uma jornada separada para cada um.',
    fields: ['marketplaces'],
    render: ({ answers, update }) => (
      <div className="space-y-2">
        {MARKETPLACES.map((value) => (
          <ChoiceCard
            key={value}
            type="checkbox"
            checked={answers.marketplaces?.includes(value) ?? false}
            onChange={(e) =>
              update({ marketplaces: toggle(answers.marketplaces, value, e.target.checked) })
            }
          >
            {MARKETPLACE_LABELS[value]}
          </ChoiceCard>
        ))}
      </div>
    ),
  },
  {
    title: 'Quanto você tem disponível para começar?',
    description: 'Pode ser um valor aproximado. Se ainda não tiver nada, informe 0.',
    fields: ['capitalAvailableCents'],
    render: ({ answers, update }) => (
      <MoneyField
        label="Valor disponível (R$)"
        cents={answers.capitalAvailableCents}
        onChange={(cents) => update({ capitalAvailableCents: cents })}
      />
    ),
  },
  {
    title: 'Quanto tempo por semana você pode dedicar ao negócio?',
    fields: ['hoursPerWeek'],
    render: ({ answers, update }) => (
      <TextField
        label="Horas por semana"
        type="number"
        inputMode="numeric"
        min={1}
        max={112}
        step={1}
        value={answers.hoursPerWeek ?? ''}
        onChange={(e) =>
          update({
            hoursPerWeek: e.target.value === '' ? undefined : Number(e.target.value),
          })
        }
      />
    ),
  },
  {
    title: 'Qual é o seu objetivo de faturamento por mês?',
    description: 'Quanto você gostaria de vender por mês. Pode ser aproximado.',
    fields: ['revenueGoalCents'],
    render: ({ answers, update }) => (
      <MoneyField
        label="Faturamento mensal desejado (R$)"
        cents={answers.revenueGoalCents}
        onChange={(cents) => update({ revenueGoalCents: cents })}
      />
    ),
  },
  {
    title: 'Quais nichos de produtos te interessam?',
    description: 'Um nicho é um tipo de produto ou de público. Informe até 5.',
    fields: ['nichesOfInterest'],
    render: ({ answers, update }) => (
      <TagInput
        label="Nicho"
        placeholder="Digite um nicho"
        max={5}
        values={answers.nichesOfInterest ?? []}
        onChange={(values) => update({ nichesOfInterest: values })}
      />
    ),
  },
  {
    title: 'Produtos e fornecedores',
    fields: ['hasProducts', 'hasSuppliers'],
    render: ({ answers, update }) => (
      <div className="space-y-5">
        <YesNo
          name="hasProducts"
          legend="Você já tem produtos para vender?"
          value={answers.hasProducts}
          onChange={(value) => update({ hasProducts: value })}
        />
        <YesNo
          name="hasSuppliers"
          legend="Você já tem fornecedores?"
          value={answers.hasSuppliers}
          onChange={(value) => update({ hasSuppliers: value })}
        />
      </div>
    ),
  },
  {
    title: 'Quais são as suas principais dificuldades?',
    description: 'Marque as que se aplicam e, se quiser, escreva outras. Até 8.',
    fields: ['mainDifficulties'],
    render: ({ answers, update }) => {
      const selected = answers.mainDifficulties ?? [];
      const suggestions: readonly string[] = DIFFICULTY_SUGGESTIONS;
      const custom = selected.filter((value) => !suggestions.includes(value));
      return (
        <div className="space-y-4">
          <div className="space-y-2">
            {DIFFICULTY_SUGGESTIONS.map((value) => (
              <ChoiceCard
                key={value}
                type="checkbox"
                checked={selected.includes(value)}
                disabled={!selected.includes(value) && selected.length >= 8}
                onChange={(e) =>
                  update({ mainDifficulties: toggle(selected, value, e.target.checked) })
                }
              >
                {value}
              </ChoiceCard>
            ))}
          </div>
          <TagInput
            label="Outra dificuldade"
            placeholder="Descreva aqui"
            max={Math.max(0, 8 - (selected.length - custom.length))}
            values={custom}
            onChange={(values) =>
              update({
                mainDifficulties: [...selected.filter((v) => suggestions.includes(v)), ...values],
              })
            }
          />
        </div>
      );
    },
  },
];
