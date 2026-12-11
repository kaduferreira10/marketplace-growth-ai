import { z } from 'zod';
import { marketplaceSchema } from './marketplaces';

/* ---------- Gerador de anúncios (RN-09) ---------- */

/** Trecho que o usuário precisa completar (RN-09.4): a IA não inventa especificações. */
export const LISTING_PLACEHOLDER = /\[preencher:[^\]]*\]/gi;
export const countPlaceholders = (texts: (string | null | undefined)[]) =>
  texts.reduce((n, t) => n + (t?.match(LISTING_PLACEHOLDER)?.length ?? 0), 0);

const item = (label: string, max: number) =>
  z
    .string()
    .trim()
    .min(1, `${label}: não deixe itens vazios.`)
    .max(max, `${label}: use no máximo ${max} caracteres por item.`);
const list = (label: string, max: number, maxItems: number) =>
  z.array(item(label, max)).max(maxItems, `${label}: no máximo ${maxItems} itens.`);

/** Pedido de geração: produto do usuário, marketplace e detalhes opcionais. */
export const listingGenerateSchema = z
  .object({
    productId: z.string().min(1, 'Escolha um produto.'),
    marketplace: marketplaceSchema,
    notes: z
      .string()
      .trim()
      .max(1000, 'Detalhes: use no máximo 1000 caracteres.')
      .optional()
      .transform((v) => v || undefined),
  })
  .strict();
export type ListingGenerate = z.infer<typeof listingGenerateSchema>;

/** Conteúdo editável do anúncio (o mesmo formato vale para a saída da IA). */
export const listingContentSchema = z
  .object({
    titleOptions: list('Títulos', 200, 5).min(1, 'Informe ao menos um título.'),
    description: z
      .string()
      .trim()
      .min(1, 'Informe a descrição.')
      .max(5000, 'Descrição: use no máximo 5000 caracteres.'),
    features: list('Características', 300, 15),
    benefits: list('Benefícios', 300, 15),
    sellingPoints: list('Argumentos de venda', 300, 15),
    keywords: list('Palavras-chave', 60, 30),
    differentiation: z
      .string()
      .trim()
      .max(1000, 'Diferenciação: use no máximo 1000 caracteres.')
      .nullable(),
  })
  .strict();
export type ListingContent = z.infer<typeof listingContentSchema>;

/** Edição: conteúdo + título escolhido (um dos títulos ou texto próprio). */
export const listingUpdateSchema = listingContentSchema.extend({
  title: item('Título', 200),
});
export type ListingUpdate = z.infer<typeof listingUpdateSchema>;
