/** Datas sem horário (AAAA-MM-DD), como a API as envia. */

/** "2026-12-20" → "20/12/2026" (sem passar por fuso horário). */
export function formatDate(value: string) {
  const [y, m, d] = value.split('-');
  return `${d}/${m}/${y}`;
}

/** Hoje no fuso do navegador, no formato AAAA-MM-DD. */
export function today() {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
