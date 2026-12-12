import { randomUUID } from 'node:crypto';
import type { Hono } from 'hono';
import { TEST_ORIGIN } from './app';

let ipCounter = 0;

/** IP fictício exclusivo: cada cliente de teste tem o próprio limite de tentativas. */
function nextTestIp() {
  ipCounter += 1;
  return `10.0.${Math.floor(ipCounter / 250)}.${(ipCounter % 250) + 1}`;
}

/** Cliente HTTP de teste com cookies (como um navegador) e origem do app. */
export function createClient(
  app: Pick<Hono, 'request'>,
  { ip = nextTestIp(), origin = TEST_ORIGIN } = {},
) {
  const cookies = new Map<string, string>();

  async function request(path: string, init: { method?: string; body?: unknown } = {}) {
    const headers: Record<string, string> = { origin, 'x-forwarded-for': ip };
    if (cookies.size > 0) {
      headers.cookie = [...cookies].map(([k, v]) => `${k}=${v}`).join('; ');
    }
    if (init.body !== undefined) headers['content-type'] = 'application/json';
    const res = await app.request(path, {
      method: init.method ?? (init.body !== undefined ? 'POST' : 'GET'),
      headers,
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      redirect: 'manual',
    });
    for (const raw of res.headers.getSetCookie()) {
      const [pair] = raw.split(';');
      const index = pair!.indexOf('=');
      const name = pair!.slice(0, index);
      const value = pair!.slice(index + 1);
      if (value === '' || /max-age=0/i.test(raw)) cookies.delete(name);
      else cookies.set(name, value);
    }
    return res;
  }

  return { request, cookies };
}

/** Converte um link absoluto (como os dos e-mails) em caminho para `app.request`. */
export function toPath(url: string) {
  const parsed = new URL(url);
  return parsed.pathname + parsed.search;
}

/** Extrai o primeiro link do texto de um e-mail. */
export function extractLink(text: string) {
  const match = text.match(/https?:\/\/\S+/);
  if (!match) throw new Error('Link não encontrado no e-mail');
  return match[0];
}

let userCounter = 0;

/** Cria uma conta nova (senha aleatória) e devolve um cliente já logado nela. */
export async function signedInClient(app: Pick<Hono, 'request'>, label: string) {
  userCounter += 1;
  const client = createClient(app);
  const email = `${label}-${userCounter}@exemplo.test`;
  const password = randomUUID();
  const res = await client.request('/api/auth/sign-up/email', {
    body: { name: `Teste ${label}`, email, password, acceptTerms: true },
  });
  if (res.status !== 200) throw new Error(`Falha ao criar a conta de teste (${res.status})`);
  return { client, email, password };
}
