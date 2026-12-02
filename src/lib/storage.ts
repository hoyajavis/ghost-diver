import {
  AnonymizedCacheExport,
  AnonymizedCacheProfile,
  AnonymizedPlayerTelemetry,
  ArchetypeAccuracyMap,
  ConceptScheduleMap,
  ConceptualArchetype,
  CrewRequestId,
  FieldProgressStats,
  LeitnerBox,
  NeuralChipId,
  OnboardingCalloutId,
  PlayerStats,
  ProblemMetricSummary,
  ReconBuffType,
  SaveSlot,
  SectorMasteryMap,
  UpgradeLevels,
} from '../types';
import {
  MAX_LEITNER_BOX,
  parseConceptKey,
  summarizeConceptBoxDistribution,
} from './conceptSpacedRep';
import { clampFloor } from './dungeonLogic';
import { MAX_EQUIPPED_CHIPS, NEURAL_CHIP_IDS } from './loadoutChips';

export const SAVE_SCHEMA_VERSION = 7;

const SLOT_IDS = [1, 2, 3] as const;
const SAVE_KEY_PREFIX = 'ghost_diver_save_';
const LEGACY_SAVE_KEY_PREFIX = 'extraction_academy_save_';
const ANON_ID_KEY = 'ghost_diver_anon_id';
const TELEMETRY_KEY = 'ghost_diver_telemetry_v1';
const MAX_SOLVE_SAMPLES = 50;
import { isValidTierKey } from './tierBounds';

const MAX_SOLVE_MS = 300_000;
const TIER_VARIANT_KEY_REGEX = /^\d{1,2}-\d{1,2}$/;
const ARCHETYPE_KEY_REGEX = /^[A-Z0-9_-]{1,32}$/;

const VALID_RECON_BUFFS = new Set<ReconBuffType>([
  'START_FP_20',
  'SHARD_BONUS_15',
  'FREE_SHIELD',
]);

export const VALID_CONCEPTUAL_ARCHETYPES = new Set<ConceptualArchetype>([
  'MAGNITUDE_ESTIMATION',
  'BENCHMARK_COMPARE',
  'SPOT_THE_GLITCH',
  'FIRST_STEP_STRATEGY',
  'SIGN_PREDICTION',
  'EQUIVALENCE_STRUCTURE',
  'VISUAL_QUADRANT',
  'EFFECT_OF_CHANGE',
]);

export const VALID_NEURAL_CHIPS = new Set<NeuralChipId>(NEURAL_CHIP_IDS);

export const CREW_REQUEST_IDS: readonly CrewRequestId[] = [
  'ARIS_1',
  'ARIS_2',
  'ARIS_3',
  'ARIS_4',
  'DIVER77_1',
  'DIVER77_2',
  'DIVER77_3',
  'DIVER77_4',
  'ANALYST_1',
  'ANALYST_2',
  'ANALYST_3',
  'ANALYST_4',
  'BOTANIST_1',
  'BOTANIST_2',
  'BOTANIST_3',
  'BOTANIST_4',
] as const;

export const ONBOARDING_CALLOUT_IDS: readonly OnboardingCalloutId[] = [
  'LOGIC_SHIELD',
  'BLUE_CACHE',
  'NEURAL_SCAR',
  'LOADOUT_CHIP',
] as const;

export const VALID_CREW_REQUEST_IDS = new Set<CrewRequestId>(CREW_REQUEST_IDS);
export const VALID_ONBOARDING_CALLOUT_IDS = new Set<OnboardingCalloutId>(ONBOARDING_CALLOUT_IDS);

export const INITIAL_FIELD_PROGRESS: FieldProgressStats = {
  divesCompleted: 0,
  combatsWon: 0,
  apexDefeated: 0,
  shieldBreaks: 0,
  blueCachesOpened: 0,
  scarsCleared: 0,
  signalSweepsCompleted: 0,
};

