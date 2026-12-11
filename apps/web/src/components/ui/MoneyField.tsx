import { centsToInput, parseBrlToCents } from '@mgai/shared';
import { useState } from 'react';
import { TextField } from './TextField';

interface MoneyFieldProps {
  label: string;
  hint?: string;
  cents: number | null | undefined;
  /** Recebe undefined enquanto o texto não for um valor válido (o texto vem junto). */
  onChange: (cents: number | undefined, text: string) => void;
  disabled?: boolean;
}

/** Campo em reais; o valor sai em centavos inteiros. */
export function MoneyField({ label, hint, cents, onChange, disabled }: MoneyFieldProps) {
  const [text, setText] = useState(cents == null ? '' : centsToInput(cents));
  const invalid = text.trim() !== '' && parseBrlToCents(text) === null;
  // Valor controlado de fora (ex.: perfil de taxa selecionado) quando desabilitado.
  const shown = disabled ? (cents == null ? '' : centsToInput(cents)) : text;

  return (
    <div className="space-y-1">
      <TextField
        label={label}
        hint={hint}
        inputMode="decimal"
        autoComplete="off"
        placeholder="0,00"
        value={shown}
        disabled={disabled}
        aria-invalid={invalid}
        onChange={(e) => {
          setText(e.target.value);
          onChange(parseBrlToCents(e.target.value) ?? undefined, e.target.value);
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
