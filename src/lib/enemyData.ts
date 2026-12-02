import { clampTier } from './tierBounds';

export interface EnemyVariantData {
  id: number;
  name: string;
  fullName: string;
}

export interface EnemyTierData {
  tier: number;
  name: string;
  baseHp: number;
  variants: Record<number, EnemyVariantData>;
}

export const ENEMY_TIERS: Record<number, EnemyTierData> = {
  1: {
    tier: 1,
    name: 'SURFACE_WASTES',
    baseHp: 30,
    variants: {
      1: { id: 1, name: 'PLACE VALUE', fullName: 'SURFACE_WASTES (PLACE VALUE)' },
      2: { id: 2, name: 'ROUNDING', fullName: 'SURFACE_WASTES (ROUNDING)' },
      3: { id: 3, name: 'ADDITION', fullName: 'SURFACE_WASTES (ADDITION)' },
      4: { id: 4, name: 'SUBTRACTION', fullName: 'SURFACE_WASTES (SUBTRACTION)' }
    }
  },
  2: {
    tier: 2,
    name: 'LOGIC_CORE',
    baseHp: 40,
    variants: {
      1: { id: 1, name: 'MULTIPLICATION', fullName: 'LOGIC_CORE (MULTIPLICATION)' },
      2: { id: 2, name: 'FACTORS', fullName: 'LOGIC_CORE (FACTORS)' },
      3: { id: 3, name: 'MULTIPLES', fullName: 'LOGIC_CORE (MULTIPLES)' },
      4: { id: 4, name: 'PRIME_COMPOSITE', fullName: 'LOGIC_CORE (PRIME_COMPOSITE)' }
    }
  },
  3: {
    tier: 3,
    name: 'DATA_VAULTS',
    baseHp: 50,
    variants: {
      1: { id: 1, name: 'MULTIPLICATION 2x2', fullName: 'DATA_VAULTS (MULTIPLICATION 2x2)' },
      2: { id: 2, name: 'LONG DIVISION', fullName: 'DATA_VAULTS (LONG DIVISION)' },
      3: { id: 3, name: 'REMAINDERS', fullName: 'DATA_VAULTS (REMAINDERS)' }
    }
  },
  4: {
    tier: 4,
    name: 'THE_ARCHIVE',
    baseHp: 60,
    variants: {
      1: { id: 1, name: 'EQUIVALENT FRACTIONS', fullName: 'THE_ARCHIVE (EQUIVALENT FRACTIONS)' },
      2: { id: 2, name: 'COMPARING FRACTIONS', fullName: 'THE_ARCHIVE (COMPARING FRACTIONS)' },
      3: { id: 3, name: 'ADDITION (LIKE DENOM)', fullName: 'THE_ARCHIVE (ADDITION LIKE DENOM)' },
      4: { id: 4, name: 'SUBTRACTION (LIKE DENOM)', fullName: 'THE_ARCHIVE (SUBTRACTION LIKE DENOM)' }
    }
  },
  5: {
    tier: 5,
    name: 'NEURAL_NETWORK',
    baseHp: 70,
    variants: {
      1: { id: 1, name: 'ADDITION (UNLIKE DENOM)', fullName: 'NEURAL_NETWORK (ADDITION UNLIKE DENOM)' },
      2: { id: 2, name: 'SUBTRACTION (UNLIKE DENOM)', fullName: 'NEURAL_NETWORK (SUBTRACTION UNLIKE DENOM)' },
      3: { id: 3, name: 'FRACTION MULTIPLICATION', fullName: 'NEURAL_NETWORK (FRACTION MULTIPLICATION)' },
      4: { id: 4, name: 'VOLUME CALCULATION', fullName: 'NEURAL_NETWORK (VOLUME CALCULATION)' },
      5: { id: 5, name: 'UNIT CONVERSIONS', fullName: 'NEURAL_NETWORK (UNIT CONVERSIONS)' }
    }
  },
  6: {
    tier: 6,
    name: 'QUANTUM_CORE',
    baseHp: 80,
    variants: {
      1: { id: 1, name: 'DECIMAL ADD/SUB', fullName: 'QUANTUM_CORE (DECIMAL ADD/SUB)' },
      2: { id: 2, name: 'DECIMAL MULT/DIV', fullName: 'QUANTUM_CORE (DECIMAL MULT/DIV)' },
      3: { id: 3, name: 'FRACTION TO DECIMAL', fullName: 'QUANTUM_CORE (FRACTION TO DECIMAL)' },
      4: { id: 4, name: 'DECIMAL TO FRACTION', fullName: 'QUANTUM_CORE (DECIMAL TO FRACTION)' }
    }
  },
  7: {
    tier: 7,
    name: 'SYNAPSE_RELAY',
    baseHp: 90,
    variants: {
      1: { id: 1, name: 'RATIOS', fullName: 'SYNAPSE_RELAY (RATIOS)' },
      2: { id: 2, name: 'UNIT RATES', fullName: 'SYNAPSE_RELAY (UNIT RATES)' },
      3: { id: 3, name: 'PERCENTAGES', fullName: 'SYNAPSE_RELAY (PERCENTAGES)' }
    }
  },
  8: {
    tier: 8,
    name: 'VOID_WALKER',
    baseHp: 100,
    variants: {
      1: { id: 1, name: 'INTEGER ADDITION', fullName: 'VOID_WALKER (INTEGER ADDITION)' },
      2: { id: 2, name: 'INTEGER SUBTRACTION', fullName: 'VOID_WALKER (INTEGER SUBTRACTION)' },
      3: { id: 3, name: 'ABSOLUTE VALUE', fullName: 'VOID_WALKER (ABSOLUTE VALUE)' },
      4: { id: 4, name: 'COORDINATE PLANE', fullName: 'VOID_WALKER (COORDINATE PLANE)' }
    }
  },
  9: {
    tier: 9,
    name: 'CHRONO_WRAITH',
    baseHp: 110,
    variants: {
      1: { id: 1, name: 'EXPONENTS', fullName: 'CHRONO_WRAITH (EXPONENTS)' },
      2: { id: 2, name: 'ORDER OF OPERATIONS', fullName: 'CHRONO_WRAITH (ORDER OF OPERATIONS)' },
      3: { id: 3, name: 'VARIABLE EXPRESSIONS', fullName: 'CHRONO_WRAITH (VARIABLE EXPRESSIONS)' },
      4: { id: 4, name: 'ONE-STEP ALGEBRA', fullName: 'CHRONO_WRAITH (ONE-STEP ALGEBRA)' }
    }
  },
  10: {
    tier: 10,
    name: 'OMEGA_CONSTRUCT',
    baseHp: 120,
    variants: {
      1: { id: 1, name: 'TWO-STEP ALGEBRA', fullName: 'OMEGA_CONSTRUCT (TWO-STEP ALGEBRA)' },
      2: { id: 2, name: 'INEQUALITIES', fullName: 'OMEGA_CONSTRUCT (INEQUALITIES)' },
      3: { id: 3, name: 'AREA (TRI/PARA)', fullName: 'OMEGA_CONSTRUCT (AREA TRI/PARA)' },
      4: { id: 4, name: 'MEAN / MEDIAN / RANGE', fullName: 'OMEGA_CONSTRUCT (MEAN / MEDIAN / RANGE)' }
    }
  },
  11: {
    tier: 11,
    name: 'PROPORTION_MATRIX',
    baseHp: 130,
    variants: {
      1: { id: 1, name: 'CONSTANT OF PROPORTIONALITY', fullName: 'PROPORTION_MATRIX (CONSTANT K)' },
      2: { id: 2, name: 'TAX AND TIP', fullName: 'PROPORTION_MATRIX (TAX AND TIP)' },
      3: { id: 3, name: 'SIMPLE INTEREST', fullName: 'PROPORTION_MATRIX (SIMPLE INTEREST)' },
      4: { id: 4, name: 'PROPORTIONAL VS LINEAR', fullName: 'PROPORTION_MATRIX (PROP VS LINEAR)' }
    }
  },
  12: {
    tier: 12,
    name: 'RATIONAL_ABYSS',
    baseHp: 140,
    variants: {
      1: { id: 1, name: 'RATIONAL ADD/SUB', fullName: 'RATIONAL_ABYSS (RATIONAL ADD/SUB)' },
      2: { id: 2, name: 'RATIONAL MULT/DIV', fullName: 'RATIONAL_ABYSS (RATIONAL MULT/DIV)' },
      3: { id: 3, name: 'MULTI-STEP RATIONALS', fullName: 'RATIONAL_ABYSS (MULTI-STEP RATIONALS)' },
      4: { id: 4, name: 'RULES OF SIGNS', fullName: 'RATIONAL_ABYSS (RULES OF SIGNS)' }
    }
  },
  13: {
    tier: 13,
    name: 'EXPRESSION_NEXUS',
    baseHp: 150,
    variants: {
      1: { id: 1, name: 'FACTOR LINEAR EXPR', fullName: 'EXPRESSION_NEXUS (FACTOR LINEAR EXPR)' },
      2: { id: 2, name: 'NEG COEFF EQUATIONS', fullName: 'EXPRESSION_NEXUS (NEG COEFF EQUATIONS)' },
      3: { id: 3, name: 'MULTI-STEP INEQUALITIES', fullName: 'EXPRESSION_NEXUS (MULTI-STEP INEQUALITIES)' },
      4: { id: 4, name: 'EXPR VS EQUATION', fullName: 'EXPRESSION_NEXUS (EXPR VS EQUATION)' }
    }
  },
  14: {
    tier: 14,
    name: 'PROBABILITY_GRID',
    baseHp: 160,
    variants: {
      1: { id: 1, name: 'THEORETICAL PROBABILITY', fullName: 'PROBABILITY_GRID (THEORETICAL PROBABILITY)' },
      2: { id: 2, name: 'SAMPLE SPACES', fullName: 'PROBABILITY_GRID (SAMPLE SPACES)' },
      3: { id: 3, name: 'MEAN ABSOLUTE DEVIATION', fullName: 'PROBABILITY_GRID (MEAN ABSOLUTE DEVIATION)' },
      4: { id: 4, name: 'SAMPLE PREDICTION', fullName: 'PROBABILITY_GRID (SAMPLE PREDICTION)' }
    }
  },
  15: {
    tier: 15,
    name: 'GEOMETRY_VAULT',
    baseHp: 170,
    variants: {
      1: { id: 1, name: 'SCALE DRAWINGS', fullName: 'GEOMETRY_VAULT (SCALE DRAWINGS)' },
      2: { id: 2, name: 'CIRCLES (PI≈3)', fullName: 'GEOMETRY_VAULT (CIRCLES PI≈3)' },
      3: { id: 3, name: 'PRISM & PYRAMID VOLUME', fullName: 'GEOMETRY_VAULT (PRISM & PYRAMID VOLUME)' },
      4: { id: 4, name: 'SURFACE AREA', fullName: 'GEOMETRY_VAULT (SURFACE AREA)' }
    }
  },
  16: {
    tier: 16,
    name: 'ROOT_CHAMBER',
    baseHp: 190,
    variants: {
      1: { id: 1, name: 'SQUARE ROOTS', fullName: 'ROOT_CHAMBER (SQUARE ROOTS)' },
      2: { id: 2, name: 'CUBE ROOTS', fullName: 'ROOT_CHAMBER (CUBE ROOTS)' },
      3: { id: 3, name: 'SCIENTIFIC NOTATION', fullName: 'ROOT_CHAMBER (SCIENTIFIC NOTATION)' },
      4: { id: 4, name: 'IRRATIONAL ESTIMATES', fullName: 'ROOT_CHAMBER (IRRATIONAL ESTIMATES)' }
    }
  },
  17: {
    tier: 17,
    name: 'LINEAR_CONDUIT',
    baseHp: 205,
    variants: {
      1: { id: 1, name: 'SLOPE FROM POINTS', fullName: 'LINEAR_CONDUIT (SLOPE FROM POINTS)' },
      2: { id: 2, name: 'SLOPE-INTERCEPT FORM', fullName: 'LINEAR_CONDUIT (SLOPE-INTERCEPT FORM)' },
      3: { id: 3, name: 'LINEAR FUNCTIONS', fullName: 'LINEAR_CONDUIT (LINEAR FUNCTIONS)' },
      4: { id: 4, name: 'FINDING Y-INTERCEPT', fullName: 'LINEAR_CONDUIT (FINDING Y-INTERCEPT)' }
    }
  },
  18: {
    tier: 18,
    name: 'SYSTEM_NEXUS',
    baseHp: 220,
    variants: {
      1: { id: 1, name: 'INTERSECTION POINT', fullName: 'SYSTEM_NEXUS (INTERSECTION POINT)' },
      2: { id: 2, name: 'SUBSTITUTION', fullName: 'SYSTEM_NEXUS (SUBSTITUTION)' },
      3: { id: 3, name: 'ELIMINATION', fullName: 'SYSTEM_NEXUS (ELIMINATION)' },
      4: { id: 4, name: 'SOLUTION COUNT', fullName: 'SYSTEM_NEXUS (SOLUTION COUNT)' }
    }
  },
  19: {
    tier: 19,
    name: 'TRANSFORM_GRID',
    baseHp: 235,
    variants: {
      1: { id: 1, name: 'TRANSLATIONS', fullName: 'TRANSFORM_GRID (TRANSLATIONS)' },
      2: { id: 2, name: 'REFLECTIONS', fullName: 'TRANSFORM_GRID (REFLECTIONS)' },
      3: { id: 3, name: 'ROTATIONS', fullName: 'TRANSFORM_GRID (ROTATIONS)' },
      4: { id: 4, name: 'DILATIONS', fullName: 'TRANSFORM_GRID (DILATIONS)' }
    }
  },
  20: {
    tier: 20,
    name: 'ROOT_BREACH',
    baseHp: 250,
    variants: {
      1: { id: 1, name: 'PYTHAGOREAN THEOREM', fullName: 'ROOT_BREACH (PYTHAGOREAN THEOREM)' },
      2: { id: 2, name: 'COORDINATE DISTANCE', fullName: 'ROOT_BREACH (COORDINATE DISTANCE)' },
      3: { id: 3, name: '3D CURVED VOLUME', fullName: 'ROOT_BREACH (3D CURVED VOLUME)' },
      4: { id: 4, name: 'TREND LINES', fullName: 'ROOT_BREACH (TREND LINES)' }
    }
  }
};