export interface PersistedSaveData {
  schemaVersion: number;
  anonymousId: string;
  updatedAtDay: string;
  knowledge: number;
  hintPacks: number;
  neuralScars: string[];
  maxExtractedFloor: number;
  upgrades: UpgradeLevels;
  unlockedLore: string[];
  encounteredTiers: string[];
  unlockedDemos: string[];
  activeReconBuff: ReconBuffType | null;
  reconRewardAvailable: boolean;
  archetypeStats: ArchetypeAccuracyMap;
  conceptSchedule: ConceptScheduleMap;
  conceptStepCounter: number;
  unlockedChips: NeuralChipId[];
  equippedChips: NeuralChipId[];
  sectorMastery: SectorMasteryMap;
  lifetimeShardsExtracted: number;
  fieldProgress: FieldProgressStats;
  claimedCrewRequests: CrewRequestId[];
  seenOnboardingCallouts: OnboardingCalloutId[];
  floor60ApexCleared: boolean;
  wakeUpBroadcastSeen: boolean;
  floor100ApexCleared: boolean;
  rootBreachBroadcastSeen: boolean;
}

export const INITIAL_STATS: PlayerStats = {
  hp: 100,
  maxHp: 100,
  fp: 100,
  maxFp: 100,
  knowledge: 0,
  hintPacks: 0,
  runKnowledge: 0,
  runHintPacks: 0,
  runBuffs: [],
  neuralScars: [],
  maxExtractedFloor: 1,
  upgrades: {
    hp: 0,
    fp: 0,
    hints: 0,
  },
  unlockedLore: [],
  encounteredTiers: [],
  unlockedDemos: [],
  activeReconBuff: null,
  reconRewardAvailable: true,
  archetypeStats: {},
  conceptSchedule: {},
  conceptStepCounter: 0,
  unlockedChips: [],
  equippedChips: [],
  sectorMastery: {},
  lifetimeShardsExtracted: 0,
  fieldProgress: { ...INITIAL_FIELD_PROGRESS },
  claimedCrewRequests: [],
  seenOnboardingCallouts: [],
  floor60ApexCleared: false,
  wakeUpBroadcastSeen: false,
  floor100ApexCleared: false,
  rootBreachBroadcastSeen: false,
};

export const INITIAL_TELEMETRY: AnonymizedPlayerTelemetry = {
  totalDives: 0,
  totalExtractions: 0,
  totalDefeats: 0,
  totalCombatsWon: 0,
  totalKnowledgeExtracted: 0,
  byTierVariant: {},
  byArchetype: {},
};

const memoryFallback = new Map<string, string>();

function getBrowserLocalStorage(): Storage | null {
  try {
    if (typeof globalThis === 'undefined' || !('localStorage' in globalThis)) {
      return null;
    }
    const storage = globalThis.localStorage;
    if (!storage) return null;
    const probeKey = '__ghost_diver_cache_probe__';
    storage.setItem(probeKey, '1');
    storage.removeItem(probeKey);
    return storage;
  } catch {
    return null;
  }
}

export function getStorageMode(): 'localStorage' | 'memory' {
  return getBrowserLocalStorage() ? 'localStorage' : 'memory';
}

function safeGetItem(key: string): string | null {
  const storage = getBrowserLocalStorage();
  if (storage) {
    try {
      return storage.getItem(key);
    } catch {
      return memoryFallback.get(key) ?? null;
    }
  }
  return memoryFallback.get(key) ?? null;
}

function safeSetItem(key: string, value: string): void {
  const storage = getBrowserLocalStorage();
  if (storage) {
    try {
      storage.setItem(key, value);
      return;
    } catch {
      // Fall back to in-memory cache if quota is exceeded or blocked
    }
  }
  memoryFallback.set(key, value);
}

function safeRemoveItem(key: string): void {
  const storage = getBrowserLocalStorage();
  if (storage) {
    try {
      storage.removeItem(key);
    } catch {
      // Ignore storage removal errors and still clear memory fallback
    }
  }
  memoryFallback.delete(key);
}

