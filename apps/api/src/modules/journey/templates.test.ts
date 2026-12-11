import { describe, expect, it } from 'vitest';
import { Marketplace } from '../../generated/prisma/enums';
import {
  ALL_TEMPLATES,
  CURRENT_JOURNEY_TEMPLATES,
  getTemplate,
  journeyTemplateSchema,
  templateTasks,
} from './templates';

describe('templates da jornada', () => {
  it('são válidos, com tarefas obrigatórias em todas as fases e chaves únicas', () => {
    for (const template of ALL_TEMPLATES) {
      journeyTemplateSchema.parse(template);
      const tasks = templateTasks(template);
      expect(new Set(tasks.map((t) => t.templateTaskKey)).size).toBe(tasks.length);
      for (const phase of Object.values(template.phases)) {
        expect(phase.tasks.some((t) => t.required)).toBe(true);
      }
    }
  });

  it('todo marketplace tem template vigente', () => {
    for (const marketplace of Object.values(Marketplace)) {
      const { key, version } = CURRENT_JOURNEY_TEMPLATES[marketplace];
      expect(getTemplate(key, version).key).toBe(key);
    }
  });

  it('usam o artigo certo de cada marketplace (a Shopee, o Mercado Livre)', () => {
    const text = JSON.stringify(ALL_TEMPLATES);
    expect(text).not.toMatch(/\b(o|do|no|ao) Shopee/);
    expect(text).not.toMatch(/\b(a|da|na) Mercado Livre/);
  });

  it('não citam números, percentuais ou valores (RN-03.8)', () => {
    // Permitidos: quantidades de orientação do próprio produto (ex.: "pelo menos 5 ideias").
    const allowed = /\b(1 a 3|pelo menos [25]|3 meses|30 dias|primeiros 30 dias)\b/g;
    for (const template of ALL_TEMPLATES) {
      const text = JSON.stringify(template.phases).replace(allowed, '');
      expect(text).not.toMatch(/R\$|%|\d/);
    }
  });
});
