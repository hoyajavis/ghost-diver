import {
  buildBenchmarkProblem,
  buildChoiceProblem,
  compareNumbers,
  ConceptualGenerator,
  formatNumber,
  pick,
  randInt,
  TaggedConceptualGenerator,
} from './shared';

// ============================================================================
// TIER 16: ROOT_CHAMBER (Roots, Scientific Notation, Irrational Estimates)
// ============================================================================

const t16BenchmarkCompare: ConceptualGenerator = (rng = Math.random) => {
  const n = randInt(3, 9, rng);
  const sq = n * n;
  const delta = pick([-3, -1, 0, 2, 4], rng);
  const rad = sq + delta;
  return buildBenchmarkProblem({
    question: `COMPARE: √${rad}  _  ${n}`,
    answer: compareNumbers(rad, sq),
  });
};

const t16MagnitudeEstimation: ConceptualGenerator = (rng = Math.random) => {
  const n = randInt(3, 8, rng);
  const rad = n * n + randInt(1, 2 * n, rng);
  return buildChoiceProblem({
    question: `WHICH TWO CONSECUTIVE INTEGERS SURROUND √${rad}?`,
    answer: `${n} and ${n + 1}`,
    distractors: [
      `${n - 1} and ${n}`,
      `${n + 1} and ${n + 2}`,
      `${n + 2} and ${n + 3}`,
    ],
    archetype: 'MAGNITUDE_ESTIMATION',
    rng,
  });
};

const t16EffectOfChange: ConceptualGenerator = (rng = Math.random) => {
  const inc = rng() < 0.5;
  return buildChoiceProblem({
    question: inc
      ? 'IN SCIENTIFIC NOTATION a × 10^n, INCREASING n BY 1...'
      : 'IN SCIENTIFIC NOTATION a × 10^n, DECREASING n BY 1...',
    answer: inc ? 'Multiplies the number by 10' : 'Divides the number by 10',
    distractors: inc
      ? ['Adds 10 to the number', 'Divides the number by 10', 'Doubles the number']
      : ['Subtracts 10 from the number', 'Multiplies the number by 10', 'Halves the number'],
    archetype: 'EFFECT_OF_CHANGE',
    rng,
  });
};

const t16SpotTheGlitch: ConceptualGenerator = (rng = Math.random) => {
  const d1 = randInt(2, 8, rng);
  const d2 = randInt(1, 9, rng);
  const twoDigit = d1 * 10 + d2;
  return buildChoiceProblem({
    question: 'SPOT THE GLITCH:',
    promptLines: [
      `Write ${twoDigit * 1000} in scientific notation.`,
      `Step 1: Write ${twoDigit} × 10^3.`,
    ],
    answer: `Coefficient must be between 1 and 10 (use ${d1}.${d2} × 10^4)`,
    distractors: [
      'Exponent should be negative instead of positive',
      'No glitch — any whole number can be the coefficient',
    ],
    archetype: 'SPOT_THE_GLITCH',
    rng,
  });
};

const t16EquivalenceStructure: ConceptualGenerator = (rng = Math.random) => {
  const a = randInt(2, 8, rng);
  const exp = pick([2, 3, 4], rng);
  const val = a * 10 ** exp;
  return buildChoiceProblem({
    question: `WHICH STANDARD NUMBER EQUALS ${a} × 10^${exp}?`,
    answer: formatNumber(val),
    distractors: [
      formatNumber(val / 10),
      formatNumber(val * 10),
      formatNumber(a * exp * 10),
    ],
    archetype: 'EQUIVALENCE_STRUCTURE',
    rng,
  });
};

const t16FirstStepStrategy: ConceptualGenerator = (rng = Math.random) => {
  const a = randInt(2, 5, rng);
  const b = randInt(6, 9, rng);
  const e1 = randInt(4, 6, rng);
  const e2 = e1 - 1;
  return buildChoiceProblem({
    question: `BEST FIRST MOVE TO COMPARE ${a} × 10^${e1} AND ${b} × 10^${e2}:`,
    answer: 'Compare the exponents of 10 first',
    distractors: [
      `Compare ${a} and ${b} and ignore the exponents`,
      'Add both exponents together first',
      'Divide both numbers by 100',
    ],
    archetype: 'FIRST_STEP_STRATEGY',
    rng,
  });
};

// ============================================================================
// TIER 17: LINEAR_CONDUIT (Slope, y = mx + b, Functions vs. Relations)
// ============================================================================

const t17EffectOfChange: ConceptualGenerator = (rng = Math.random) => {
  const askSlope = rng() < 0.5;
  return buildChoiceProblem({
    question: askSlope
      ? 'IN y = mx + b, INCREASING |m| MAKES THE LINE...'
      : 'IN y = mx + b, INCREASING b SHIFTS THE LINE...',
    answer: askSlope ? 'Steeper' : 'Upward on the y-axis',
    distractors: askSlope
      ? ['Flatter', 'Shift upward without tilting', 'Turn into a vertical line']
      : ['Steeper without moving the intercept', 'Downward on the y-axis', 'Flatter'],
    archetype: 'EFFECT_OF_CHANGE',
    rng,
  });
};

