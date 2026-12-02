import { CrewRequestId, OnboardingCalloutId, PlayerStats, SectorMasteryMap } from '../types';
import {
  CradleStationId,
  CrewResidentId,
  getCrewResidentStatus,
  isStationUnlocked,
} from './cradleUnlocks';
import { getUpgradeCost, UpgradeType } from './dungeonLogic';
import { calculateGardenRestoration, MAX_EQUIPPED_CHIPS } from './loadoutChips';

export interface OnboardingCalloutDefinition {
  id: OnboardingCalloutId;
  label: string;
  text: string;
  accent: 'cyan' | 'magenta' | 'purple';
}

export const ONBOARDING_CALLOUTS: Record<OnboardingCalloutId, OnboardingCalloutDefinition> = {
  LOGIC_SHIELD: {
    id: 'LOGIC_SHIELD',
    label: 'Logic Shield',
    text: 'Crack every shield layer with Logic Checks first—then your Attacks deal 2× damage!',
    accent: 'cyan',
  },
  BLUE_CACHE: {
    id: 'BLUE_CACHE',
    label: 'Blue Cache',
    text: 'Solve the lock for +1 Hint Pack and Overclock. Misses zap -5 HP but keep the cache open.',
    accent: 'cyan',
  },
  NEURAL_SCAR: {
    id: 'NEURAL_SCAR',
    label: 'Neural Scar',
    text: 'Static slows your rig. Clear it for 50 Shards, or clear it free with 3 Logic Checks.',
    accent: 'magenta',
  },
  LOADOUT_CHIP: {
    id: 'LOADOUT_CHIP',
    label: 'Loadout Chips',
    text: 'Snap up to 2 unlocked chips into your rig before diving to customize your strategy.',
    accent: 'purple',
  },
};

export type CrewedResidentId = Exclude<CrewResidentId, 'CRADLE_SYS'>;
export type CrewedStationId = Exclude<CradleStationId, 'DIVE' | 'GUIDE'>;

export interface CrewRequestReward {
  shards: number;
  hintPacks: number;
}

export interface CrewRequestDefinition {
  id: CrewRequestId;
  residentId: CrewedResidentId;
  stationId: CrewedStationId;
  tier: 1 | 2 | 3 | 4;
  title: string;
  objective: string;
  target: number;
  rewards: CrewRequestReward;
  storyBeat: string;
  cradleUpgradeLabel: string;
  getProgress: (stats: PlayerStats) => number;
}

export interface CrewRequestState {
  residentId: CrewResidentId;
  residentArrived: boolean;
  activeRequest: CrewRequestDefinition | null;
  current: number;
  target: number;
  isCompleted: boolean;
  isClaimable: boolean;
  isAllDone: boolean;
  claimedCount: number;
  totalCount: number;
  storyBeat: string | null;
  cradleUpgradeLabel: string | null;
}

export interface StationAlertStatus {
  hasAlert: boolean;
  reason?: string;
}

function getTotalSectorMasterySolves(sectorMastery: SectorMasteryMap | undefined): number {
  if (!sectorMastery || typeof sectorMastery !== 'object') return 0;
  let total = 0;
  for (const entry of Object.values(sectorMastery)) {
    if (!entry) continue;
    total +=
      Math.max(0, Math.floor(entry.proceduralCorrect || 0)) +
      Math.max(0, Math.floor(entry.conceptualCorrect || 0));
  }
  return total;
}