function getCoarseUtcDay(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

function isValidAnonymousId(value: string | null): value is string {
  return typeof value === 'string' && /^gd-[a-f0-9]{8}-[a-f0-9]{4}$/.test(value);
}

export function generateAnonymousId(): string {
  try {
    if (typeof globalThis.crypto?.randomUUID === 'function') {
      const raw = globalThis.crypto.randomUUID().replace(/-/g, '').toLowerCase();
      return `gd-${raw.slice(0, 8)}-${raw.slice(8, 12)}`;
    }
    if (typeof globalThis.crypto?.getRandomValues === 'function') {
      const bytes = new Uint8Array(6);
      globalThis.crypto.getRandomValues(bytes);
      const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
      return `gd-${hex.slice(0, 8)}-${hex.slice(8, 12)}`;
    }
  } catch {
    // Fall through to Math.random fallback
  }

  const partA = Math.floor(Math.random() * 0xffffffff)
    .toString(16)
    .padStart(8, '0');
  const partB = Math.floor(Math.random() * 0xffff)
    .toString(16)
    .padStart(4, '0');
  return `gd-${partA}-${partB}`;
}

export function getOrCreateAnonymousId(): string {
  const existing = safeGetItem(ANON_ID_KEY);
  if (isValidAnonymousId(existing)) {
    return existing;
  }
  const created = generateAnonymousId();
  safeSetItem(ANON_ID_KEY, created);
  return created;
}

export function rotateAnonymousId(): string {
  const nextId = generateAnonymousId();
  safeSetItem(ANON_ID_KEY, nextId);

  // Re-tag existing cached save slots with the rotated anonymous ID
  for (const id of SLOT_IDS) {
    const raw = safeGetItem(`${SAVE_KEY_PREFIX}${id}`);
    if (!raw) continue;
    try {
      const hydrated = hydrateSaveData(JSON.parse(raw));
      if (hydrated) {
        safeSetItem(`${SAVE_KEY_PREFIX}${id}`, JSON.stringify(toPersistedSaveData(hydrated, nextId)));
      }
    } catch {
      // Ignore malformed slots during ID rotation
    }
  }

  return nextId;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toNonNegativeInt(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.floor(value));
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string');
}

function migrateVariantList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const migrated = value.flatMap((entry) => {
    if (typeof entry === 'number' && Number.isFinite(entry)) {
      return [`${entry}-1`, `${entry}-2`];
    }
    if (typeof entry === 'string' && entry.trim().length > 0) {
      return [entry];
    }
    return [];
  });
  return Array.from(new Set(migrated));
}

function sanitizeReconBuff(value: unknown): ReconBuffType | null {
  if (typeof value === 'string' && VALID_RECON_BUFFS.has(value as ReconBuffType)) {
    return value as ReconBuffType;
  }
  return null;
}

function sanitizeArchetypeStats(raw: unknown): ArchetypeAccuracyMap {
  if (!isRecord(raw)) return {};
  const result: ArchetypeAccuracyMap = {};
  for (const [key, value] of Object.entries(raw)) {
    if (!VALID_CONCEPTUAL_ARCHETYPES.has(key as ConceptualArchetype)) continue;
    if (!isRecord(value)) continue;
    const attempts = toNonNegativeInt(value.attempts, 0);
    if (attempts === 0) continue;
    const correct = Math.min(attempts, toNonNegativeInt(value.correct, 0));
    result[key as ConceptualArchetype] = { attempts, correct };
  }
  return result;
}

export function sanitizeConceptSchedule(raw: unknown): ConceptScheduleMap {
  if (!isRecord(raw)) return {};
  const result: ConceptScheduleMap = {};
  for (const [key, value] of Object.entries(raw)) {
    const parsed = parseConceptKey(key, VALID_CONCEPTUAL_ARCHETYPES);
    if (!parsed) continue;
    if (!isRecord(value)) continue;
    const lastResult = value.lastResult;
    if (lastResult !== 'PASS' && lastResult !== 'MISS') continue;
    const box = Math.min(MAX_LEITNER_BOX, toNonNegativeInt(value.box, 0)) as LeitnerBox;
    const nextDueStep = toNonNegativeInt(value.nextDueStep, 0);
    result[`${parsed.tier}:${parsed.archetype}`] = {
      box,
      nextDueStep,
      lastResult,
    };
  }
  return result;
}

