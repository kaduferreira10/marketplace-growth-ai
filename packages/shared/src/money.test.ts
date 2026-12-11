import { describe, expect, it } from 'vitest';
import { centsToInput, formatCents, parseBrlToCents } from './index';

describe('valores em reais', () => {
  it('converte o que o usuário digita para centavos', () => {
    expect(parseBrlToCents('1500')).toBe(150_000);
    expect(parseBrlToCents('1.500')).toBe(150_000);
    expect(parseBrlToCents('1.500,50')).toBe(150_050);
    expect(parseBrlToCents('1500,5')).toBe(150_050);
    expect(parseBrlToCents('R$ 2.000,00')).toBe(200_000);
    expect(parseBrlToCents('0')).toBe(0);
    expect(parseBrlToCents('0,99')).toBe(99);
  });

  it('recusa formatos ambíguos ou inválidos', () => {
    for (const value of ['', 'abc', '-10', '1,234,56', '12.34', '1.5', '10,999', '1.50,00']) {
      expect(parseBrlToCents(value)).toBeNull();
    }
  });

  it('formata centavos em reais', () => {
    expect(formatCents(150_050).replace(/\s/g, ' ')).toBe('R$ 1.500,50');
    expect(centsToInput(150_000)).toBe('1.500');
    expect(centsToInput(150_050)).toBe('1.500,50');
    expect(parseBrlToCents(centsToInput(123_456_78))).toBe(123_456_78);
  });
});
