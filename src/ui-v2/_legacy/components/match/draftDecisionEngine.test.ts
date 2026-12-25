import { describe, expect, it } from "vitest";
import { deriveDraftPersonality, scoreIndividualDraftBan, scoreIndividualDraftPick } from "./draftDecisionEngine";

const balanced = deriveDraftPersonality({ aggression: 50, mechanics: 50, macro_play: 50, discipline: 50, teamwork: 50, champion_pool: 50, composure: 50, decisions: 50 });

describe("individual draft decision engine", () => {
  it("derives distinct personalities from player attributes", () => {
    const aggressive = deriveDraftPersonality({ aggression: 95, mechanics: 90, discipline: 35, champion_pool: 65, teamwork: 40, macro_play: 55, composure: 70, decisions: 60 });
    const defensive = deriveDraftPersonality({ aggression: 25, mechanics: 50, discipline: 95, champion_pool: 70, teamwork: 85, macro_play: 80, composure: 90, decisions: 85 });
    expect(aggressive.riskTolerance).toBeGreaterThan(defensive.riskTolerance);
    expect(defensive.teamwork).toBeGreaterThan(aggressive.teamwork);
  });

  it("prefers a player's comfort pick when matchup and team fit are comparable", () => {
    const comfort = scoreIndividualDraftPick({ role: "ADC", mastery: 94, metaScore: 12, counterAdvantage: 0, counterRisk: 0, roleFit: 100, compositionFit: 0, recentPractice: 90, executionRisk: 20, personality: balanced });
    const unfamiliar = scoreIndividualDraftPick({ role: "ADC", mastery: 30, metaScore: 12, counterAdvantage: 0, counterRisk: 0, roleFit: 100, compositionFit: 0, recentPractice: 5, executionRisk: 50, personality: balanced });
    expect(comfort.score).toBeGreaterThan(unfamiliar.score);
    expect(comfort.reasons).toContain("high player comfort");
  });

  it("lets a strong counter outweigh comfort when the matchup advantage is substantial", () => {
    const safe = scoreIndividualDraftPick({ role: "MID", mastery: 75, metaScore: 12, counterAdvantage: 0, counterRisk: 0, roleFit: 90, compositionFit: 0, recentPractice: 40, executionRisk: 20, personality: balanced });
    const counter = scoreIndividualDraftPick({ role: "MID", mastery: 45, metaScore: 15, counterAdvantage: 8, counterRisk: 0, roleFit: 90, compositionFit: 2, recentPractice: 20, executionRisk: 30, personality: balanced });
    expect(counter.score).toBeGreaterThan(safe.score);
    expect(counter.reasons).toContain("favorable matchup");
  });

  it("prioritizes a highly mastered signature threat for bans", () => {
    const common = { metaScore: 8, laneThreat: 55, flexThreat: 20, compositionThreat: 30, signatureThreat: 10, banPriority: 40, playerPersonality: balanced };
    const signature = scoreIndividualDraftBan({ ...common, enemyRoleMastery: 98, signatureThreat: 100 });
    const lowThreat = scoreIndividualDraftBan({ ...common, enemyRoleMastery: 25 });
    expect(signature.score).toBeGreaterThan(lowThreat.score);
    expect(signature.reasons).toContain("opponent signature champion");
  });

  it("prioritizes a multi-role flex threat over an otherwise similar single-role option", () => {
    const base = { enemyRoleMastery: 60, metaScore: 14, laneThreat: 55, compositionThreat: 50, signatureThreat: 30, banPriority: 50, playerPersonality: balanced };
    const flex = scoreIndividualDraftBan({ ...base, flexThreat: 95 });
    const single = scoreIndividualDraftBan({ ...base, flexThreat: 10 });
    expect(flex.score).toBeGreaterThan(single.score);
  });

  it("keeps all scores bounded and deterministic", () => {
    const input = { role: "TOP" as const, mastery: 100, metaScore: 20, counterAdvantage: 10, counterRisk: 0, roleFit: 100, compositionFit: 10, recentPractice: 100, executionRisk: 0, personality: balanced };
    expect(scoreIndividualDraftPick(input)).toEqual(scoreIndividualDraftPick(input));
    expect(scoreIndividualDraftPick(input).score).toBeLessThanOrEqual(100);
  });
});