export function sanitizeUnlockedChips(raw: unknown): NeuralChipId[] {
  return Array.from(
    new Set(
      toStringArray(raw).filter((id): id is NeuralChipId =>
        VALID_NEURAL_CHIPS.has(id as NeuralChipId)
      )
    )
  );
}

export function sanitizeEquippedChips(
  raw: unknown,
  unlockedChips: readonly NeuralChipId[]
): NeuralChipId[] {
  const unlockedSet = new Set<NeuralChipId>(unlockedChips);
  return Array.from(
    new Set(
      toStringArray(raw).filter(
        (id): id is NeuralChipId =>
          VALID_NEURAL_CHIPS.has(id as NeuralChipId) && unlockedSet.has(id as NeuralChipId)
      )
    )
  ).slice(0, MAX_EQUIPPED_CHIPS);
}

export function sanitizeSectorMastery(raw: unknown): SectorMasteryMap {
  if (!isRecord(raw)) return {};
  const result: SectorMasteryMap = {};
  for (const [key, value] of Object.entries(raw)) {
    if (!isValidTierKey(key)) continue;
    if (!isRecord(value)) continue;
    const proceduralCorrect = toNonNegativeInt(value.proceduralCorrect, 0);
    const conceptualCorrect = toNonNegativeInt(value.conceptualCorrect, 0);
    if (proceduralCorrect === 0 && conceptualCorrect === 0) continue;
    result[Number(key)] = { proceduralCorrect, conceptualCorrect };
  }
  return result;
}

export function sanitizeFieldProgress(raw: unknown): FieldProgressStats {
  if (!isRecord(raw)) {
    return { ...INITIAL_FIELD_PROGRESS };
  }
  return {
    divesCompleted: toNonNegativeInt(raw.divesCompleted, 0),
    combatsWon: toNonNegativeInt(raw.combatsWon, 0),
    apexDefeated: toNonNegativeInt(raw.apexDefeated, 0),
    shieldBreaks: toNonNegativeInt(raw.shieldBreaks, 0),
    blueCachesOpened: toNonNegativeInt(raw.blueCachesOpened, 0),
    scarsCleared: toNonNegativeInt(raw.scarsCleared, 0),
    signalSweepsCompleted: toNonNegativeInt(raw.signalSweepsCompleted, 0),
  };
}

export function sanitizeCrewRequestIds(raw: unknown): CrewRequestId[] {
  return Array.from(
    new Set(
      toStringArray(raw).filter((id): id is CrewRequestId =>
        VALID_CREW_REQUEST_IDS.has(id as CrewRequestId)
      )
    )
  );
}

export function sanitizeOnboardingCalloutIds(raw: unknown): OnboardingCalloutId[] {
  return Array.from(
    new Set(
      toStringArray(raw).filter((id): id is OnboardingCalloutId =>
        VALID_ONBOARDING_CALLOUT_IDS.has(id as OnboardingCalloutId)
      )
    )
  );
}

function estimateLegacyUpgradeSpend(upgrades: UpgradeLevels): number {
  const triangularSpend = (level: number): number => {
    const safe = toNonNegativeInt(level, 0);
    return ((safe * (safe + 1)) / 2) * 100;
  };
  return (
    triangularSpend(upgrades.hp) +
    triangularSpend(upgrades.fp) +
    triangularSpend(upgrades.hints)
  );
}

