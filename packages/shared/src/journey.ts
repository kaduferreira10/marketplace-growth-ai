/** Fases da jornada, nesta ordem (RN-03.2). */
export const JOURNEY_PHASES = [
  'DISCOVERY',
  'PLANNING',
  'BUILDING',
  'LAUNCH',
  'OPTIMIZATION',
  'GROWTH',
] as const;

export type JourneyPhase = (typeof JOURNEY_PHASES)[number];

export const JOURNEY_PHASE_LABELS: Record<JourneyPhase, string> = {
  DISCOVERY: 'Descoberta',
  PLANNING: 'Planejamento',
  BUILDING: 'Construção',
  LAUNCH: 'Lançamento',
  OPTIMIZATION: 'Otimização',
  GROWTH: 'Crescimento',
};
