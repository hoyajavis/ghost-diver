import {
  ConceptScheduleMap,
  ConceptualArchetype,
  MathProblem,
  ProblemType,
} from '../../types';
import { ConceptSlot, selectWeightedConceptSlot } from '../conceptSpacedRep';
import { clampTier } from '../tierBounds';
import {
  ConceptualGenerator,
  pick,
  TaggedConceptualGenerator,
} from './conceptual/shared';
import {
  ELEMENTARY_TAGGED_CONCEPTUAL_GENERATORS,
  FOUNDATIONAL_TAGGED_GENERATORS,
} from './conceptual/elementary';
import { GRADE6_TAGGED_CONCEPTUAL_GENERATORS } from './conceptual/grade6';
import { GRADE7_TAGGED_CONCEPTUAL_GENERATORS } from './conceptual/grade7';
import { GRADE8_TAGGED_CONCEPTUAL_GENERATORS } from './conceptual/grade8';

export type { ConceptualGenerator, TaggedConceptualGenerator };
export { FOUNDATIONAL_TAGGED_GENERATORS };

export const TAGGED_CONCEPTUAL_GENERATORS: Record<number, readonly TaggedConceptualGenerator[]> = {
  ...ELEMENTARY_TAGGED_CONCEPTUAL_GENERATORS,
  ...GRADE6_TAGGED_CONCEPTUAL_GENERATORS,
  ...GRADE7_TAGGED_CONCEPTUAL_GENERATORS,
  ...GRADE8_TAGGED_CONCEPTUAL_GENERATORS,
};

export const FOUNDATIONAL_CONCEPTUAL_GENERATORS: readonly ConceptualGenerator[] =
  FOUNDATIONAL_TAGGED_GENERATORS.map((entry) => entry.generate);

export function getFoundationalConceptualGenerators(): readonly TaggedConceptualGenerator[] {
  return FOUNDATIONAL_TAGGED_GENERATORS;
}

export function getTaggedConceptualGeneratorsForTier(
  tier: number
): readonly TaggedConceptualGenerator[] {
  const safeTier = clampTier(tier);
  return TAGGED_CONCEPTUAL_GENERATORS[safeTier] || TAGGED_CONCEPTUAL_GENERATORS[1];
}

export const CONCEPTUAL_GENERATORS: Record<number, readonly ConceptualGenerator[]> =
  Object.fromEntries(
    Object.entries(TAGGED_CONCEPTUAL_GENERATORS).map(([tier, entries]) => [
      Number(tier),
      entries.map((entry) => entry.generate),
    ])
  );

export function getConceptualArchetypesForTier(tier: number): readonly ConceptualArchetype[] {
  const safeTier = clampTier(tier);
  const tierEntries = TAGGED_CONCEPTUAL_GENERATORS[safeTier] || TAGGED_CONCEPTUAL_GENERATORS[1];
  return tierEntries.map((entry) => entry.archetype);
}

export interface ConceptualGenerationOptions {
  archetype?: ConceptualArchetype;
  rng?: () => number;
  excludeQuestions?: ReadonlySet<string>;
  excludeTemplateIds?: ReadonlySet<string>;
  excludeArchetypes?: ReadonlySet<ConceptualArchetype>;
  conceptSchedule?: ConceptScheduleMap;
  conceptStepCounter?: number;
  includeFoundational?: boolean;
}

interface SlottedGenerator {
  slotTier: number;
  entry: TaggedConceptualGenerator;
}

const MAX_QUESTION_DEDUP_RETRIES = 8;
const MAX_FALLBACK_TEMPLATE_RETRIES = 4;