export function hydrateSaveData(raw: unknown): PlayerStats | null {
  if (!isRecord(raw)) return null;

  const rawUpgrades = isRecord(raw.upgrades) ? raw.upgrades : {};
  const upgrades: UpgradeLevels = {
    hp: toNonNegativeInt(rawUpgrades.hp, 0),
    fp: toNonNegativeInt(rawUpgrades.fp, 0),
    hints: toNonNegativeInt(rawUpgrades.hints, 0),
  };

  const maxHp = 100 + upgrades.hp * 20;
  const maxFp = 100 + upgrades.fp * 20;
  const knowledge = toNonNegativeInt(raw.knowledge, 0);
  const unlockedDemos = migrateVariantList(raw.unlockedDemos);
  const unlockedChips = sanitizeUnlockedChips(raw.unlockedChips);
  const equippedChips = sanitizeEquippedChips(raw.equippedChips, unlockedChips);
  const sectorMastery = sanitizeSectorMastery(raw.sectorMastery);
  const fieldProgress = sanitizeFieldProgress(raw.fieldProgress);
  const claimedCrewRequests = sanitizeCrewRequestIds(raw.claimedCrewRequests);
  const seenOnboardingCallouts = sanitizeOnboardingCalloutIds(raw.seenOnboardingCallouts);
  const floor60ApexCleared =
    typeof raw.floor60ApexCleared === 'boolean' ? raw.floor60ApexCleared : false;
  const wakeUpBroadcastSeen =
    typeof raw.wakeUpBroadcastSeen === 'boolean' ? raw.wakeUpBroadcastSeen : false;
  const floor100ApexCleared =
    typeof raw.floor100ApexCleared === 'boolean' ? raw.floor100ApexCleared : false;
  const rootBreachBroadcastSeen =
    typeof raw.rootBreachBroadcastSeen === 'boolean' ? raw.rootBreachBroadcastSeen : false;
  const lifetimeShardsExtracted =
    typeof raw.lifetimeShardsExtracted === 'number' &&
    Number.isFinite(raw.lifetimeShardsExtracted)
      ? toNonNegativeInt(raw.lifetimeShardsExtracted, 0)
      : toNonNegativeInt(
          knowledge + estimateLegacyUpgradeSpend(upgrades) + unlockedDemos.length * 100,
          0
        );

  return {
    ...INITIAL_STATS,
    knowledge,
    hintPacks: toNonNegativeInt(raw.hintPacks, 0),
    neuralScars: Array.from(new Set(toStringArray(raw.neuralScars))),
    maxExtractedFloor: clampFloor(toNonNegativeInt(raw.maxExtractedFloor, 1)),
    upgrades,
    unlockedLore: Array.from(new Set(toStringArray(raw.unlockedLore))),
    encounteredTiers: migrateVariantList(raw.encounteredTiers),
    unlockedDemos,
    activeReconBuff: sanitizeReconBuff(raw.activeReconBuff),
    reconRewardAvailable:
      typeof raw.reconRewardAvailable === 'boolean' ? raw.reconRewardAvailable : true,
    archetypeStats: sanitizeArchetypeStats(raw.archetypeStats),
    conceptSchedule: sanitizeConceptSchedule(raw.conceptSchedule),
    conceptStepCounter: toNonNegativeInt(raw.conceptStepCounter, 0),
    unlockedChips,
    equippedChips,
    sectorMastery,
    lifetimeShardsExtracted,
    fieldProgress,
    claimedCrewRequests,
    seenOnboardingCallouts,
    floor60ApexCleared,
    wakeUpBroadcastSeen,
    floor100ApexCleared,
    rootBreachBroadcastSeen,
    maxHp,
    maxFp,
    hp: maxHp,
    fp: maxFp,
  };
}

/**
 * Strictly allow-lists gameplay fields and attaches only a pseudonymous local ID
 * and coarse UTC day bucket so no PII can ever be written to browser storage.
 */
