import type { DiagnosticAnswers, DiagnosticDraft } from '@mgai/shared';
import { AppError } from '../../lib/errors';
import type { UserId } from '../../lib/user-scope';
import type { createDiagnosticRepository } from './repository';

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

    async complete(userId: UserId, answers: DiagnosticAnswers) {
      if (!(await repo.complete(userId, answers))) throw alreadyCompleted();
    },
  };
}
