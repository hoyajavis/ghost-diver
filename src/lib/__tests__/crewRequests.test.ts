import { describe, expect, it } from 'vitest';
import {
  claimCrewRequestReward,
  CREW_REQUESTS,
  getAllCrewRequestStates,
  getCrewRequestById,
  getCrewRequestState,
  getStationAlerts,
  ONBOARDING_CALLOUTS,
} from '../crewRequests';
import { INITIAL_FIELD_PROGRESS, INITIAL_STATS } from '../storage';
import { CrewRequestId, PlayerStats } from '../../types';

function makeStats(overrides: Partial<PlayerStats> = {}): PlayerStats {
  return {
    ...INITIAL_STATS,
    ...overrides,
  };
}

describe('crewRequests', () => {
  it('defines 16 bite-sized requests (4 crew × 4 tiers) and 4 onboarding callouts obeying Grade 6-8 tone guardrails', () => {
    expect(CREW_REQUESTS).toHaveLength(16);
    expect(Object.keys(ONBOARDING_CALLOUTS)).toHaveLength(4);

    const forbiddenTerms = [
      'dissociation',
      'synaptic pathways',
      'organic flora',
      'procedural',
      'conceptual',
      'digesting us',
      'nobody escapes',
      'trapped forever',
      'you will die',
      'SURFACE_WASTES',
      'LOGIC_CORE',
      'NEURAL_SCAR',
      'LOADOUT_CHIP',
    ];

    for (const req of CREW_REQUESTS) {
      expect(getCrewRequestById(req.id)).toBe(req);
      expect(req.rewards.shards).toBeGreaterThan(0);
      expect(req.rewards.hintPacks).toBeGreaterThan(0);
      const copy = `${req.title} ${req.objective} ${req.storyBeat} ${req.cradleUpgradeLabel}`;
      for (const term of forbiddenTerms) {
        expect(copy.toLowerCase()).not.toContain(term.toLowerCase());
      }
    }

    for (const callout of Object.values(ONBOARDING_CALLOUTS)) {
      const copy = `${callout.label} ${callout.text}`;
      for (const term of forbiddenTerms) {
        expect(copy.toLowerCase()).not.toContain(term.toLowerCase());
      }
    }
  });

  it('tracks crew request progress, enforces resident arrival & tier order, and claims rewards idempotently', () => {
    // Dive 1 INITIAL_STATS: Dr. Aris Thorne has not arrived yet even if combatsWon were somehow 3
    const unarrived = makeStats({
      fieldProgress: {
        divesCompleted: 0,
        combatsWon: 3,
        apexDefeated: 0,
        shieldBreaks: 0,
        blueCachesOpened: 0,
        scarsCleared: 0,
        signalSweepsCompleted: 0,
      },
    });
    const unarrivedState = getCrewRequestState('DR_ARIS_THORNE', unarrived);
    expect(unarrivedState.residentArrived).toBe(false);
    expect(unarrivedState.isCompleted).toBe(true);
    expect(unarrivedState.isClaimable).toBe(false);
    expect(claimCrewRequestReward('ARIS_1', unarrived)).toBeNull();

    // Once Workbench unlocks (e.g. post-dive shards), ARIS_1 becomes claimable
    const readyAris1 = makeStats({
      knowledge: 20,
      hintPacks: 1,
      lifetimeShardsExtracted: 20,
      maxExtractedFloor: 2,
      fieldProgress: {
        divesCompleted: 1,
        combatsWon: 3,
        apexDefeated: 0,
        shieldBreaks: 0,
        blueCachesOpened: 0,
        scarsCleared: 0,
        signalSweepsCompleted: 0,
      },
    });

    // Cannot skip Tier 1 to claim Tier 2
    expect(claimCrewRequestReward('ARIS_2', readyAris1)).toBeNull();

    const state1 = getCrewRequestState('DR_ARIS_THORNE', readyAris1);
    expect(state1.activeRequest?.id).toBe('ARIS_1');
    expect(state1.current).toBe(3);
    expect(state1.target).toBe(3);
    expect(state1.isClaimable).toBe(true);

    const afterClaim = claimCrewRequestReward('ARIS_1', readyAris1);
    expect(afterClaim).not.toBeNull();
    expect(afterClaim!.knowledge).toBe(60); // +40 shards
    expect(afterClaim!.hintPacks).toBe(2); // +1 hint pack
    expect(afterClaim!.claimedCrewRequests).toEqual(['ARIS_1']);

    // Idempotent: second claim is a no-op (null)
    expect(claimCrewRequestReward('ARIS_1', afterClaim!)).toBeNull();

    // Tier 2 is now active
    const state2 = getCrewRequestState('DR_ARIS_THORNE', afterClaim!);
    expect(state2.activeRequest?.id).toBe('ARIS_2');
    expect(state2.claimedCount).toBe(1);
    expect(state2.storyBeat).toContain('stabilize the bench');

    // Legacy fallback: ARIS_3 completes at Floor 15 even with 0 scarsCleared
    const veteran = makeStats({
      maxExtractedFloor: 15,
      lifetimeShardsExtracted: 400,
      upgrades: { hp: 1, fp: 1, hints: 0 },
      claimedCrewRequests: ['ARIS_1', 'ARIS_2'],
    });
    const state3 = getCrewRequestState('DR_ARIS_THORNE', veteran);
    expect(state3.activeRequest?.id).toBe('ARIS_3');
    expect(state3.isClaimable).toBe(true);

    const afterAris3 = claimCrewRequestReward('ARIS_3', veteran)!;
    const state4Pending = getCrewRequestState('DR_ARIS_THORNE', afterAris3);
    expect(state4Pending.activeRequest?.id).toBe('ARIS_4');
    expect(state4Pending.isAllDone).toBe(false);
    expect(state4Pending.isClaimable).toBe(false);

    // Tier 4 ARIS_4 completes at Floor 75+ (or 8 total upgrades)
    const deepVeteran = makeStats({
      ...afterAris3,
      maxExtractedFloor: 75,
    });
    const state4Ready = getCrewRequestState('DR_ARIS_THORNE', deepVeteran);
    expect(state4Ready.activeRequest?.id).toBe('ARIS_4');
    expect(state4Ready.isClaimable).toBe(true);

    const allClaimed = claimCrewRequestReward('ARIS_4', deepVeteran)!;
    const doneState = getCrewRequestState('DR_ARIS_THORNE', allClaimed);
    expect(doneState.activeRequest).toBeNull();
    expect(doneState.isAllDone).toBe(true);
    expect(doneState.isClaimable).toBe(false);
    expect(doneState.claimedCount).toBe(4);
  });

  it('evaluates Diver 77, Combat Analyst V, and Botanist AI Core request chains accurately', () => {
    const midRun = makeStats({
      maxExtractedFloor: 15,
      lifetimeShardsExtracted: 180,
      unlockedLore: ['LOG_001', 'LOG_012'],
      sectorMastery: { 1: { proceduralCorrect: 10, conceptualCorrect: 6 } },
      fieldProgress: {
        divesCompleted: 4,
        combatsWon: 8,
        apexDefeated: 2,
        shieldBreaks: 3,
        blueCachesOpened: 1,
        scarsCleared: 0,
        signalSweepsCompleted: 1,
      },
    });

    const states = getAllCrewRequestStates(midRun);
    expect(states.DIVER_77.activeRequest?.id).toBe('DIVER77_1');
    expect(states.DIVER_77.isClaimable).toBe(true);

    expect(states.COMBAT_ANALYST_V.activeRequest?.id).toBe('ANALYST_1');
    expect(states.COMBAT_ANALYST_V.isClaimable).toBe(true);

    expect(states.BOTANIST_AI_CORE.activeRequest?.id).toBe('BOTANIST_1');
    expect(states.BOTANIST_AI_CORE.isClaimable).toBe(true);

    // Advance Botanist chain to Tier 2 & check Sector Mastery target
    const b1 = claimCrewRequestReward('BOTANIST_1', midRun)!;
    const b2State = getCrewRequestState('BOTANIST_AI_CORE', b1);
    expect(b2State.activeRequest?.id).toBe('BOTANIST_2');
    expect(b2State.current).toBe(15);
    expect(b2State.isClaimable).toBe(true);
  });

  it('gates getStationAlerts strictly by isStationUnlocked and resident arrival without alerting on Dive-1 INITIAL_STATS', () => {
    // Crucial Dive-1 check: INITIAL_STATS has maxExtractedFloor: 1 and reconRewardAvailable: true,
    // yet must emit ZERO alerts because UPGRADES and TRAINING are still locked!
    const dive1Alerts = getStationAlerts(INITIAL_STATS);
    expect(dive1Alerts.DIVE.hasAlert).toBe(false);
    expect(dive1Alerts.UPGRADES.hasAlert).toBe(false);
    expect(dive1Alerts.LORE.hasAlert).toBe(false);
    expect(dive1Alerts.TRAINING.hasAlert).toBe(false);
    expect(dive1Alerts.GARDEN.hasAlert).toBe(false);
    expect(dive1Alerts.GUIDE.hasAlert).toBe(false);

    // At Floor 5: TRAINING is unlocked -> Recon Signal Sweep triggers TRAINING alert,
    // and affordable HP upgrade (75 Shards) triggers UPGRADES alert.
    const floor5 = makeStats({
      maxExtractedFloor: 6,
      knowledge: 80,
      lifetimeShardsExtracted: 80,
      reconRewardAvailable: true,
      activeReconBuff: null,
    });
    const floor5Alerts = getStationAlerts(floor5);
    expect(floor5Alerts.UPGRADES.hasAlert).toBe(true);
    expect(floor5Alerts.TRAINING.hasAlert).toBe(true);
    expect(floor5Alerts.GUIDE.hasAlert).toBe(false);

    // buy_hint (40 Shards) does NOT trigger UPGRADES alert when hp/fp/hints upgrades cost 75+
    const fortyShards = makeStats({
      maxExtractedFloor: 2,
      knowledge: 40,
      lifetimeShardsExtracted: 40,
      reconRewardAvailable: false,
    });
    expect(getStationAlerts(fortyShards).UPGRADES.hasAlert).toBe(false);

    // Neural Scar or unequipped Loadout Chip triggers DIVE alert
    expect(getStationAlerts(makeStats({ neuralScars: ['STATIC_EYE'] })).DIVE.hasAlert).toBe(true);
    expect(
      getStationAlerts(
        makeStats({ unlockedChips: ['STRUCTURAL_SIGHT'], equippedChips: [] })
      ).DIVE.hasAlert
    ).toBe(true);
    // Maxed out 2 equipped chips -> no unequipped alert even with a 3rd unlocked chip
    expect(
      getStationAlerts(
        makeStats({
          unlockedChips: ['STRUCTURAL_SIGHT', 'OVERCLOCK_CHIP', 'PATTERN_LENS'],
          equippedChips: ['STRUCTURAL_SIGHT', 'OVERCLOCK_CHIP'],
        })
      ).DIVE.hasAlert
    ).toBe(false);
  });

  it('guards getCrewRequestById and claimCrewRequestReward against prototype keys without throwing', () => {
    const readyStats = makeStats({
      maxExtractedFloor: 15,
      lifetimeShardsExtracted: 500,
    });

    expect(getCrewRequestById('toString' as CrewRequestId)).toBeNull();
    expect(getCrewRequestById('constructor' as CrewRequestId)).toBeNull();
    expect(getCrewRequestById('__proto__' as CrewRequestId)).toBeNull();

    expect(claimCrewRequestReward('toString' as CrewRequestId, readyStats)).toBeNull();
    expect(claimCrewRequestReward('constructor' as CrewRequestId, readyStats)).toBeNull();
    expect(claimCrewRequestReward('valueOf' as CrewRequestId, readyStats)).toBeNull();
  });

  it('handles NaN and non-finite counters in fieldProgress safely without propagating NaN into state.current', () => {
    const nanStats = makeStats({
      maxExtractedFloor: 2,
      lifetimeShardsExtracted: 50,
      fieldProgress: {
        ...INITIAL_FIELD_PROGRESS,
        combatsWon: Number.NaN,
      },
    });

    const arisState = getCrewRequestState('DR_ARIS_THORNE', nanStats);
    expect(arisState.current).toBe(0);
    expect(Number.isNaN(arisState.current)).toBe(false);
    expect(arisState.isCompleted).toBe(false);
    expect(arisState.isClaimable).toBe(false);

    const infStats = makeStats({
      maxExtractedFloor: 2,
      lifetimeShardsExtracted: 50,
      fieldProgress: {
        ...INITIAL_FIELD_PROGRESS,
        combatsWon: Number.POSITIVE_INFINITY,
      },
    });
    const infState = getCrewRequestState('DR_ARIS_THORNE', infStats);
    expect(infState.current).toBe(0);
    expect(infState.isCompleted).toBe(false);
  });
});