export function toPersistedSaveData(
  stats: PlayerStats,
  anonymousId: string = getOrCreateAnonymousId()
): PersistedSaveData {
  const unlockedChips = sanitizeUnlockedChips(stats.unlockedChips);
  const equippedChips = sanitizeEquippedChips(stats.equippedChips, unlockedChips);

  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    anonymousId,
    updatedAtDay: getCoarseUtcDay(),
    knowledge: toNonNegativeInt(stats.knowledge, 0),
    hintPacks: toNonNegativeInt(stats.hintPacks, 0),
    neuralScars: Array.from(new Set(toStringArray(stats.neuralScars))),
    maxExtractedFloor: clampFloor(toNonNegativeInt(stats.maxExtractedFloor, 1)),
    upgrades: {
      hp: toNonNegativeInt(stats.upgrades?.hp, 0),
      fp: toNonNegativeInt(stats.upgrades?.fp, 0),
      hints: toNonNegativeInt(stats.upgrades?.hints, 0),
    },
    unlockedLore: Array.from(new Set(toStringArray(stats.unlockedLore))),
    encounteredTiers: Array.from(new Set(toStringArray(stats.encounteredTiers))),
    unlockedDemos: Array.from(new Set(toStringArray(stats.unlockedDemos))),
    activeReconBuff: sanitizeReconBuff(stats.activeReconBuff),
    reconRewardAvailable:
      typeof stats.reconRewardAvailable === 'boolean' ? stats.reconRewardAvailable : true,
    archetypeStats: sanitizeArchetypeStats(stats.archetypeStats),
    conceptSchedule: sanitizeConceptSchedule(stats.conceptSchedule),
    conceptStepCounter: toNonNegativeInt(stats.conceptStepCounter, 0),
    unlockedChips,
    equippedChips,
    sectorMastery: sanitizeSectorMastery(stats.sectorMastery),
    lifetimeShardsExtracted: toNonNegativeInt(stats.lifetimeShardsExtracted, 0),
    fieldProgress: sanitizeFieldProgress(stats.fieldProgress),
    claimedCrewRequests: sanitizeCrewRequestIds(stats.claimedCrewRequests),
    seenOnboardingCallouts: sanitizeOnboardingCalloutIds(stats.seenOnboardingCallouts),
    floor60ApexCleared:
      typeof stats.floor60ApexCleared === 'boolean' ? stats.floor60ApexCleared : false,
    wakeUpBroadcastSeen:
      typeof stats.wakeUpBroadcastSeen === 'boolean' ? stats.wakeUpBroadcastSeen : false,
    floor100ApexCleared:
      typeof stats.floor100ApexCleared === 'boolean' ? stats.floor100ApexCleared : false,
    rootBreachBroadcastSeen:
      typeof stats.rootBreachBroadcastSeen === 'boolean' ? stats.rootBreachBroadcastSeen : false,
  };
}

export function loadSlots(): SaveSlot[] {
  const anonymousId = getOrCreateAnonymousId();

  return SLOT_IDS.map((id) => {
    const primaryKey = `${SAVE_KEY_PREFIX}${id}`;
    const legacyKey = `${LEGACY_SAVE_KEY_PREFIX}${id}`;
    const saved = safeGetItem(primaryKey);

    if (saved) {
      try {
        const parsed: unknown = JSON.parse(saved);
        return { id, stats: hydrateSaveData(parsed) };
      } catch (e) {
        console.error(`Failed to load slot ${id}`, e);
        return { id, stats: null };
      }
    }

    // Transparently migrate legacy localStorage saves into anonymized local cache
    const legacySaved = safeGetItem(legacyKey);
    if (legacySaved) {
      try {
        const parsed: unknown = JSON.parse(legacySaved);
        const hydrated = hydrateSaveData(parsed);
        if (hydrated) {
          safeSetItem(primaryKey, JSON.stringify(toPersistedSaveData(hydrated, anonymousId)));
          safeRemoveItem(legacyKey);
          return { id, stats: hydrated };
        }
      } catch (e) {
        console.error(`Failed to migrate legacy slot ${id}`, e);
      }
    }

    return { id, stats: null };
  });
}