const t17SignPrediction: ConceptualGenerator = (rng = Math.random) => {
  const mode = pick(['RISES', 'FALLS', 'FLAT'], rng);
  const q =
    mode === 'RISES'
      ? 'A LINE RISES FROM LEFT TO RIGHT. ITS SLOPE m IS...'
      : mode === 'FALLS'
        ? 'A LINE FALLS FROM LEFT TO RIGHT. ITS SLOPE m IS...'
        : 'A HORIZONTAL LINE STAYS FLAT LEFT TO RIGHT. ITS SLOPE m IS...';
  const ans = mode === 'RISES' ? 'Positive' : mode === 'FALLS' ? 'Negative' : 'Zero';
  const all = ['Positive', 'Negative', 'Zero'];
  return buildChoiceProblem({
    question: q,
    answer: ans,
    distractors: all.filter((v) => v !== ans),
    archetype: 'SIGN_PREDICTION',
    rng,
  });
};

const t17BenchmarkCompare: ConceptualGenerator = (rng = Math.random) => {
  const m1 = randInt(-3, 5, rng);
  const m2 = randInt(-3, 5, rng);
  const b1 = randInt(1, 7, rng);
  const b2 = randInt(1, 7, rng);
  return buildBenchmarkProblem({
    question: `COMPARE SLOPES: y = ${m1}x + ${b1}  _  y = ${m2}x + ${b2}`,
    answer: compareNumbers(m1, m2),
  });
};

const t17SpotTheGlitch: ConceptualGenerator = (rng = Math.random) => {
  const rise = pick([6, 8, 10], rng);
  const run = 2;
  return buildChoiceProblem({
    question: 'SPOT THE GLITCH:',
    promptLines: [
      `Find slope with Rise (Δy) = ${rise} and Run (Δx) = ${run}.`,
      `Step 1: Compute slope = ${run} ÷ ${rise}.`,
    ],
    answer: 'Divided Run by Rise instead of Rise by Run',
    distractors: [
      'Should have added Rise and Run together',
      'No glitch — slope is always Run ÷ Rise',
    ],
    archetype: 'SPOT_THE_GLITCH',
    rng,
  });
};

const t17EquivalenceStructure: ConceptualGenerator = (rng = Math.random) => {
  const k = randInt(2, 5, rng);
  return buildChoiceProblem({
    question: 'WHICH SET OF PAIRS IS A FUNCTION (EACH x HAS ONLY ONE y)?',
    answer: `(1, ${k}), (2, ${k + 1}), (3, ${k + 2})`,
    distractors: [
      `(1, ${k}), (1, ${k + 2}), (2, ${k + 1})`,
      `(2, ${k}), (2, ${k + 3}), (3, ${k + 1})`,
      `(3, ${k}), (3, ${k + 4}), (4, ${k + 2})`,
    ],
    archetype: 'EQUIVALENCE_STRUCTURE',
    rng,
  });
};

const t17FirstStepStrategy: ConceptualGenerator = (rng = Math.random) => {
  const m = randInt(2, 5, rng);
  const b = randInt(2, 8, rng);
  return buildChoiceProblem({
    question: `BEST FIRST MOVE TO GRAPH y = ${m}x + ${b}:`,
    answer: `Plot the y-intercept at (0, ${b})`,
    distractors: [
      `Plot a point at (${b}, 0) on the x-axis`,
      `Multiply ${m} × ${b} first`,
      `Start at (${m}, ${m})`,
    ],
    archetype: 'FIRST_STEP_STRATEGY',
    rng,
  });
};


export const GRADE8_TAGGED_CONCEPTUAL_GENERATORS: Record<number, readonly TaggedConceptualGenerator[]> = {
  16: [
    { id: 't16-bench', archetype: 'BENCHMARK_COMPARE', generate: t16BenchmarkCompare },
    { id: 't16-mag', archetype: 'MAGNITUDE_ESTIMATION', generate: t16MagnitudeEstimation },
    { id: 't16-effect', archetype: 'EFFECT_OF_CHANGE', generate: t16EffectOfChange },
    { id: 't16-glitch', archetype: 'SPOT_THE_GLITCH', generate: t16SpotTheGlitch },
    { id: 't16-equiv', archetype: 'EQUIVALENCE_STRUCTURE', generate: t16EquivalenceStructure },
    { id: 't16-first-step', archetype: 'FIRST_STEP_STRATEGY', generate: t16FirstStepStrategy },
  ],
  17: [
    { id: 't17-effect', archetype: 'EFFECT_OF_CHANGE', generate: t17EffectOfChange },
    { id: 't17-sign', archetype: 'SIGN_PREDICTION', generate: t17SignPrediction },
    { id: 't17-bench', archetype: 'BENCHMARK_COMPARE', generate: t17BenchmarkCompare },
    { id: 't17-glitch', archetype: 'SPOT_THE_GLITCH', generate: t17SpotTheGlitch },
    { id: 't17-equiv', archetype: 'EQUIVALENCE_STRUCTURE', generate: t17EquivalenceStructure },
    { id: 't17-first-step', archetype: 'FIRST_STEP_STRATEGY', generate: t17FirstStepStrategy },
  ],
};
