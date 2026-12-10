import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestApp } from '../../test/app';
import { resetData } from '../../test/db';
import { createClient, extractLink, toPath } from '../../test/http';

const { app, db, email } = createTestApp();

beforeEach(async () => {
  await resetData(db);
  email.outbox.length = 0;
});
afterAll(() => db.$disconnect());

const PASSWORD = 'senha-forte-123'; // gitleaks:allow (senha fictícia de teste)

function signUp(client: ReturnType<typeof createClient>, emailAddress: string, extra = {}) {
  return client.request('/api/auth/sign-up/email', {
    body: { name: 'Maria', email: emailAddress, password: PASSWORD, acceptTerms: true, ...extra },
  });
}

describe('cadastro', () => {
  it('cria o usuário com plano Gratuito, aceite dos termos e sessão em cookie seguro', async () => {
    const client = createClient(app);
    const res = await signUp(client, 'maria@exemplo.test');
    expect(res.status).toBe(200);

    const body = await res.text();
    expect(body).not.toContain(PASSWORD);

    const cookie = res.headers.getSetCookie().find((c) => c.includes('session_token'));
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);

    const user = await db.user.findUniqueOrThrow({
      where: { email: 'maria@exemplo.test' },
      include: { subscription: true, accounts: true },
    });
    expect(user.termsAcceptedAt).toBeInstanceOf(Date);
    expect(user.emailVerified).toBe(false);
    expect(user.subscription?.plan).toBe('FREE');
    // A senha nunca é armazenada em texto puro.
    expect(user.accounts[0]?.password).toBeTruthy();
    expect(user.accounts[0]?.password).not.toContain(PASSWORD);
  });

  it('envia e-mail de confirmação em português', async () => {
    await signUp(createClient(app), 'maria@exemplo.test');
    const message = email.lastTo('maria@exemplo.test');
    expect(message?.subject).toContain('Confirme seu e-mail');
    expect(message?.text).toContain('/api/auth/verify-email?token=');
  });

  it('recusa cadastro sem aceite dos termos', async () => {
    const res = await signUp(createClient(app), 'sem-termos@exemplo.test', { acceptTerms: false });
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ code: 'TERMS_NOT_ACCEPTED' });
    expect(await db.user.count()).toBe(0);
  });

  it('recusa senha curta e e-mail já cadastrado', async () => {
    const short = await signUp(createClient(app), 'curta@exemplo.test', { password: '1234567' });
    expect(short.status).toBe(400);

    await signUp(createClient(app), 'repetido@exemplo.test');
    const duplicate = await signUp(createClient(app), 'repetido@exemplo.test');
    expect(duplicate.status).toBeGreaterThanOrEqual(400);
    expect(await db.user.count({ where: { email: 'repetido@exemplo.test' } })).toBe(1);
  });

  it('o cliente não consegue definir campos internos (termsAcceptedAt, emailVerified)', async () => {
    await signUp(createClient(app), 'campos@exemplo.test', {
      emailVerified: true,
      termsAcceptedAt: '2000-01-01T00:00:00.000Z',
    });
    const user = await db.user.findUnique({ where: { email: 'campos@exemplo.test' } });
    if (user) {
      expect(user.emailVerified).toBe(false);
      expect(user.termsAcceptedAt?.getFullYear()).not.toBe(2000);
    }
  });
});

describe('login, sessão e saída', () => {
  it('rotas protegidas respondem 401 sem sessão', async () => {
    const res = await createClient(app).request('/api/me');
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({
      error: { code: 'UNAUTHORIZED', message: 'Faça login para continuar.' },
    });
  });

  it('login com senha errada é recusado; com a senha certa abre sessão', async () => {
    await signUp(createClient(app), 'login@exemplo.test');

    const wrong = createClient(app);
    const bad = await wrong.request('/api/auth/sign-in/email', {
      body: { email: 'login@exemplo.test', password: 'senha-errada' },
    });
    expect(bad.status).toBe(401);
    expect((await wrong.request('/api/me')).status).toBe(401);

    const right = createClient(app);
    const ok = await right.request('/api/auth/sign-in/email', {
      body: { email: 'login@exemplo.test', password: PASSWORD },
    });
    expect(ok.status).toBe(200);
    const me = await right.request('/api/me');
    expect(me.status).toBe(200);
    expect(await me.json()).toMatchObject({
      email: 'login@exemplo.test',
      emailVerified: false,
      plan: 'FREE',
    });
  });

  it('após sair, a sessão deixa de valer', async () => {
    const client = createClient(app);
    await signUp(client, 'sair@exemplo.test');
    const cookieBefore = new Map(client.cookies);
    expect((await client.request('/api/me')).status).toBe(200);

    expect((await client.request('/api/auth/sign-out', { body: {} })).status).toBe(200);
    expect((await client.request('/api/me')).status).toBe(401);

    // Reaproveitar o cookie antigo também não funciona.
    const replay = createClient(app);
    for (const [k, v] of cookieBefore) replay.cookies.set(k, v);
    expect((await replay.request('/api/me')).status).toBe(401);
  });

  it('cada sessão vê apenas os próprios dados', async () => {
    const a = createClient(app);
    const b = createClient(app);
    await signUp(a, 'a@exemplo.test');
    await signUp(b, 'b@exemplo.test');
    expect(await (await a.request('/api/me')).json()).toMatchObject({ email: 'a@exemplo.test' });
    expect(await (await b.request('/api/me')).json()).toMatchObject({ email: 'b@exemplo.test' });
  });
});