export function saveSlot(id: number, stats: PlayerStats): void {
  const saveData = toPersistedSaveData(stats);
  safeSetItem(`${SAVE_KEY_PREFIX}${id}`, JSON.stringify(saveData));
}

export function deleteSlot(id: number): void {
  safeRemoveItem(`${SAVE_KEY_PREFIX}${id}`);
  safeRemoveItem(`${LEGACY_SAVE_KEY_PREFIX}${id}`);
}

export function computeMedian(samples: number[]): number {
  const valid = samples.filter((n) => typeof n === 'number' && Number.isFinite(n));
  if (valid.length === 0) return 0;
  const sorted = [...valid].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return Math.round(sorted[mid]);
  }
  return Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

function clampSolveMs(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return Math.min(MAX_SOLVE_MS, Math.max(0, Math.round(value)));
}

function sanitizeProblemMetricSummary(raw: unknown): ProblemMetricSummary | null {
  if (!isRecord(raw)) return null;
  const attempts = toNonNegativeInt(raw.attempts, 0);
  const firstTryCorrect = Math.min(attempts, toNonNegativeInt(raw.firstTryCorrect, 0));
  const rawSamples = Array.isArray(raw.solveMsSamples) ? raw.solveMsSamples : [];
  const solveMsSamples = rawSamples
    .filter((n): n is number => typeof n === 'number' && Number.isFinite(n))
    .map((n) => clampSolveMs(n))
    .slice(-MAX_SOLVE_SAMPLES);

  const firstTryAccuracy = attempts > 0 ? Number((firstTryCorrect / attempts).toFixed(4)) : 0;
  const medianSolveMs = computeMedian(solveMsSamples);

  return {
    attempts,
    firstTryCorrect,
    firstTryAccuracy,
    medianSolveMs,
    solveMsSamples,
  };
}

function sanitizeMetricMap(
  raw: unknown,
  keyRegex: RegExp
): Record<string, ProblemMetricSummary> {
  if (!isRecord(raw)) return {};
  const result: Record<string, ProblemMetricSummary> = {};
  for (const [key, val] of Object.entries(raw)) {
    if (!keyRegex.test(key)) continue;
    const summary = sanitizeProblemMetricSummary(val);
    if (summary) {
      result[key] = summary;
    }
  }
  return result;
}

function createEmptyTelemetry(): AnonymizedPlayerTelemetry {
  return {
    ...INITIAL_TELEMETRY,
    byTierVariant: {},
    byArchetype: {},
  };
}

export function loadTelemetry(): AnonymizedPlayerTelemetry {
  const saved = safeGetItem(TELEMETRY_KEY);
  if (!saved) return createEmptyTelemetry();

  try {
    const parsed: unknown = JSON.parse(saved);
    if (!isRecord(parsed)) return createEmptyTelemetry();
    return {
      totalDives: toNonNegativeInt(parsed.totalDives, 0),
      totalExtractions: toNonNegativeInt(parsed.totalExtractions, 0),
      totalDefeats: toNonNegativeInt(parsed.totalDefeats, 0),
      totalCombatsWon: toNonNegativeInt(parsed.totalCombatsWon, 0),
      totalKnowledgeExtracted: toNonNegativeInt(parsed.totalKnowledgeExtracted, 0),
      byTierVariant: sanitizeMetricMap(parsed.byTierVariant, TIER_VARIANT_KEY_REGEX),
      byArchetype: sanitizeMetricMap(parsed.byArchetype, ARCHETYPE_KEY_REGEX),
    };
  } catch {
    return createEmptyTelemetry();
  }
}

export type TelemetryEventType = 'DIVE_STARTED' | 'EXTRACTION' | 'DEFEAT' | 'COMBAT_WON';

