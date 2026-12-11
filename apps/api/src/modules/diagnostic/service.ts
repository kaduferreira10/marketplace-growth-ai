import type { DiagnosticAnswers, DiagnosticDraft } from '@mgai/shared';
import { AppError } from '../../lib/errors';
import type { UserId } from '../../lib/user-scope';
import { MarketplaceRemovedError, type createDiagnosticRepository } from './repository';

const alreadyCompleted = () =>
  new AppError(
    409,
    'DIAGNOSTIC_ALREADY_COMPLETED',
    'O diagnóstico já foi concluído. As respostas podem ser ajustadas em "Meu negócio".',
  );

export function createDiagnosticService(repo: ReturnType<typeof createDiagnosticRepository>) {
  return {
    /** Respostas salvas (sem campos vazios) e se o diagnóstico foi concluído. */
    async get(userId: UserId) {
      const profile = await repo.find(userId);
      if (!profile) return { completed: false, answers: {} satisfies DiagnosticDraft };
      const { completedAt, ...fields } = profile;
      const answers: DiagnosticDraft = {};
      for (const [key, value] of Object.entries(fields)) {
        const empty = value === null || (Array.isArray(value) && value.length === 0);
        if (!empty) Object.assign(answers, { [key]: value });
      }
      return { completed: completedAt !== null, answers };
    },

    async saveDraft(userId: UserId, draft: DiagnosticDraft) {
      if (!(await repo.saveDraft(userId, draft))) throw alreadyCompleted();
    },

    async updateAnswers(userId: UserId, answers: DiagnosticAnswers) {
      try {
        const result = await repo.updateAnswers(userId, answers);
        if (result === 'NOT_COMPLETED') {
          throw new AppError(409, 'DIAGNOSTIC_REQUIRED', 'Conclua o diagnóstico inicial primeiro.');
        }
      } catch (err) {
        if (err instanceof MarketplaceRemovedError) {
          throw new AppError(
            409,
            'MARKETPLACE_REMOVAL_NOT_ALLOWED',
            'Um marketplace com jornada iniciada não pode ser removido.',
          );
        }
        throw err;
      }
    },

    async complete(userId: UserId, answers: DiagnosticAnswers) {
      if (!(await repo.complete(userId, answers))) throw alreadyCompleted();
    },
  };
}
