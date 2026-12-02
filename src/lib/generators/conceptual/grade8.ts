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

// ============================================================================
// TIER 18: SYSTEM_NEXUS (Systems of Equations: Intersections & Solutions)
// ============================================================================

const t18EffectOfChange: ConceptualGenerator = (rng = Math.random) => {
  const m = randInt(2, 6, rng);
  return buildChoiceProblem({
    question: `TWO PARALLEL LINES BOTH HAVE SLOPE ${m}. IF ONE SLOPE CHANGES TO ${m + 1}, SOLUTIONS CHANGE FROM...`,
    answer: '0 solutions to 1 solution',
    distractors: [
      '1 solution to 0 solutions',
      '0 solutions to infinite solutions',
      'Infinite solutions to 0 solutions',
    ],
    archetype: 'EFFECT_OF_CHANGE',
    rng,
  });
};

const t18VisualQuadrant: ConceptualGenerator = (rng = Math.random) => {
  const cases: Array<{ x: number; y: number; q: string }> = [
    { x: 3, y: 4, q: 'Quadrant I' },
    { x: -3, y: 4, q: 'Quadrant II' },
    { x: -3, y: -4, q: 'Quadrant III' },
    { x: 3, y: -4, q: 'Quadrant IV' },
  ];
  const chosen = pick(cases, rng);
  const all = ['Quadrant I', 'Quadrant II', 'Quadrant III', 'Quadrant IV'];
  return buildChoiceProblem({
    question: `A SYSTEM INTERSECTS AT (${chosen.x}, ${chosen.y}). WHICH QUADRANT IS THAT?`,
    answer: chosen.q,
    distractors: all.filter((q) => q !== chosen.q),
    archetype: 'VISUAL_QUADRANT',
    rng,
  });
};

const t18BenchmarkCompare: ConceptualGenerator = (rng = Math.random) => {
  const x1 = randInt(2, 6, rng);
  const x2 = randInt(2, 6, rng);
  return buildBenchmarkProblem({
    question: `COMPARE INTERSECTION x-VALUES: (y=2x, y=${2 * x1})  _  (y=3x, y=${3 * x2})`,
    answer: compareNumbers(x1, x2),
  });
};

const t18SpotTheGlitch: ConceptualGenerator = (rng = Math.random) => {
  const k = randInt(2, 4, rng);
  const total = (k + 1) * randInt(2, 5, rng);
  return buildChoiceProblem({
    question: 'SPOT THE GLITCH:',
    promptLines: [
      `Solve: y = ${k}x and x + y = ${total}.`,
      `Step 1: Substitute y = ${k}x to get x + ${k}x = ${total}.`,
      `Step 2: Combine x + ${k}x as ${k}x = ${total}.`,
    ],
    answer: `x + ${k}x equals ${k + 1}x, not ${k}x`,
    distractors: [
      `Should have subtracted ${k} from ${total} instead`,
      'No glitch — x + kx always equals kx',
    ],
    archetype: 'SPOT_THE_GLITCH',
    rng,
  });
};

const t18EquivalenceStructure: ConceptualGenerator = (rng = Math.random) => {
  const s = pick([8, 10, 12], rng);
  const d = pick([2, 4, 6], rng);
  return buildChoiceProblem({
    question: `ADDING (x + y = ${s}) AND (x - y = ${d}) PRODUCES WHICH EQUATION?`,
    answer: `2x = ${s + d}`,
    distractors: [`2y = ${s + d}`, `x = ${s + d}`, `2x = ${s - d}`],
    archetype: 'EQUIVALENCE_STRUCTURE',
    rng,
  });
};

const t18FirstStepStrategy: ConceptualGenerator = (rng = Math.random) => {
  const a = randInt(2, 5, rng);
  const c = randInt(10, 20, rng);
  return buildChoiceProblem({
    question: `BEST FIRST MOVE TO SOLVE (y = ${a}x) AND (x + y = ${c}):`,
    answer: `Substitute ${a}x in place of y in the second equation`,
    distractors: [
      `Multiply both equations by ${c}`,
      `Set ${a}x equal to ${c} and drop x`,
      'Graph both lines out to x = 100',
    ],
    archetype: 'FIRST_STEP_STRATEGY',
    rng,
  });
};

