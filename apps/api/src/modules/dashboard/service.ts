import type { UserId } from '../../lib/user-scope';
import type { JourneyService, JourneySummary } from '../journey/service';
import type { createDashboardRepository } from './repository';

const RECENT_ACTIVITIES = 5;

/** Jornada em destaque (RN-04.2): a ativa mais atrasada, ou seja, com menor progresso. */
export function highlightedJourney(journeys: JourneySummary[]) {
  const active = journeys.filter((j) => !j.completed);
  if (active.length === 0) return null;
  return active.reduce((lowest, j) => (j.progress.percent < lowest.progress.percent ? j : lowest))
    .id;
}

export function createDashboardService(
  repo: ReturnType<typeof createDashboardRepository>,
  journeys: JourneyService,
) {
  return {
    /** Resumo do Início. `business` é null enquanto o diagnóstico não foi concluído. */
    async get(userId: UserId) {
      const [business, journeyList, activities] = await Promise.all([
        repo.findBusiness(userId),
        journeys.list(userId),
        repo.recentActivities(userId, RECENT_ACTIVITIES),
      ]);
      return {
        business,
        journeys: journeyList,
        highlightedJourneyId: highlightedJourney(journeyList),
        activities: activities.map((a) => ({ ...a, createdAt: a.createdAt.toISOString() })),
      };
    },
  };
}
