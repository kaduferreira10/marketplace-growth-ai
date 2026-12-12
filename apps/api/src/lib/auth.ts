import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { resetPasswordEmail, verificationEmail } from './email/templates';
import type { EmailSender } from './email/types';
import type { Database } from './prisma';

export interface AuthConfig {
  db: Database;
  email: EmailSender;
  secret: string;
  /** URL pública do app; os links dos e-mails apontam para ela. */
  baseURL: string;
}

const DAY = 60 * 60 * 24;

/** Configuração do Better Auth (D-004, D-020). */
export function createAuth({ db, email, secret, baseURL }: AuthConfig) {
  return betterAuth({
    appName: 'Marketplace Growth AI',
    baseURL,
    basePath: '/api/auth',
    secret,
    trustedOrigins: [new URL(baseURL).origin],
    database: prismaAdapter(db, { provider: 'postgresql' }),
    telemetry: { enabled: false },
    // Verificação de origem sempre ativa (o Better Auth a desativa por padrão em NODE_ENV=test).
    advanced: { disableOriginCheck: false },

    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      // Login permitido antes da confirmação; IA exige e-mail confirmado (RN-01 / D-020).
      requireEmailVerification: false,
      resetPasswordTokenExpiresIn: 60 * 60,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        await email.send(resetPasswordEmail(user.email, user.name, url));
      },
    },

    emailVerification: {
      sendOnSignUp: true,
      autoSignInAfterVerification: true,
      expiresIn: DAY,
      sendVerificationEmail: async ({ user, url }) => {
        await email.send(verificationEmail(user.email, user.name, url));
      },
    },

    user: {
      additionalFields: {
        // Preenchido pelo servidor no cadastro; o cliente não pode definir diretamente.
        termsAcceptedAt: { type: 'date', required: false, input: false },
      },
      // Exclusão de conta (RN-13.2): sempre com a senha; os dados saem em cascata.
      deleteUser: { enabled: true },
    },

    session: {
      expiresIn: 7 * DAY,
      updateAge: DAY,
    },

    rateLimit: {
      enabled: true,
      storage: 'memory',
      window: 60,
      max: 100,
      customRules: {
        '/sign-in/email': { window: 60, max: 5 },
        '/sign-up/email': { window: 60, max: 5 },
        '/request-password-reset': { window: 60, max: 3 },
        '/send-verification-email': { window: 60, max: 3 },
      },
    },

    hooks: {
      // Cadastro exige aceite explícito dos termos de uso e da política de privacidade (RN-01).
      before: createAuthMiddleware(async (ctx) => {
        // Excluir a conta exige a senha, mesmo com sessão recente; link por e-mail não é usado.
        if (
          ctx.path === '/delete-user' &&
          (typeof ctx.body?.password !== 'string' || ctx.body.password === '' || ctx.body?.token)
        ) {
          throw new APIError('BAD_REQUEST', {
            code: 'PASSWORD_REQUIRED',
            message: 'Informe sua senha para excluir a conta.',
          });
        }
        if (ctx.path === '/sign-up/email' && ctx.body?.acceptTerms !== true) {
          throw new APIError('BAD_REQUEST', {
            code: 'TERMS_NOT_ACCEPTED',
            message: 'É necessário aceitar os termos de uso e a política de privacidade.',
          });
        }
      }),
    },

    databaseHooks: {
      user: {
        create: {
          before: async (user) => ({ data: { ...user, termsAcceptedAt: new Date() } }),
          // Todo usuário novo começa no plano Gratuito (RN-01.4).
          after: async (user) => {
            await db.subscription.create({ data: { userId: user.id } });
          },
        },
      },
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;