// ============================================================================
// TIER 19: TRANSFORM_GRID (Translations, Reflections, Rotations, Dilations)
// ============================================================================

const t19EffectOfChange: ConceptualGenerator = (rng = Math.random) => {
  const k = pick([2, 3, 4], rng);
  const askCongruence = rng() < 0.5;
  return buildChoiceProblem({
    question: askCongruence
      ? 'AFTER A TRANSLATION, REFLECTION, OR ROTATION, THE IMAGE IS...'
      : `IF YOU DILATE A TRIANGLE BY SCALE FACTOR ${k}, ITS SIDE LENGTHS...`,
    answer: askCongruence ? 'Congruent (same size and shape)' : `Become ${k}× as long (similar)`,
    distractors: askCongruence
      ? ['Always larger', 'Always smaller', 'No longer the same shape']
      : ['Stay the exact same length', `Increase by +${k} units`, `Divide by ${k}`],
    archetype: 'EFFECT_OF_CHANGE',
    rng,
  });
};

const t19VisualQuadrant: ConceptualGenerator = (rng = Math.random) => {
  const cases: Array<{ desc: string; q: string }> = [
    { desc: 'REFLECT (2, 3) ACROSS THE Y-AXIS', q: 'Quadrant II' },
    { desc: 'REFLECT (2, 3) ACROSS THE X-AXIS', q: 'Quadrant IV' },
    { desc: 'ROTATE (2, 3) BY 180° ABOUT (0, 0)', q: 'Quadrant III' },
    { desc: 'REFLECT (-2, 3) ACROSS THE Y-AXIS', q: 'Quadrant I' },
  ];
  const chosen = pick(cases, rng);
  const all = ['Quadrant I', 'Quadrant II', 'Quadrant III', 'Quadrant IV'];
  return buildChoiceProblem({
    question: `${chosen.desc}. WHICH QUADRANT HOLDS THE IMAGE?`,
    answer: chosen.q,
    distractors: all.filter((q) => q !== chosen.q),
    archetype: 'VISUAL_QUADRANT',
    rng,
  });
};

const t19BenchmarkCompare: ConceptualGenerator = (rng = Math.random) => {
  const k = pick([0.5, 1, 2], rng);
  const p = pick([8, 12, 16], rng);
  return buildBenchmarkProblem({
    question: `DILATE A FIGURE (PERIMETER ${p}) BY k = ${k}. COMPARE: IMAGE PERIMETER  _  ${p}`,
    answer: compareNumbers(p * k, p),
  });
};

const t19SpotTheGlitch: ConceptualGenerator = (rng = Math.random) => {
  const x = randInt(2, 5, rng);
  const y = randInt(2, 5, rng);
  return buildChoiceProblem({
    question: 'SPOT THE GLITCH:',
    promptLines: [
      `Reflect (${x}, ${y}) across the x-axis.`,
      `Step 1: Flip the x-sign to get (-${x}, ${y}).`,
    ],
    answer: 'Reflecting over the x-axis flips y, not x',
    distractors: [
      'Reflecting over the x-axis flips both x and y',
      'No glitch — x-axis reflections always flip x',
    ],
    archetype: 'SPOT_THE_GLITCH',
    rng,
  });
};

const t19EquivalenceStructure: ConceptualGenerator = (rng = Math.random) => {
  const rules: Array<{ label: string; rule: string; wrong: [string, string, string] }> = [
    {
      label: 'REFLECTION ACROSS THE Y-AXIS',
      rule: '(x, y) → (-x, y)',
      wrong: ['(x, y) → (x, -y)', '(x, y) → (-x, -y)', '(x, y) → (y, x)'],
    },
    {
      label: '180° ROTATION ABOUT THE ORIGIN',
      rule: '(x, y) → (-x, -y)',
      wrong: ['(x, y) → (-x, y)', '(x, y) → (x, -y)', '(x, y) → (y, x)'],
    },
    {
      label: 'REFLECTION ACROSS THE X-AXIS',
      rule: '(x, y) → (x, -y)',
      wrong: ['(x, y) → (-x, y)', '(x, y) → (-x, -y)', '(x, y) → (y, -x)'],
    },
  ];
  const chosen = pick(rules, rng);
  return buildChoiceProblem({
    question: `WHICH COORDINATE RULE MATCHES ${chosen.label}?`,
    answer: chosen.rule,
    distractors: [...chosen.wrong],
    archetype: 'EQUIVALENCE_STRUCTURE',
    rng,
  });
};

