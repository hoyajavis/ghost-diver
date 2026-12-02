export const MAX_TIER = 20;
export const FLOORS_PER_SECTOR = 5;
export const MAX_FLOOR = MAX_TIER * FLOORS_PER_SECTOR;

const CANONICAL_NON_NEG_INT_REGEX = /^(?:0|[1-9]\d*)$/;

export function clampTier(tier: number): number {
  if (typeof tier !== 'number' || !Number.isFinite(tier)) return 1;
  return Math.min(MAX_TIER, Math.max(1, Math.floor(tier)));
}

export function clampConceptTier(tier: number): number {
  if (typeof tier !== 'number' || !Number.isFinite(tier)) return 1;
  return Math.min(MAX_TIER, Math.max(0, Math.floor(tier)));
}

export function clampFloor(floor: number): number {
  if (typeof floor !== 'number' || !Number.isFinite(floor)) return 1;
  return Math.min(MAX_FLOOR, Math.max(1, Math.floor(floor)));
}

export function isValidTierKey(key: string): boolean {
  if (!CANONICAL_NON_NEG_INT_REGEX.test(key)) return false;
  const parsed = Number(key);
  return parsed >= 1 && parsed <= MAX_TIER;
}

export function isValidConceptTierKey(key: string): boolean {
  if (!CANONICAL_NON_NEG_INT_REGEX.test(key)) return false;
  const parsed = Number(key);
  return parsed >= 0 && parsed <= MAX_TIER;
}
