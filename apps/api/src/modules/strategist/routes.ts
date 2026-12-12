import { strategistMessageSchema } from '@mgai/shared';
import { Hono } from 'hono';
import { streamSSE } from 'hono/streaming';
import type { AiDeps } from '../../ai/provider';
import type { Auth } from '../../lib/auth';
import type { Database } from '../../lib/prisma';
import { jsonBody } from '../../lib/validation';
import { aiRateLimit } from '../../middleware/rate-limit';
import { requireAuth, type AuthEnv } from '../../middleware/session';
import { createProposalService } from './proposals';
import { createStrategistService } from './service';

export function createStrategistRoutes(auth: Auth, db: Database, ai: AiDeps) {
  const service = createStrategistService(db, ai);
  const proposals = createProposalService(db);
  const rateLimit = aiRateLimit();
  return (
    new Hono<AuthEnv>()
      .use(requireAuth(auth))
      .get('/usage', async (c) => c.json(await service.quota(c.get('user').id)))
      .get('/initial-analysis', async (c) =>
        c.json(await service.getInitialAnalysis(c.get('user').id)),
      )
      .post('/initial-analysis', rateLimit, async (c) =>
        c.json(await service.generateInitialAnalysis(c.get('user').id)),
      )
      /** Confirma uma sugestão do estrategista: só então o dado é gravado (RN-05). */
      .post('/messages/:messageId/proposals/:proposalId/accept', async (c) => {
        await proposals.accept(
          c.get('user').id,
          c.req.param('messageId'),
          c.req.param('proposalId'),
        );
        return c.json({ ok: true });
      })
      .post('/messages/:messageId/proposals/:proposalId/reject', async (c) => {
        await proposals.reject(
          c.get('user').id,
          c.req.param('messageId'),
          c.req.param('proposalId'),
        );
        return c.json({ ok: true });
      })
      .get('/conversations', async (c) => c.json(await service.list(c.get('user').id)))
      .post('/conversations', async (c) => c.json(await service.create(c.get('user').id), 201))
      .get('/conversations/:id', async (c) =>
        c.json(await service.get(c.get('user').id, c.req.param('id'))),
      )
      .delete('/conversations/:id', async (c) => {
        await service.remove(c.get('user').id, c.req.param('id'));
        return c.json({ ok: true });
      })
      /**
       * Envia uma mensagem e devolve a resposta em streaming (Server-Sent Events).
       * Conversa inexistente (404) e limite atingido (429) respondem JSON antes do streaming.
       */
      .post(
        '/conversations/:id/messages',
        rateLimit,
        jsonBody(strategistMessageSchema),
        async (c) => {
          const reply = await service.prepareReply(
            c.get('user').id,
            c.req.param('id'),
            c.req.valid('json').content,
          );
          return streamSSE(c, async (stream) => {
            const abort = new AbortController();
            stream.onAbort(() => abort.abort());
            for await (const event of reply(abort.signal)) {
              await stream.writeSSE({ event: event.type, data: JSON.stringify(event) });
            }
          });
        },
      )
  );
}