export const CREW_REQUESTS: readonly CrewRequestDefinition[] = [
  // Dr. Aris Thorne -> UPGRADES (Workbench)
  {
    id: 'ARIS_1',
    residentId: 'DR_ARIS_THORNE',
    stationId: 'UPGRADES',
    tier: 1,
    title: 'Power Up the Rig',
    objective: 'Win 3 Sentinel battles during dives.',
    target: 3,
    rewards: { shards: 40, hintPacks: 1 },
    storyBeat:
      'Clean work, Diver. Those Shards stabilize the bench—keep your rig tuned and the static won’t stand a chance.',
    cradleUpgradeLabel: 'Workbench Calibrated',
    getProgress: (stats) =>
      Math.max(stats.fieldProgress?.combatsWon ?? 0, stats.maxExtractedFloor >= 5 ? 3 : 0),
  },
  {
    id: 'ARIS_2',
    residentId: 'DR_ARIS_THORNE',
    stationId: 'UPGRADES',
    tier: 2,
    title: 'Reinforce Your Frame',
    objective: 'Install 2 Workbench upgrades (HP, Focus, or Hint Packs).',
    target: 2,
    rewards: { shards: 60, hintPacks: 1 },
    storyBeat:
      'Solder’s dry and your link holds steady. A tougher rig buys you extra seconds when an Apex Sentinel strikes.',
    cradleUpgradeLabel: 'Bench Floodlights On',
    getProgress: (stats) => stats.upgrades.hp + stats.upgrades.fp + stats.upgrades.hints,
  },
  {
    id: 'ARIS_3',
    residentId: 'DR_ARIS_THORNE',
    stationId: 'UPGRADES',
    tier: 3,
    title: 'Clear the Static',
    objective: 'Clear 1 Neural Scar at the Neural Chair—or reach Floor 15.',
    target: 1,
    rewards: { shards: 90, hintPacks: 2 },
    storyBeat:
      'I spent years mapping Neural Scars in LOG_114. Seeing you shake off the static proves our anchor works.',
    cradleUpgradeLabel: 'Thorne Diagnostics Active',
    getProgress: (stats) =>
      (stats.fieldProgress?.scarsCleared ?? 0) >= 1 || stats.maxExtractedFloor >= 15 ? 1 : 0,
  },
  {
    id: 'ARIS_4',
    residentId: 'DR_ARIS_THORNE',
    stationId: 'UPGRADES',
    tier: 4,
    title: 'Deep-Strata Overhaul',
    objective: 'Install 8 total Workbench upgrades—or extract from Floor 75+.',
    target: 8,
    rewards: { shards: 160, hintPacks: 2 },
    storyBeat:
      'Your rig is running cooler than anything we ever built before The Sync. Floor 100 doesn’t stand a chance.',
    cradleUpgradeLabel: 'Root-Grade Rig Chassis',
    getProgress: (stats) =>
      stats.maxExtractedFloor >= 75
        ? Math.max(8, stats.upgrades.hp + stats.upgrades.fp + stats.upgrades.hints)
        : stats.upgrades.hp + stats.upgrades.fp + stats.upgrades.hints,
  },

  // DIVER_77 -> LORE (Archivist Terminal)
  {
    id: 'DIVER77_1',
    residentId: 'DIVER_77',
    stationId: 'LORE',
    tier: 1,
    title: 'Pull From the Static',
    objective: 'Decrypt 2 glowing green Data Logs during dives.',
    target: 2,
    rewards: { shards: 40, hintPacks: 1 },
    storyBeat:
      'Nice grab. Every green log you pull out is a memory the Archivist couldn’t wipe.',
    cradleUpgradeLabel: 'Archive Rack Bay 1 Lit',
    getProgress: (stats) => stats.unlockedLore.length,
  },
  {
    id: 'DIVER77_2',
    residentId: 'DIVER_77',
    stationId: 'LORE',
    tier: 2,
    title: 'Crack a Blue Cache',
    objective: 'Open 1 locked Blue Cache off the main dungeon path.',
    target: 1,
    rewards: { shards: 65, hintPacks: 1 },
    storyBeat:
      'You cracked a Blue Cache? Those off-path locks hold the cleanest old-world code in the grid.',
    cradleUpgradeLabel: 'Archive Tape Array Synced',
    getProgress: (stats) =>
      (stats.fieldProgress?.blueCachesOpened ?? 0) >= 1 ||
      stats.unlockedChips.includes('STRUCTURAL_SIGHT')
        ? 1
        : 0,
  },
  {
    id: 'DIVER77_3',
    residentId: 'DIVER_77',
    stationId: 'LORE',
    tier: 3,
    title: 'Trace Sector 4',
    objective: 'Decrypt 4 Data Logs—or extract from Floor 15+.',
    target: 4,
    rewards: { shards: 100, hintPacks: 2 },
    storyBeat:
      'Sector 4 wasn’t broken—someone locked it from inside to keep a secret safe. Keep digging, rookie.',
    cradleUpgradeLabel: 'Deep Signal Decoder Online',
    getProgress: (stats) =>
      stats.maxExtractedFloor >= 15
        ? Math.max(4, stats.unlockedLore.length)
        : stats.unlockedLore.length,
  },
  {
    id: 'DIVER77_4',
    residentId: 'DIVER_77',
    stationId: 'LORE',
    tier: 4,
    title: 'Decode the Deep Archive',
    objective: 'Decrypt 8 Data Logs—or extract from Floor 75+.',
    target: 8,
    rewards: { shards: 160, hintPacks: 2 },
    storyBeat:
      'Eight logs decrypted—and the deep blueprints finally line up. The master relay is waiting down at Floor 100.',
    cradleUpgradeLabel: 'Root Relay Transcripts Live',
    getProgress: (stats) =>
      stats.maxExtractedFloor >= 75
        ? Math.max(8, stats.unlockedLore.length)
        : stats.unlockedLore.length,
  },

  // COMBAT_ANALYST_V -> TRAINING (Combat Simulator)
  {
    id: 'ANALYST_1',
    residentId: 'COMBAT_ANALYST_V',
    stationId: 'TRAINING',
    tier: 1,
    title: 'Run Recon Drills',
    objective: 'Complete 1 Signal Sweep sprint in the Combat Simulator.',
    target: 1,
    rewards: { shards: 50, hintPacks: 1 },
    storyBeat:
      'Ten nodes cleared! Warm-up drills train your eye to spot Sentinel patterns before a single hit lands.',
    cradleUpgradeLabel: 'Sim Telemetry Online',
    getProgress: (stats) =>
      (stats.fieldProgress?.signalSweepsCompleted ?? 0) >= 1 ||
      stats.activeReconBuff !== null ||
      Object.keys(stats.archetypeStats).length > 0
        ? 1
        : 0,
  },
  {
    id: 'ANALYST_2',
    residentId: 'COMBAT_ANALYST_V',
    stationId: 'TRAINING',
    tier: 2,
    title: 'Shatter the Shields',
    objective: 'Break 3 Sentinel Logic Shields using Logic Checks.',
    target: 3,
    rewards: { shards: 75, hintPacks: 1 },
    storyBeat:
      'Good read! Sentinels shift their shields when you crack them, but Logic Checks break their rhythm every time.',
    cradleUpgradeLabel: 'Tactical Holoscreen Lit',
    getProgress: (stats) =>
      Math.max(stats.fieldProgress?.shieldBreaks ?? 0, stats.maxExtractedFloor >= 20 ? 3 : 0),
  },
  {
    id: 'ANALYST_3',
    residentId: 'COMBAT_ANALYST_V',
    stationId: 'TRAINING',
    tier: 3,
    title: 'Down the Gatekeepers',
    objective: 'Defeat 2 Sector Apex Bosses.',
    target: 2,
    rewards: { shards: 110, hintPacks: 2 },
    storyBeat:
      'Two Apex Sentinels down. You aren’t just surviving the grid anymore—you’re outsmarting its immune system.',
    cradleUpgradeLabel: 'Apex Sim Matrix Active',
    getProgress: (stats) =>
      Math.max(
        stats.fieldProgress?.apexDefeated ?? 0,
        Math.floor(Math.max(0, stats.maxExtractedFloor - 1) / 5)
      ),
  },
  {
    id: 'ANALYST_4',
    residentId: 'COMBAT_ANALYST_V',
    stationId: 'TRAINING',
    tier: 4,
    title: 'Breach the Deep Strata',
    objective: 'Defeat 12 Sector Apex Bosses—or extract from Floor 75+.',
    target: 12,
    rewards: { shards: 180, hintPacks: 2 },
    storyBeat:
      'Twelve Apex firewalls shattered—including triple-layer shields! You are officially ready for the Root Breach.',
    cradleUpgradeLabel: 'Capstone Tactical Array',
    getProgress: (stats) =>
      Math.max(
        stats.fieldProgress?.apexDefeated ?? 0,
        Math.floor(Math.max(0, stats.maxExtractedFloor - 1) / 5),
        stats.maxExtractedFloor >= 75 ? 12 : 0
      ),
  },

  // BOTANIST_AI_CORE -> GARDEN (The Green-Print)
  {
    id: 'BOTANIST_1',
    residentId: 'BOTANIST_AI_CORE',
    stationId: 'GARDEN',
    tier: 1,
    title: 'Feed the Roots',
    objective: 'Extract 150 lifetime Knowledge Shards back to the Cradle.',
    target: 150,
    rewards: { shards: 45, hintPacks: 1 },
    storyBeat:
      'Moisture levels rising. Every Shard you bring home feeds real green life inside these concrete walls.',
    cradleUpgradeLabel: 'First Moss Runners',
    getProgress: (stats) => stats.lifetimeShardsExtracted,
  },
  {
    id: 'BOTANIST_2',
    residentId: 'BOTANIST_AI_CORE',
    stationId: 'GARDEN',
    tier: 2,
    title: 'Sharpen Both Halves',
    objective: 'Solve 15 total Attack and Logic Check challenges in dives.',
    target: 15,
    rewards: { shards: 75, hintPacks: 1 },
    storyBeat:
      'Fast math and sharp logic keep your mind anchored. Look at the tiles—new shoots are reaching the walkway.',
    cradleUpgradeLabel: 'Green-Print Ferns Sprouted',
    getProgress: (stats) => getTotalSectorMasterySolves(stats.sectorMastery),
  },
  {
    id: 'BOTANIST_3',
    residentId: 'BOTANIST_AI_CORE',
    stationId: 'GARDEN',
    tier: 3,
    title: 'Awaken the Canopy',
    objective: 'Reach 40% Green-Print restoration.',
    target: 40,
    rewards: { shards: 120, hintPacks: 2 },
    storyBeat:
      'Forty percent restored! Even through the periscope, green leaves are pushing up through the quiet city outside.',
    cradleUpgradeLabel: 'Bioluminescent Canopy',
    getProgress: (stats) =>
      calculateGardenRestoration(stats.lifetimeShardsExtracted, stats.sectorMastery),
  },
  {
    id: 'BOTANIST_4',
    residentId: 'BOTANIST_AI_CORE',
    stationId: 'GARDEN',
    tier: 4,
    title: 'Full Canopy Bloom',
    objective: 'Reach 80% Green-Print restoration.',
    target: 80,
    rewards: { shards: 200, hintPacks: 2 },
    storyBeat:
      'Eighty percent restored! The Cradle is blooming from wall to wall—a living beacon ready to welcome everyone back.',
    cradleUpgradeLabel: 'Living Sanctuary Bloom',
    getProgress: (stats) =>
      calculateGardenRestoration(stats.lifetimeShardsExtracted, stats.sectorMastery),
  },
] as const;

