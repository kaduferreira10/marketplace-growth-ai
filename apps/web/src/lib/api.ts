import type { ApiRoutes } from '@mgai/api/app-type';
import { hc } from 'hono/client';

/** Cliente tipado da API. Mesma origem: o cookie de sessão é enviado automaticamente. */
export const api = hc<ApiRoutes>('/api');