export function generateConceptualProblem(
  tier: number,
  type: Exclude<ProblemType, 'ATTACK'> = 'MEDITATION',
  options?: ConceptualGenerationOptions
): MathProblem {
  const safeTier = clampTier(tier);
  const rng = options?.rng ?? Math.random;
  const tierEntries = TAGGED_CONCEPTUAL_GENERATORS[safeTier] || TAGGED_CONCEPTUAL_GENERATORS[1];

  const allCandidates: SlottedGenerator[] = tierEntries.map((entry) => ({
    slotTier: safeTier,
    entry,
  }));
  if (options?.includeFoundational) {
    for (const entry of FOUNDATIONAL_TAGGED_GENERATORS) {
      allCandidates.push({ slotTier: 0, entry });
    }
  }

  const excludeTemplateIds = options?.excludeTemplateIds;
  const excludeArchetypes = options?.excludeArchetypes;
  const excludeQuestions = options?.excludeQuestions;

  const filterByTemplateId = (pool: readonly SlottedGenerator[]): SlottedGenerator[] => {
    if (!excludeTemplateIds || excludeTemplateIds.size === 0) return [...pool];
    const filtered = pool.filter((item) => !excludeTemplateIds.has(item.entry.id));
    return filtered.length > 0 ? filtered : [...pool];
  };

  const templateEligible = filterByTemplateId(allCandidates);

  let pool: SlottedGenerator[];

  if (options?.archetype) {
    const byArchetype = allCandidates.filter((item) => item.entry.archetype === options.archetype);
    pool = filterByTemplateId(byArchetype.length > 0 ? byArchetype : allCandidates);
  } else if (options?.conceptSchedule) {
    const slotMap = new Map<string, ConceptSlot>();
    for (const item of templateEligible) {
      const key = `${item.slotTier}:${item.entry.archetype}`;
      if (!slotMap.has(key)) {
        slotMap.set(key, { tier: item.slotTier, archetype: item.entry.archetype });
      }
    }
    const selectedSlot = selectWeightedConceptSlot(
      Array.from(slotMap.values()),
      options.conceptSchedule,
      options.conceptStepCounter ?? 0,
      { excludeArchetypes, rng }
    );
    if (selectedSlot) {
      const matched = templateEligible.filter(
        (item) =>
          item.slotTier === selectedSlot.tier && item.entry.archetype === selectedSlot.archetype
      );
      pool = matched.length > 0 ? matched : templateEligible;
    } else {
      pool = templateEligible;
    }
  } else {
    // Graceful anti-repeat cascade:
    // 1) Exclude both archetypes and templateIds
    // 2) Relax archetype exclusion (keep templateIds)
    // 3) Relax templateId exclusion (keep archetypes)
    // 4) Full pool fallback
    const noArchNoTpl = allCandidates.filter(
      (item) =>
        !(excludeArchetypes && excludeArchetypes.has(item.entry.archetype)) &&
        !(excludeTemplateIds && excludeTemplateIds.has(item.entry.id))
    );
    if (noArchNoTpl.length > 0) {
      pool = noArchNoTpl;
    } else {
      const noTpl = allCandidates.filter(
        (item) => !(excludeTemplateIds && excludeTemplateIds.has(item.entry.id))
      );
      if (noTpl.length > 0) {
        pool = noTpl;
      } else {
        const noArch = allCandidates.filter(
          (item) => !(excludeArchetypes && excludeArchetypes.has(item.entry.archetype))
        );
        pool = noArch.length > 0 ? noArch : allCandidates;
      }
    }
  }

  let selected = pick(pool, rng).entry;
  let generated = selected.generate(rng);

  if (excludeQuestions && excludeQuestions.size > 0) {
    let retries = 0;
    while (excludeQuestions.has(generated.question) && retries < MAX_QUESTION_DEDUP_RETRIES) {
      selected = pick(pool, rng).entry;
      generated = selected.generate(rng);
      retries += 1;
    }

    if (excludeQuestions.has(generated.question)) {
      const notExcludedArchetype = (item: SlottedGenerator): boolean =>
        !(excludeArchetypes && excludeArchetypes.has(item.entry.archetype));

      const fallbackTiers: SlottedGenerator[][] = [
        templateEligible.filter(notExcludedArchetype),
        templateEligible,
        allCandidates.filter(notExcludedArchetype),
        allCandidates,
      ];

      const triedIds = new Set<string>(pool.length === 1 ? [selected.id] : []);

      for (const tierCandidates of fallbackTiers) {
        if (!excludeQuestions.has(generated.question)) break;
        const remaining = tierCandidates.filter((item) => !triedIds.has(item.entry.id));
        // Fisher-Yates shuffle a copy using rng so fallback maintains variety
        for (let i = remaining.length - 1; i > 0; i--) {
          const j = Math.floor(rng() * (i + 1));
          [remaining[i], remaining[j]] = [remaining[j], remaining[i]];
        }

        for (const alt of remaining) {
          triedIds.add(alt.entry.id);
          let found = false;
          for (let attempt = 0; attempt < MAX_FALLBACK_TEMPLATE_RETRIES; attempt++) {
            const candidate = alt.entry.generate(rng);
            if (!excludeQuestions.has(candidate.question)) {
              selected = alt.entry;
              generated = candidate;
              found = true;
              break;
            }
          }
          if (found) break;
        }
      }
    }
  }

  return {
    ...generated,
    type,
    category: 'CONCEPTUAL',
    templateId: selected.id,
  };
}