const CREW_REQUEST_MAP: Record<CrewRequestId, CrewRequestDefinition> = CREW_REQUESTS.reduce(
  (acc, req) => {
    acc[req.id] = req;
    return acc;
  },
  {} as Record<CrewRequestId, CrewRequestDefinition>
);

export function getCrewRequestById(requestId: CrewRequestId): CrewRequestDefinition | null {
  return Object.hasOwn(CREW_REQUEST_MAP, requestId) ? CREW_REQUEST_MAP[requestId] : null;
}

export function getCrewRequestsForResident(residentId: CrewResidentId): CrewRequestDefinition[] {
  return CREW_REQUESTS.filter((req) => req.residentId === residentId);
}

export function getCrewRequestState(
  residentId: CrewResidentId,
  stats: PlayerStats
): CrewRequestState {
  const resident = getCrewResidentStatus(residentId, stats);
  const chain = getCrewRequestsForResident(residentId);
  const claimedSet = new Set(stats.claimedCrewRequests ?? []);
  const claimedRequests = chain.filter((req) => claimedSet.has(req.id));
  const activeRequest = chain.find((req) => !claimedSet.has(req.id)) ?? null;
  const lastClaimed = claimedRequests[claimedRequests.length - 1] ?? null;

  if (!activeRequest) {
    return {
      residentId,
      residentArrived: resident.arrived,
      activeRequest: null,
      current: chain.length,
      target: chain.length,
      isCompleted: chain.length > 0,
      isClaimable: false,
      isAllDone: chain.length > 0,
      claimedCount: claimedRequests.length,
      totalCount: chain.length,
      storyBeat: lastClaimed?.storyBeat ?? null,
      cradleUpgradeLabel: lastClaimed?.cradleUpgradeLabel ?? null,
    };
  }

  const progressValue = activeRequest.getProgress(stats);
  const rawProgress = Number.isFinite(progressValue) ? Math.max(0, Math.floor(progressValue)) : 0;
  const current = Math.min(activeRequest.target, rawProgress);
  const isCompleted = rawProgress >= activeRequest.target;
  const isClaimable = resident.arrived && isCompleted && !claimedSet.has(activeRequest.id);

  return {
    residentId,
    residentArrived: resident.arrived,
    activeRequest,
    current,
    target: activeRequest.target,
    isCompleted,
    isClaimable,
    isAllDone: false,
    claimedCount: claimedRequests.length,
    totalCount: chain.length,
    storyBeat: lastClaimed?.storyBeat ?? null,
    cradleUpgradeLabel: lastClaimed?.cradleUpgradeLabel ?? null,
  };
}

