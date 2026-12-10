import { z } from 'zod';

/** Marketplaces atendidos no MVP (decisão D-010). */
export const MARKETPLACES = ['SHOPEE', 'MERCADO_LIVRE'] as const;

export const marketplaceSchema = z.enum(MARKETPLACES);

export type Marketplace = z.infer<typeof marketplaceSchema>;

export const MARKETPLACE_LABELS: Record<Marketplace, string> = {
  SHOPEE: 'Shopee',
  MERCADO_LIVRE: 'Mercado Livre',
};