const t19FirstStepStrategy: ConceptualGenerator = (rng = Math.random) => {
  const k = pick([2, 3, 4], rng);
  const x = randInt(1, 4, rng);
  const y = randInt(1, 4, rng);
  return buildChoiceProblem({
    question: `BEST FIRST MOVE TO DILATE (${x}, ${y}) BY SCALE FACTOR ${k} FROM (0, 0):`,
    answer: `Multiply both x and y by ${k}`,
    distractors: [
      `Add ${k} to both x and y`,
      `Multiply only x by ${k} and keep y`,
      `Swap x and y first`,
    ],
    archetype: 'FIRST_STEP_STRATEGY',
    rng,
  });
};

// ============================================================================
// TIER 20: ROOT_BREACH (Pythagorean Theorem, Distance, Curved 3D Vol, Trends)
// ============================================================================

const t20EffectOfChange: ConceptualGenerator = (rng = Math.random) => {
  const askRadius = rng() < 0.5;
  return buildChoiceProblem({
    question: askRadius
      ? 'IF YOU DOUBLE A CYLINDER’S RADIUS (SAME HEIGHT), ITS VOLUME BECOMES...'
      : 'IF YOU DOUBLE A CONE’S HEIGHT (SAME RADIUS), ITS VOLUME BECOMES...',
    answer: askRadius ? '4× as large' : '2× as large',
    distractors: askRadius
      ? ['2× as large', '8× as large', 'Stays the same']
      : ['4× as large', 'Half as large', 'Stays the same'],
    archetype: 'EFFECT_OF_CHANGE',
    rng,
  });
};

const t20SignPrediction: ConceptualGenerator = (rng = Math.random) => {
  const mode = pick(['POS', 'NEG', 'NONE'] as const, rng);
  const q =
    mode === 'POS'
      ? 'AS x INCREASES ON A SCATTER PLOT, y GENERALLY RISES. THE CORRELATION IS...'
      : mode === 'NEG'
        ? 'AS x INCREASES ON A SCATTER PLOT, y GENERALLY FALLS. THE CORRELATION IS...'
        : 'POINTS ON A SCATTER PLOT ARE RANDOMLY SCATTERED WITH NO TREND. CORRELATION IS...';
  const ans = mode === 'POS' ? 'Positive' : mode === 'NEG' ? 'Negative' : 'No correlation';
  const all = ['Positive', 'Negative', 'No correlation'];
  return buildChoiceProblem({
    question: q,
    answer: ans,
    distractors: all.filter((v) => v !== ans),
    archetype: 'SIGN_PREDICTION',
    rng,
  });
};

const t20BenchmarkCompare: ConceptualGenerator = (rng = Math.random) => {
  const r = pick([2, 3, 4], rng);
  const h = pick([6, 9, 12], rng);
  const cylH = pick([h / 3 - 1, h / 3, h / 3 + 2], rng);
  // Cone (r, h) vs Cylinder (r, cylH): compare h/3 vs cylH
  return buildBenchmarkProblem({
    question: `COMPARE (SAME r=${r}): CONE VOL (h=${h})  _  CYLINDER VOL (h=${cylH})`,
    answer: compareNumbers(h / 3, cylH),
  });
};

