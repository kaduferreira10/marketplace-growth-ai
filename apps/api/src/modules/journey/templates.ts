import type { Marketplace } from '../../generated/prisma/enums';

/**
 * Template vigente da jornada de cada marketplace (RN-03.7). A jornada guarda a versão com que
 * foi criada. O conteúdo (fases e tarefas) chega na Etapa 5, com revisão do responsável (RN-03.8).
 */
export const CURRENT_JOURNEY_TEMPLATES: Record<Marketplace, { key: string; version: number }> = {
  SHOPEE: { key: 'shopee', version: 1 },
  MERCADO_LIVRE: { key: 'mercado-livre', version: 1 },
};