export function recordTelemetryEvent(
  event: TelemetryEventType,
  knowledgeAmount: number = 0
): AnonymizedPlayerTelemetry {
  const current = loadTelemetry();
  const next: AnonymizedPlayerTelemetry = {
    ...current,
    byTierVariant: { ...current.byTierVariant },
    byArchetype: { ...current.byArchetype },
  };

  switch (event) {
    case 'DIVE_STARTED':
      next.totalDives += 1;
      break;
    case 'EXTRACTION':
      next.totalExtractions += 1;
      next.totalKnowledgeExtracted += toNonNegativeInt(knowledgeAmount, 0);
      break;
    case 'DEFEAT':
      next.totalDefeats += 1;
      break;
    case 'COMBAT_WON':
      next.totalCombatsWon += 1;
      break;
  }

  safeSetItem(TELEMETRY_KEY, JSON.stringify(next));
  return next;
}

function updateMetricBucket(
  existing: ProblemMetricSummary | undefined,
  solveMs: number,
  firstTryCorrect: boolean
): ProblemMetricSummary {
  const attempts = (existing?.attempts ?? 0) + 1;
  const firstTryCount = (existing?.firstTryCorrect ?? 0) + (firstTryCorrect ? 1 : 0);
  const solveMsSamples = [...(existing?.solveMsSamples ?? []), solveMs].slice(-MAX_SOLVE_SAMPLES);
  const firstTryAccuracy = Number((firstTryCount / attempts).toFixed(4));
  const medianSolveMs = computeMedian(solveMsSamples);

  return {
    attempts,
    firstTryCorrect: firstTryCount,
    firstTryAccuracy,
    medianSolveMs,
    solveMsSamples,
  };
}

export function recordProblemTelemetry(params: {
  tierVariant?: string;
  archetype?: string;
  solveMs: number;
  firstTryCorrect: boolean;
}): AnonymizedPlayerTelemetry {
  const current = loadTelemetry();
  const next: AnonymizedPlayerTelemetry = {
    ...current,
    byTierVariant: { ...current.byTierVariant },
    byArchetype: { ...current.byArchetype },
  };

  const safeSolveMs = clampSolveMs(params.solveMs);
  const firstTry = Boolean(params.firstTryCorrect);
  let updated = false;

  if (typeof params.tierVariant === 'string' && TIER_VARIANT_KEY_REGEX.test(params.tierVariant)) {
    next.byTierVariant[params.tierVariant] = updateMetricBucket(
      next.byTierVariant[params.tierVariant],
      safeSolveMs,
      firstTry
    );
    updated = true;
  }

  if (typeof params.archetype === 'string' && ARCHETYPE_KEY_REGEX.test(params.archetype)) {
    next.byArchetype[params.archetype] = updateMetricBucket(
      next.byArchetype[params.archetype],
      safeSolveMs,
      firstTry
    );
    updated = true;
  }

  if (updated) {
    safeSetItem(TELEMETRY_KEY, JSON.stringify(next));
  }

  return next;
}

export function getAnonymizedCacheProfile(): AnonymizedCacheProfile {
  return {
    anonymousId: getOrCreateAnonymousId(),
    storageMode: getStorageMode(),
    telemetry: loadTelemetry(),
  };
}

export function exportAnonymizedCacheData(): AnonymizedCacheExport {
  const anonymousId = getOrCreateAnonymousId();
  const slots = loadSlots();

  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    exportedDay: getCoarseUtcDay(),
    anonymousId,
    telemetry: loadTelemetry(),
    conceptMasteryDistribution: summarizeConceptBoxDistribution(
      slots.map((slot) => slot.stats?.conceptSchedule)
    ),
    slots: slots.map((slot) => ({
      slotId: slot.id,
      data: slot.stats
        ? (toPersistedSaveData(slot.stats, anonymousId) as unknown as Record<string, unknown>)
        : null,
    })),
  };
}

export function clearAllLocalCache(): AnonymizedCacheProfile {
  for (const id of SLOT_IDS) {
    deleteSlot(id);
  }
  safeRemoveItem(TELEMETRY_KEY);
  safeRemoveItem(ANON_ID_KEY);
  memoryFallback.clear();

  return getAnonymizedCacheProfile();
}

export function resetMemoryCacheForTests(): void {
  memoryFallback.clear();
}