export function getAllCrewRequestStates(
  stats: PlayerStats
): Record<CrewedResidentId, CrewRequestState> {
  return {
    DR_ARIS_THORNE: getCrewRequestState('DR_ARIS_THORNE', stats),
    DIVER_77: getCrewRequestState('DIVER_77', stats),
    COMBAT_ANALYST_V: getCrewRequestState('COMBAT_ANALYST_V', stats),
    BOTANIST_AI_CORE: getCrewRequestState('BOTANIST_AI_CORE', stats),
  };
}

export function claimCrewRequestReward(
  requestId: CrewRequestId,
  stats: PlayerStats
): PlayerStats | null {
  const req = getCrewRequestById(requestId);
  if (!req) return null;

  const existingClaimed = stats.claimedCrewRequests ?? [];
  if (existingClaimed.includes(requestId)) {
    return null;
  }

  const state = getCrewRequestState(req.residentId, stats);
  if (
    !state.residentArrived ||
    !state.activeRequest ||
    state.activeRequest.id !== requestId ||
    !state.isCompleted ||
    !state.isClaimable
  ) {
    return null;
  }

  return {
    ...stats,
    knowledge: stats.knowledge + req.rewards.shards,
    hintPacks: stats.hintPacks + req.rewards.hintPacks,
    claimedCrewRequests: [...existingClaimed, req.id],
  };
}

