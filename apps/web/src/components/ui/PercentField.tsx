import { bpsToInput, parsePercentToBps } from '@mgai/shared';
import { useState } from 'react';
import { TextField } from './TextField';

interface PercentFieldProps {
  label: string;
  hint?: string;
  bps: number | null | undefined;
  /** Recebe undefined enquanto o texto não for um percentual válido (o texto vem junto). */
  onChange: (bps: number | undefined, text: string) => void;
  disabled?: boolean;
}

/** Campo de percentual ("12,5"); o valor sai em pontos-base (12,5% = 1.250). */
export function PercentField({ label, hint, bps, onChange, disabled }: PercentFieldProps) {
  const [text, setText] = useState(bps == null ? '' : bpsToInput(bps));
  const invalid = text.trim() !== '' && parsePercentToBps(text) === null;
  // Valor controlado de fora (ex.: perfil de taxa selecionado) quando desabilitado.
  const shown = disabled ? (bps == null ? '' : bpsToInput(bps)) : text;

  return (
    <div className="space-y-1">
      <TextField
        label={label}
        hint={hint}
        inputMode="decimal"
        autoComplete="off"
        placeholder="0"
        value={shown}
        disabled={disabled}
        aria-invalid={invalid}
        onChange={(e) => {
          setText(e.target.value);
          onChange(parsePercentToBps(e.target.value) ?? undefined, e.target.value);
        }}
      />
      {invalid && (
        <p className="text-xs text-danger" role="alert">
          Use um número de 0 a 99,99, como 12 ou 12,5.
        </p>
      )}
    </div>
  );
}
