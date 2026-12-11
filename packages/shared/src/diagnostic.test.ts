import { describe, expect, it } from 'vitest';
import { diagnosticAnswersSchema, diagnosticDraftSchema, type DiagnosticAnswers } from './index';

const valid: DiagnosticAnswers = {
  salesExperience: 'NEVER_SOLD',
  marketplaces: ['SHOPEE'],
  capitalAvailableCents: 50_000,
  hoursPerWeek: 10,
  revenueGoalCents: 200_000,
  nichesOfInterest: ['Papelaria'],
  hasProducts: false,
  hasSuppliers: false,
  mainDifficulties: ['Definir o preço'],
};

describe('diagnóstico', () => {
  it('aceita respostas completas', () => {
    expect(diagnosticAnswersSchema.safeParse(valid).success).toBe(true);
  });

  it('exige pelo menos um marketplace, sem repetição', () => {
    expect(diagnosticAnswersSchema.safeParse({ ...valid, marketplaces: [] }).success).toBe(false);
    expect(
      diagnosticAnswersSchema.safeParse({ ...valid, marketplaces: ['SHOPEE', 'SHOPEE'] }).success,
    ).toBe(false);
  });

  it('recusa valores negativos, fracionados ou fora dos limites', () => {
    expect(diagnosticAnswersSchema.safeParse({ ...valid, capitalAvailableCents: -1 }).success).toBe(
      false,
    );
    expect(diagnosticAnswersSchema.safeParse({ ...valid, revenueGoalCents: 10.5 }).success).toBe(
      false,
    );
    expect(diagnosticAnswersSchema.safeParse({ ...valid, hoursPerWeek: 0 }).success).toBe(false);
    expect(diagnosticAnswersSchema.safeParse({ ...valid, hoursPerWeek: 113 }).success).toBe(false);
  });

  it('limita nichos e dificuldades e recusa itens repetidos', () => {
    const six = ['a1', 'b2', 'c3', 'd4', 'e5', 'f6'];
    expect(diagnosticAnswersSchema.safeParse({ ...valid, nichesOfInterest: six }).success).toBe(
      false,
    );
    expect(
      diagnosticAnswersSchema.safeParse({ ...valid, nichesOfInterest: ['Moda', 'moda'] }).success,
    ).toBe(false);
    expect(diagnosticAnswersSchema.safeParse({ ...valid, mainDifficulties: [] }).success).toBe(
      false,
    );
  });

  it('mensagens em português para respostas em branco', () => {
    const result = diagnosticAnswersSchema.safeParse({});
    expect(result.success).toBe(false);
    const messages = result.error!.issues.map((i) => i.message);
    expect(messages).toContain('Escolha uma opção.');
    expect(messages).toContain('Informe um valor em reais.');
    expect(messages).toContain('Responda se já tem produtos.');
    expect(messages.every((m) => !/expected|invalid input/i.test(m))).toBe(true);
  });

  it('rascunho aceita respostas parciais e recusa campos desconhecidos', () => {
    expect(diagnosticDraftSchema.safeParse({ hoursPerWeek: 5 }).success).toBe(true);
    expect(diagnosticDraftSchema.safeParse({}).success).toBe(true);
    expect(diagnosticDraftSchema.safeParse({ userId: 'x' }).success).toBe(false);
  });
});