const t20SpotTheGlitch: ConceptualGenerator = (rng = Math.random) => {
  const triples: Array<[number, number, number]> = [
    [3, 4, 5],
    [6, 8, 10],
    [5, 12, 13],
  ];
  const [a, b] = pick(triples, rng);
  return buildChoiceProblem({
    question: 'SPOT THE GLITCH:',
    promptLines: [
      `Find hypotenuse c for right triangle legs a = ${a}, b = ${b}.`,
      `Step 1: Add legs directly: c = ${a} + ${b} = ${a + b}.`,
    ],
    answer: 'Must use a² + b² = c², not a + b = c',
    distractors: [
      'Should have subtracted b from a instead',
      'No glitch — hypotenuse equals the sum of the legs',
    ],
    archetype: 'SPOT_THE_GLITCH',
    rng,
  });
};

const t20EquivalenceStructure: ConceptualGenerator = (rng = Math.random) => {
  const dx = pick([3, 6, 5], rng);
  const dy = dx === 3 ? 4 : dx === 6 ? 8 : 12;
  return buildChoiceProblem({
    question: `WHICH EXPRESSION GIVES THE DISTANCE FOR Δx = ${dx} AND Δy = ${dy}?`,
    answer: `√(${dx}² + ${dy}²)`,
    distractors: [
      `${dx} + ${dy}`,
      `${dx}² + ${dy}²`,
      `√(${dx} + ${dy})`,
    ],
    archetype: 'EQUIVALENCE_STRUCTURE',
    rng,
  });
};

const t20FirstStepStrategy: ConceptualGenerator = (rng = Math.random) => {
  const x1 = randInt(1, 3, rng);
  const y1 = randInt(1, 3, rng);
  const x2 = x1 + 3;
  const y2 = y1 + 4;
  return buildChoiceProblem({
    question: `BEST FIRST MOVE TO FIND DISTANCE FROM (${x1}, ${y1}) TO (${x2}, ${y2}):`,
    answer: 'Find horizontal leg Δx and vertical leg Δy',
    distractors: [
      'Add all four coordinates together',
      'Multiply x₁ × y₂ first',
      'Divide y₂ by x₁',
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
  18: [
    { id: 't18-effect', archetype: 'EFFECT_OF_CHANGE', generate: t18EffectOfChange },
    { id: 't18-quadrant', archetype: 'VISUAL_QUADRANT', generate: t18VisualQuadrant },
    { id: 't18-bench', archetype: 'BENCHMARK_COMPARE', generate: t18BenchmarkCompare },
    { id: 't18-glitch', archetype: 'SPOT_THE_GLITCH', generate: t18SpotTheGlitch },
    { id: 't18-equiv', archetype: 'EQUIVALENCE_STRUCTURE', generate: t18EquivalenceStructure },
    { id: 't18-first-step', archetype: 'FIRST_STEP_STRATEGY', generate: t18FirstStepStrategy },
  ],
  19: [
    { id: 't19-effect', archetype: 'EFFECT_OF_CHANGE', generate: t19EffectOfChange },
    { id: 't19-quadrant', archetype: 'VISUAL_QUADRANT', generate: t19VisualQuadrant },
    { id: 't19-bench', archetype: 'BENCHMARK_COMPARE', generate: t19BenchmarkCompare },
    { id: 't19-glitch', archetype: 'SPOT_THE_GLITCH', generate: t19SpotTheGlitch },
    { id: 't19-equiv', archetype: 'EQUIVALENCE_STRUCTURE', generate: t19EquivalenceStructure },
    { id: 't19-first-step', archetype: 'FIRST_STEP_STRATEGY', generate: t19FirstStepStrategy },
  ],
  20: [
    { id: 't20-effect', archetype: 'EFFECT_OF_CHANGE', generate: t20EffectOfChange },
    { id: 't20-sign', archetype: 'SIGN_PREDICTION', generate: t20SignPrediction },
    { id: 't20-bench', archetype: 'BENCHMARK_COMPARE', generate: t20BenchmarkCompare },
    { id: 't20-glitch', archetype: 'SPOT_THE_GLITCH', generate: t20SpotTheGlitch },
    { id: 't20-equiv', archetype: 'EQUIVALENCE_STRUCTURE', generate: t20EquivalenceStructure },
    { id: 't20-first-step', archetype: 'FIRST_STEP_STRATEGY', generate: t20FirstStepStrategy },
  ],
};
