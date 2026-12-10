import { createMiddleware } from 'hono/factory';
import type { Auth } from '../lib/auth';
import { asUserId, type UserId } from '../lib/user-scope';

export interface SessionUser {
  id: UserId;
  name: string;
  email: string;
  emailVerified: boolean;
}

export type AuthEnv = { Variables: { user: SessionUser } };

/** Exige sessão válida. Sem sessão: 401. Injeta o usuário (com `UserId`) no contexto. */
export function requireAuth(auth: Auth) {
  return createMiddleware<AuthEnv>(async (c, next) => {
    const session = await auth.api.getSession({ headers: c.req.raw.headers });
    if (!session) {
      return c.json(
        { error: { code: 'UNAUTHORIZED', message: 'Faça login para continuar.' } },
        401,
      );
    }
    const { id, name, email, emailVerified } = session.user;
    c.set('user', { id: asUserId(id), name, email, emailVerified });
    await next();
  });
}