describe('confirmação de e-mail', () => {
  it('o link confirma o e-mail e redireciona para o app', async () => {
    const client = createClient(app);
    await signUp(client, 'confirmar@exemplo.test');
    const link = extractLink(email.lastTo('confirmar@exemplo.test')!.text);

    const res = await client.request(toPath(link));
    expect([200, 302]).toContain(res.status);
    const me = await client.request('/api/me');
    expect(await me.json()).toMatchObject({ emailVerified: true });
  });

  it('link inválido não confirma o e-mail', async () => {
    const client = createClient(app);
    await signUp(client, 'invalido@exemplo.test');
    await client.request('/api/auth/verify-email?token=token-falso');
    const user = await db.user.findUniqueOrThrow({ where: { email: 'invalido@exemplo.test' } });
    expect(user.emailVerified).toBe(false);
  });
});

describe('recuperação de senha', () => {
  const redirectTo = '/redefinir-senha';

  it('responde igual para e-mail existente ou não (sem revelar contas)', async () => {
    await signUp(createClient(app), 'existe@exemplo.test');
    email.outbox.length = 0;

    const known = await createClient(app).request('/api/auth/request-password-reset', {
      body: { email: 'existe@exemplo.test', redirectTo },
    });
    const unknown = await createClient(app).request('/api/auth/request-password-reset', {
      body: { email: 'nao-existe@exemplo.test', redirectTo },
    });
    expect(known.status).toBe(200);
    expect(unknown.status).toBe(200);
    expect(await known.json()).toEqual(await unknown.json());
    expect(email.outbox.map((m) => m.to)).toEqual(['existe@exemplo.test']);
  });

  it('fluxo completo: link, nova senha, sessões antigas encerradas, token de uso único', async () => {
    const session = createClient(app);
    await signUp(session, 'reset@exemplo.test');
    expect((await session.request('/api/me')).status).toBe(200);

    await createClient(app).request('/api/auth/request-password-reset', {
      body: { email: 'reset@exemplo.test', redirectTo },
    });
    const link = extractLink(email.lastTo('reset@exemplo.test')!.text);

    // O link redireciona para a tela do app com o token.
    const redirect = await createClient(app).request(toPath(link));
    expect(redirect.status).toBe(302);
    const location = new URL(redirect.headers.get('location')!, 'http://localhost');
    expect(location.pathname).toBe(redirectTo);
    const token = location.searchParams.get('token');
    expect(token).toBeTruthy();

    const newPassword = 'nova-senha-456';
    const reset = await createClient(app).request('/api/auth/reset-password', {
      body: { token, newPassword },
    });
    expect(reset.status).toBe(200);

    // Sessão aberta antes da troca foi encerrada.
    expect((await session.request('/api/me')).status).toBe(401);

    const oldLogin = await createClient(app).request('/api/auth/sign-in/email', {
      body: { email: 'reset@exemplo.test', password: PASSWORD },
    });
    expect(oldLogin.status).toBe(401);
    const newLogin = await createClient(app).request('/api/auth/sign-in/email', {
      body: { email: 'reset@exemplo.test', password: newPassword },
    });
    expect(newLogin.status).toBe(200);

    // O mesmo token não pode ser reutilizado.
    const reuse = await createClient(app).request('/api/auth/reset-password', {
      body: { token, newPassword: 'outra-senha-789' }, // gitleaks:allow (senha fictícia de teste)
    });
    expect(reuse.status).toBe(400);
  });

  it('token inválido é recusado', async () => {
    const res = await createClient(app).request('/api/auth/reset-password', {
      body: { token: 'token-falso', newPassword: 'qualquer-senha-1' },
    });
    expect(res.status).toBe(400);
  });
});

describe('proteções', () => {
  it('limita tentativas de login por IP (429) sem afetar outro IP', async () => {
    await signUp(createClient(app), 'limite@exemplo.test');
    const attacker = createClient(app);
    const statuses: number[] = [];
    for (let i = 0; i < 6; i += 1) {
      const res = await attacker.request('/api/auth/sign-in/email', {
        body: { email: 'limite@exemplo.test', password: `tentativa-${i}` },
      });
      statuses.push(res.status);
    }
    expect(statuses.slice(0, 5).every((s) => s === 401)).toBe(true);
    expect(statuses[5]).toBe(429);

    const legit = await createClient(app).request('/api/auth/sign-in/email', {
      body: { email: 'limite@exemplo.test', password: PASSWORD },
    });
    expect(legit.status).toBe(200);
  });

  it('recusa login vindo de outra origem', async () => {
    await signUp(createClient(app), 'origem@exemplo.test');
    const evil = createClient(app, { origin: 'https://site-malicioso.example' });
    const res = await evil.request('/api/auth/sign-in/email', {
      body: { email: 'origem@exemplo.test', password: PASSWORD },
    });
    expect(res.status).toBe(403);
  });
});
