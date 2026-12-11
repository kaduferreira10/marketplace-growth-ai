import { describe, expect, it } from 'vitest';
import {
  businessUpdateSchema,
  planItemInputSchema,
  planItemUpdateSchema,
  productInputSchema,
  supplierInputSchema,
  taskInputSchema,
  taskStatusUpdateSchema,
} from './index';

describe('cadastros de Meu negócio', () => {
  it('texto opcional vazio vira null; obrigatório vazio é recusado', () => {
    expect(supplierInputSchema.parse({ name: ' Fornecedor ', notes: '  ' })).toEqual({
      name: 'Fornecedor',
      notes: null,
    });
    expect(supplierInputSchema.safeParse({ name: '  ' }).success).toBe(false);
    expect(businessUpdateSchema.safeParse({ name: '' }).success).toBe(false);
    expect(businessUpdateSchema.parse({ description: '' })).toEqual({ description: null });
  });

  it('recusa campos desconhecidos (ex.: userId)', () => {
    expect(productInputSchema.safeParse({ name: 'Caneca', userId: 'x' }).success).toBe(false);
    expect(businessUpdateSchema.safeParse({ memory: {} }).success).toBe(false);
  });

  it('valores em centavos inteiros e não negativos; datas AAAA-MM-DD', () => {
    expect(productInputSchema.safeParse({ name: 'Caneca', costCents: 1250 }).success).toBe(true);
    expect(productInputSchema.safeParse({ name: 'Caneca', costCents: -1 }).success).toBe(false);
    expect(productInputSchema.safeParse({ name: 'Caneca', costCents: 1.5 }).success).toBe(false);
    expect(
      planItemInputSchema.safeParse({ kind: 'GOAL', title: 'Meta', targetDate: '2027-03-01' })
        .success,
    ).toBe(true);
    expect(
      planItemInputSchema.safeParse({ kind: 'GOAL', title: 'Meta', targetDate: '01/03/2027' })
        .success,
    ).toBe(false);
    expect(taskInputSchema.safeParse({ title: 'Ligar', dueDate: '2027-02-30' }).success).toBe(
      false,
    );
  });

  it('na edição o tipo do item de planejamento não muda', () => {
    expect(planItemUpdateSchema.safeParse({ kind: 'DECISION' }).success).toBe(false);
    expect(planItemUpdateSchema.safeParse({ status: 'DONE' }).success).toBe(true);
  });

  it('alteração de tarefa precisa de pelo menos um campo', () => {
    expect(taskStatusUpdateSchema.safeParse({}).success).toBe(false);
    expect(taskStatusUpdateSchema.safeParse({ title: 'Novo' }).success).toBe(true);
  });
});