function toTitleCaseLabel(raw: string): string {
  const cleaned = raw
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
  if (!cleaned) return '';
  return cleaned.replace(/(^|[\s/(-])[a-z]/g, (match) => match.toUpperCase());
}

function clampEnemyTier(tier: number): number {
  return clampTier(tier);
}

export function formatSectorName(tierOrRaw: number | string): string {
  if (typeof tierOrRaw === 'number') {
    const safeTier = clampEnemyTier(tierOrRaw);
    const tierName = ENEMY_TIERS[safeTier]?.name ?? 'SURFACE_WASTES';
    return toTitleCaseLabel(tierName);
  }

  const trimmed = String(tierOrRaw ?? '').trim();
  if (!trimmed) {
    return 'Surface Wastes';
  }

  const withoutApex = trimmed.replace(/_APEX$/i, '');
  const title = toTitleCaseLabel(withoutApex);
  return title || 'Surface Wastes';
}

export function formatEnemyName(tier: number, variant: number, isApex: boolean = false): string {
  const safeTier = clampEnemyTier(tier);
  const sectorName = formatSectorName(safeTier);
  if (isApex) {
    return `${sectorName} Apex Sentinel`;
  }

  const tierData = Object.hasOwn(ENEMY_TIERS, safeTier) ? ENEMY_TIERS[safeTier] : undefined;
  const variantData =
    typeof variant === 'number' &&
    Number.isFinite(variant) &&
    tierData?.variants &&
    Object.hasOwn(tierData.variants, variant)
      ? tierData.variants[variant]
      : undefined;
  if (!variantData) {
    return `${sectorName} Sentinel`;
  }

  return `${sectorName} · ${toTitleCaseLabel(variantData.name)}`;
}

const SECTOR_BOSS_INTERCEPTS: Record<number, string> = {
  1: 'Surface Wastes Apex: "You made it to the edge of the Surface Wastes, Diver. Crack my Logic Shield to claim the first Architect Key Seal."',
  2: 'Logic Core Apex: "Our grid pulses warned us you were coming. Let’s see if your mind adapts faster than my shield!"',
  3: 'Data Vaults Apex: "These vaults guard the second Architect Key Seal. Break my shield with Logic Checks—if you can read the pattern."',
  4: 'The Archive Apex: "Sector 4 was sealed from the inside to protect an old truth. Prove you belong here and the files are yours."',
  5: 'Neural Network Apex: "Every signal on this floor runs through me. Chain your Attacks cleanly, or bounce off my firewall!"',
  6: 'Quantum Core Apex: "Halfway to the deep strata, Diver. Shatter my Logic Shield to unlock the third Architect Key Seal!"',
  7: 'Synapse Relay Apex: "Speed without sense won’t open this gate. Balance your ratios and match my pace!"',
  8: 'Void Walker Apex: "Down below zero, small sign errors split the path. Watch every direction before you strike."',
  9: 'Chrono Wraith Apex: "I still echo the night of The Sync. Follow the order of operations to break through my frozen shield."',
  10: 'Omega Construct Apex: "Past this wall lies the Deep Sub-Strata. Show me you’ve mastered every step before you descend!"',
  11: 'Proportion Matrix Apex: "Code bends and loops past Floor 50. Spot what stays constant, and the path ahead clears."',
  12: 'Rational Abyss Apex: "The fourth Architect Key Seal rests right behind me! Crack this final Logic Shield and wake the world!"',
  13: 'Expression Nexus Apex: "Welcome to the Deep Sub-Strata, Diver! Pull out the common factor cleanly, or my algebra locks will hold."',
  14: 'Probability Grid Apex: "Odds shift on every floor down here. Read the sample space and prove your luck is really logic!"',
  15: 'Geometry Vault Apex: "Every room in the Cradle was drawn to scale. Measure my walls, crack my shield, and master Sector 15!"',
  16: 'Root Chamber Apex: "Powers of ten hold these sub-strata together. Trace the roots and shift the decimal cleanly to break my shield!"',
  17: 'Linear Conduit Apex: "Every signal down here climbs at a steady rate. Read the slope, lock the intercept, and clear Sector 17!"',
  18: 'System Nexus Apex: "Two data streams cross at a single lock point. Find where both lines agree, or stay caught in the loop!"',
  19: 'Transform Grid Apex: "I slide, flip, and spin the entire grid around you. Track every coordinate cleanly to shatter my shield!"',
  20: 'Root Breach Apex: "Floor 100—the deepest core of the Monolith! Bring every skill you’ve mastered from Surface to Root and breach the vault!"',
};

const SEAL_MILESTONE_FLOOR_TO_TIER: Record<number, number> = {
  5: 1,
  15: 3,
  30: 6,
  60: 12,
};

export function getSectorBossIntercept(tier: number, floor?: number): string {
  const safeTier = clampEnemyTier(tier);
  if (typeof floor === 'number' && Number.isFinite(floor)) {
    const roundedFloor = Math.floor(floor);
    const milestoneTier = Object.hasOwn(SEAL_MILESTONE_FLOOR_TO_TIER, roundedFloor)
      ? SEAL_MILESTONE_FLOOR_TO_TIER[roundedFloor]
      : undefined;
    if (milestoneTier) {
      return SECTOR_BOSS_INTERCEPTS[milestoneTier];
    }
  }
  return SECTOR_BOSS_INTERCEPTS[safeTier] ?? SECTOR_BOSS_INTERCEPTS[1];
}

