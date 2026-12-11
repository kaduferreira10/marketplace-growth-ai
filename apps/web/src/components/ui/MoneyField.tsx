import { centsToInput, parseBrlToCents } from '@mgai/shared';
import { useState } from 'react';
import { TextField } from './TextField';

interface MoneyFieldProps {
  label: string;
  hint?: string;
  cents: number | undefined;
  /** Recebe undefined enquanto o texto não for um valor válido. */
  onChange: (cents: number | undefined) => void;
}

/** Campo em reais; o valor sai em centavos inteiros. */
export function MoneyField({ label, hint, cents, onChange }: MoneyFieldProps) {
  const [text, setText] = useState(cents === undefined ? '' : centsToInput(cents));
  const invalid = text.trim() !== '' && parseBrlToCents(text) === null;

  return (
    <div className="space-y-1">
      <TextField
        label={label}
        hint={hint}
        inputMode="decimal"
        autoComplete="off"
        placeholder="0,00"
        value={text}
        aria-invalid={invalid}
        onChange={(e) => {
          setText(e.target.value);
          onChange(parseBrlToCents(e.target.value) ?? undefined);
        }}
      />
      {invalid && (
        <p className="text-xs text-danger" role="alert">
          Use apenas números, como 1.500 ou 1.500,50.
        </p>
      )}
    </div>
  );
}
