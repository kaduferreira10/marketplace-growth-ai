/** Datas sem horário (AAAA-MM-DD) guardadas como meia-noite UTC, para não mudar de dia por fuso. */
export function parseDateOnly(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

export function formatDateOnly(value: Date): string {
  return value.toISOString().slice(0, 10);
}

/** Converte só quando o campo veio na requisição (undefined = não alterar; null = apagar). */
export function dateField(value: string | null | undefined): Date | null | undefined {
  if (value === undefined) return undefined;
  return value === null ? null : parseDateOnly(value);
}
