import { HTTPException } from 'hono/http-exception';

/**
 * Identificador de usuário autenticado.
 * Só deve ser criado a partir da sessão (middleware de autenticação, Etapa 3) — nunca de body,
 * query ou params. O tipo "marcado" impede passar uma string qualquer aos repositories.
 */
export type UserId = string & { readonly __brand: 'UserId' };

/** Uso restrito: middleware de sessão e testes. */
export function asUserId(value: string): UserId {
  return value as UserId;
}

/** Recurso inexistente ou de outro usuário: sempre 404, sem revelar existência. */
export class NotFoundError extends HTTPException {
  constructor() {
    super(404, { message: 'Recurso não encontrado.' });
  }
}

/** Filtro obrigatório para consultas de um registro do usuário. */
export function ownedBy(userId: UserId, id: string) {
  return { id, userId };
}

/** Garante que a consulta encontrou o registro; caso contrário, 404. */
export function requireFound<T>(record: T | null | undefined): T {
  if (record == null) throw new NotFoundError();
  return record;
}

/**
 * Garante que `updateMany`/`deleteMany` filtrados por `ownedBy` afetaram algum registro.
 * Use sempre `updateMany`/`deleteMany` com `ownedBy(...)` em vez de `update`/`delete` por id.
 */
export function requireAffected(result: { count: number }): void {
  if (result.count === 0) throw new NotFoundError();
}
