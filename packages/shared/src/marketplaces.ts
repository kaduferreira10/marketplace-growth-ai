import { z } from 'zod';

/** Marketplaces atendidos no MVP (decisão D-010). */
export const MARKETPLACES = ['SHOPEE', 'MERCADO_LIVRE'] as const;

export const marketplaceSchema = z.enum(MARKETPLACES);

export type Marketplace = z.infer<typeof marketplaceSchema>;

export const MARKETPLACE_LABELS: Record<Marketplace, string> = {
  SHOPEE: 'Shopee',
  MERCADO_LIVRE: 'Mercado Livre',
};

/** Formas com artigo, para frases em português ("na Shopee", "no Mercado Livre"). */
export const MARKETPLACE_ARTICLES: Record<Marketplace, { the: string; of: string; in: string }> = {
  SHOPEE: { the: 'a Shopee', of: 'da Shopee', in: 'na Shopee' },
  MERCADO_LIVRE: { the: 'o Mercado Livre', of: 'do Mercado Livre', in: 'no Mercado Livre' },
};
