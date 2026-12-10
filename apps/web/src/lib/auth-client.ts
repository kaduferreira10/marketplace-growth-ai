import { createAuthClient } from 'better-auth/react';

/**
 * Cliente do Better Auth (D-004). Mesma origem: a sessão fica só no cookie httpOnly,
 * nada é guardado em localStorage.
 */
export const authClient = createAuthClient({ basePath: '/api/auth' });