function hasAffordableWorkbenchUpgrade(stats: PlayerStats): boolean {
  const types: UpgradeType[] = ['hp', 'fp', 'hints'];
  return types.some((type) => {
    const cost = getUpgradeCost(type, stats.upgrades[type]);
    return cost !== null && stats.knowledge >= cost;
  });
}

export function getStationAlerts(
  stats: PlayerStats
): Record<CradleStationId, StationAlertStatus> {
  const alerts: Record<CradleStationId, StationAlertStatus> = {
    DIVE: { hasAlert: false },
    UPGRADES: { hasAlert: false },
    LORE: { hasAlert: false },
    TRAINING: { hasAlert: false },
    GARDEN: { hasAlert: false },
    GUIDE: { hasAlert: false },
  };

  if (isStationUnlocked('UPGRADES', stats)) {
    if (getCrewRequestState('DR_ARIS_THORNE', stats).isClaimable) {
      alerts.UPGRADES = { hasAlert: true, reason: 'Crew Request Ready' };
    } else if (hasAffordableWorkbenchUpgrade(stats)) {
      alerts.UPGRADES = { hasAlert: true, reason: 'Upgrade Affordable' };
    }
  }

  if (isStationUnlocked('LORE', stats)) {
    if (getCrewRequestState('DIVER_77', stats).isClaimable) {
      alerts.LORE = { hasAlert: true, reason: 'Crew Request Ready' };
    }
  }

  if (isStationUnlocked('TRAINING', stats)) {
    if (getCrewRequestState('COMBAT_ANALYST_V', stats).isClaimable) {
      alerts.TRAINING = { hasAlert: true, reason: 'Crew Request Ready' };
    } else if (stats.reconRewardAvailable && !stats.activeReconBuff) {
      alerts.TRAINING = { hasAlert: true, reason: 'Signal Sweep Ready' };
    }
  }

  if (isStationUnlocked('GARDEN', stats)) {
    if (getCrewRequestState('BOTANIST_AI_CORE', stats).isClaimable) {
      alerts.GARDEN = { hasAlert: true, reason: 'Crew Request Ready' };
    }
  }

  if (isStationUnlocked('DIVE', stats)) {
    if (stats.neuralScars.length > 0) {
      alerts.DIVE = { hasAlert: true, reason: 'Neural Scar Active' };
    } else if (
      stats.unlockedChips.length > stats.equippedChips.length &&
      stats.equippedChips.length < MAX_EQUIPPED_CHIPS
    ) {
      alerts.DIVE = { hasAlert: true, reason: 'Loadout Chip Ready' };
    }
  }

  return alerts;
}
