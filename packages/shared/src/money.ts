/** Valores monetários em centavos inteiros (convenção do projeto). */

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/** 150000 → "R$ 1.500,00" */
export function formatCents(cents: number): string {
  return brl.format(cents / 100);
}

/**
 * Converte um valor digitado em reais para centavos.
 * Aceita "1500", "1.500", "1.500,50", "1500,5", "R$ 1.500,00". Retorna null se inválido.
 * Ponto é separador de milhar; vírgula é decimal (padrão brasileiro).
 */
export function parseBrlToCents(input: string): number | null {
  const text = input.replace(/R\$/i, '').replace(/\s/g, '');
  if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$/.test(text)) return null;
  const [whole = '0', fraction = ''] = text.replace(/\./g, '').split(',');
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return Number.isSafeInteger(cents) ? cents : null;
}

/** 150050 → "1.500,50" (para preencher um campo de edição). */
export function centsToInput(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', {
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

/** Percentuais em pontos-base: 100% = 10.000; 12,5% = 1.250 (D-015). */
export const BPS_PER_UNIT = 10_000;

/** Converte "12,5" ou "12,5%" em pontos-base (até duas casas decimais). Retorna null se inválido. */
export function parsePercentToBps(input: string): number | null {
  const text = input.replace(/%/g, '').replace(/\s/g, '');
  if (!/^\d{1,3}(,\d{1,2})?$/.test(text)) return null;
  const [whole = '0', fraction = ''] = text.split(',');
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
}

/** 1250 → "12,5" (para preencher um campo de edição). */
export function bpsToInput(bps: number): string {
  return (bps / 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
}

/** 1250 → "12,5%"; -300 → "-3%". */
export function formatBps(bps: number): string {
  return `${bpsToInput(bps)}%`;
}
