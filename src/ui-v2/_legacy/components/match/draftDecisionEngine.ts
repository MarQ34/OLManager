export type DraftRole = "TOP" | "JUNGLE" | "MID" | "ADC" | "SUPPORT";

export interface DraftPlayerPersonality {
  aggression: number;
  riskTolerance: number;
  flexibility: number;
  teamwork: number;
  discipline: number;
  confidence: number;
  adaptability: number;
  championPool: number;
}

export interface DraftPickDecisionInput {
  role: DraftRole;
  mastery: number;
  metaScore: number; // 0..20
  counterAdvantage: number;
  counterRisk: number;
  roleFit: number; // 0..100
  compositionFit: number; // -10..10
  recentPractice: number; // 0..100
  executionRisk: number; // 0..100
  personality: DraftPlayerPersonality;
}

export interface DraftDecisionResult {
  score: number;
  confidence: number;
  reasons: string[];
  breakdown: Record<string, number>;
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const avg = (...values: number[]) => values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);

/** Converts in-game attributes to a stable player-specific draft personality. */
export function deriveDraftPersonality(attributes: Record<string, unknown> = {}): DraftPlayerPersonality {
  const value = (key: string, fallback = 50) => {
    const n = Number(attributes[key]);
    return Number.isFinite(n) ? clamp(n, 1, 100) : fallback;
  };
  const aggression = value("aggression");
  const mechanics = value("mechanics");
  const macro = value("macro_play", value("macroPlay"));
  const discipline = value("discipline");
  const teamwork = value("teamwork");
  const championPool = value("champion_pool", value("championPool"));
  const composure = value("composure", value("mental_resilience", value("mentalResilience")));
  const adaptability = avg(value("decisions"), macro, discipline);
  return {
    aggression,
    riskTolerance: clamp(avg(aggression, mechanics, 101 - discipline), 1, 100),
    flexibility: clamp(avg(championPool, adaptability), 1, 100),
    teamwork,
    discipline,
    confidence: composure,
    adaptability,
    championPool,
  };
}

/** Scores one player's pick. It is intentionally deterministic; no random draft rolls. */
export function scoreIndividualDraftPick(input: DraftPickDecisionInput): DraftDecisionResult {
  const p = input.personality;
  const mastery = clamp(input.mastery, 0, 100);
  const meta = clamp(input.metaScore / 20 * 100, 0, 100);
  const counter = clamp(50 + input.counterAdvantage * 5 - input.counterRisk * 5, 0, 100);
  const comfort = clamp(mastery * 0.78 + input.recentPractice * 0.22, 0, 100);
  const execution = 100 - clamp(input.executionRisk, 0, 100);
  const roleFit = clamp(input.roleFit, 0, 100);
  const compFit = clamp(50 + input.compositionFit * 5, 0, 100);

  const weights = {
    comfort: 0.22 + (p.championPool - 50) / 1000,
    matchup: 0.19 + (p.adaptability - 50) / 1200,
    composition: 0.16 + (p.teamwork - 50) / 1000,
    meta: 0.13,
    role: 0.12,
    execution: 0.10 + (p.discipline - 50) / 1500,
    practice: 0.08,
  };
  const weightTotal = Object.values(weights).reduce((sum, value) => sum + value, 0);
  const normalized = Object.fromEntries(Object.entries(weights).map(([key, value]) => [key, value / weightTotal]));
  const breakdown = {
    comfort: comfort * normalized.comfort,
    matchup: counter * normalized.matchup,
    composition: compFit * normalized.composition,
    meta: meta * normalized.meta,
    role: roleFit * normalized.role,
    execution: execution * normalized.execution,
    practice: clamp(input.recentPractice, 0, 100) * normalized.practice,
  };
  const personalityNudge = ((p.aggression - 50) * (input.counterAdvantage >= 0 ? 0.025 : -0.015))
    + ((p.riskTolerance - 50) * (input.executionRisk <= 45 ? 0.02 : -0.025));
  const score = clamp(Object.values(breakdown).reduce((sum, value) => sum + value, 0) + personalityNudge, 0, 100);
  const reasons = [
    ...(mastery >= 75 ? ["high player comfort"] : []),
    ...(input.recentPractice >= 60 ? ["recent practice"] : []),
    ...(input.counterAdvantage > input.counterRisk ? ["favorable matchup"] : input.counterRisk > input.counterAdvantage ? ["matchup risk"] : []),
    ...(roleFit >= 80 ? ["natural role fit"] : []),
    ...(input.compositionFit >= 5 ? ["team composition fit"] : input.compositionFit <= -5 ? ["composition gap"] : []),
    ...(meta >= 80 ? ["high current meta priority"] : []),
  ];
  return {
    score: Math.round(score * 100) / 100,
    confidence: Math.round(clamp(avg(p.discipline, p.adaptability, p.championPool), 1, 100)),
    reasons: reasons.length ? reasons : ["balanced option"],
    breakdown,
  };
}

export interface DraftBanDecisionInput {
  enemyRoleMastery: number;
  metaScore: number; // 0..20
  laneThreat: number; // 0..100
  flexThreat: number; // 0..100
  compositionThreat: number; // 0..100
  signatureThreat: number; // 0..100
  banPriority: number; // 0..100
  playerPersonality: DraftPlayerPersonality;
}

export function scoreIndividualDraftBan(input: DraftBanDecisionInput): DraftDecisionResult {
  const p = input.playerPersonality;
  const mastery = clamp(input.enemyRoleMastery, 0, 100);
  const meta = clamp(input.metaScore / 20 * 100, 0, 100);
  const weights = {
    enemyComfort: 0.26,
    meta: 0.20,
    laneThreat: 0.20,
    flexThreat: 0.12,
    composition: 0.10,
    signature: 0.08,
    personalPriority: 0.04,
  };
  const breakdown = {
    enemyComfort: mastery * weights.enemyComfort,
    meta: meta * weights.meta,
    laneThreat: clamp(input.laneThreat, 0, 100) * weights.laneThreat,
    flexThreat: clamp(input.flexThreat, 0, 100) * weights.flexThreat,
    composition: clamp(input.compositionThreat, 0, 100) * weights.composition,
    signature: clamp(input.signatureThreat, 0, 100) * weights.signature,
    personalPriority: clamp(input.banPriority, 0, 100) * weights.personalPriority,
  };
  const personalityNudge = ((p.discipline - 50) * 0.025) + ((p.adaptability - 50) * 0.02);
  const score = clamp(Object.values(breakdown).reduce((sum, value) => sum + value, 0) + personalityNudge, 0, 100);
  const reasons = [
    ...(mastery >= 75 ? ["opponent comfort pick"] : []),
    ...(meta >= 80 ? ["high-priority meta pick"] : []),
    ...(input.laneThreat >= 70 ? ["dangerous lane matchup"] : []),
    ...(input.flexThreat >= 70 ? ["multi-role flex threat"] : []),
    ...(input.compositionThreat >= 70 ? ["breaks enemy composition"] : []),
    ...(input.signatureThreat >= 80 ? ["opponent signature champion"] : []),
  ];
  return { score: Math.round(score * 100) / 100, confidence: Math.round(clamp(avg(p.discipline, p.adaptability), 1, 100)), reasons: reasons.length ? reasons : ["low strategic threat"], breakdown };
}
