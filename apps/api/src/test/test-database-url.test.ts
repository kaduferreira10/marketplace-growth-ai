import { describe, expect, it } from 'vitest';
import { getTestDatabaseUrl } from './test-database-url';

describe('getTestDatabaseUrl (proteção do banco)', () => {
  it('aceita um banco de testes dedicado', () => {
    expect(
      getTestDatabaseUrl({
        TEST_DATABASE_URL: 'postgresql://u:p@localhost/app_test',
        DATABASE_URL: 'postgresql://u:p@localhost/app_dev',
      }),
    ).toBe('postgresql://u:p@localhost/app_test');
  });

  it('recusa ausência, banco igual ao da aplicação ou nome sem "test"', () => {
    expect(() => getTestDatabaseUrl({})).toThrow(/não definida/);
    expect(() =>
      getTestDatabaseUrl({
        TEST_DATABASE_URL: 'postgresql://u:p@localhost/app_test',
        DATABASE_URL: 'postgresql://u:p@localhost/app_test',
      }),
    ).toThrow(/não pode ser igual/);
    expect(() =>
      getTestDatabaseUrl({ TEST_DATABASE_URL: 'postgresql://u:p@localhost/producao' }),
    ).toThrow(/deve conter "test"/);
  });
});
