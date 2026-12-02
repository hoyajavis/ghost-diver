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
// TIER 11: Proportionality, Tax/Tip, Simple Interest
// ============================================================================

const t11VisualQuadrant: ConceptualGenerator = (rng = Math.random) => {
  const k = randInt(2, 9, rng);
  const b = randInt(1, 8, rng);
  const question = pick(
    [
      'WHICH EQUATION GRAPHS A PROPORTIONAL LINE THROUGH (0, 0)?',
      'WHICH EQUATION PASSES THROUGH THE ORIGIN (0, 0) WITH CONSTANT RATE?',
      'WHICH LINEAR EQUATION SHOWS A PROPORTIONAL RELATIONSHIP (y = kx)?',
      'A GRAPH IS A STRAIGHT LINE THROUGH (0, 0). WHICH EQUATION MATCHES?',
    ],
    rng
  );

  return buildChoiceProblem({
    question,
    answer: `y = ${k}x`,
    distractors: [`y = ${k}x + ${b}`, `y = ${k}x - ${b}`, `y = x + ${k}`],
    archetype: 'VISUAL_QUADRANT',
    rng,
  });
};

const t11MagnitudeEstimation: ConceptualGenerator = (rng = Math.random) => {
  const bill = pick([40, 60, 80, 100], rng);
  const tipPct = pick([15, 20], rng);
  const tip = (bill * tipPct) / 100;
  const total = bill + tip;

  return buildChoiceProblem({
    question: `A $${bill} BILL GETS A ${tipPct}% TIP. WHAT IS THE TOTAL?`,
    answer: `$${total}`,
    distractors: [`$${tip}`, `$${bill - tip}`, `$${bill * 2}`],
    archetype: 'MAGNITUDE_ESTIMATION',
    rng,
  });
};

const t11EquivalenceStructure: ConceptualGenerator = (rng = Math.random) => {
  const p = pick([10, 15, 20, 25, 30], rng);
  if (rng() < 0.5) {
    return buildChoiceProblem({
      question: `INCREASING A PRICE BY ${p}% IS EQUIVALENT TO...`,
      answer: `Multiply by 1.${p}`,
      distractors: [`Multiply by 0.${p}`, `Add ${p}`, `Divide by 1.${p}`],
      archetype: 'EQUIVALENCE_STRUCTURE',
      rng,
    });
  }

  const rem = 100 - p;
  return buildChoiceProblem({
    question: `A ${p}% DISCOUNT OFF A PRICE IS EQUIVALENT TO...`,
    answer: `Multiply by 0.${rem}`,
    distractors: [`Multiply by 0.${p}`, `Multiply by 1.${p}`, `Subtract ${p}`],
    archetype: 'EQUIVALENCE_STRUCTURE',
    rng,
  });
};

// ============================================================================
// TIER 12: Signed Rationals & Sign Rules
// ============================================================================

const t12SignPrediction: ConceptualGenerator = (rng = Math.random) => {
  const fracs = ['1/2', '2/3', '3/4', '2/5', '3/5', '4/5'];
  const f1 = pick(fracs, rng);
  const f2 = pick(fracs, rng);
  const s1 = rng() < 0.5 ? -1 : 1;
  const s2 = rng() < 0.5 ? -1 : 1;

  if (rng() < 0.5) {
    const prodSign = s1 * s2;
    const answer = prodSign > 0 ? 'POSITIVE' : 'NEGATIVE';
    const op = rng() < 0.5 ? '×' : '÷';
    const term1 = s1 < 0 ? `(-${f1})` : `(${f1})`;
    const term2 = s2 < 0 ? `(-${f2})` : `(${f2})`;
    return buildChoiceProblem({
      question: `PREDICT THE SIGN OF: ${term1} ${op} ${term2}`,
      answer,
      distractors: ['POSITIVE', 'NEGATIVE', 'ZERO'].filter((c) => c !== answer),
      archetype: 'SIGN_PREDICTION',
      rng,
    });
  }

  const f3 = pick(fracs, rng);
  const s3 = rng() < 0.5 ? -1 : 1;
  const prodSign = s1 * s2 * s3;
  const answer = prodSign > 0 ? 'POSITIVE' : 'NEGATIVE';
  const term1 = s1 < 0 ? `(-${f1})` : `(${f1})`;
  const term2 = s2 < 0 ? `(-${f2})` : `(${f2})`;
  const term3 = s3 < 0 ? `(-${f3})` : `(${f3})`;
  return buildChoiceProblem({
    question: `PREDICT THE SIGN OF: ${term1} × ${term2} × ${term3}`,
    answer,
    distractors: ['POSITIVE', 'NEGATIVE', 'ZERO'].filter((c) => c !== answer),
    archetype: 'SIGN_PREDICTION',
    rng,
  });
};

const t12SpotTheGlitch: ConceptualGenerator = (rng = Math.random) => {
  const pair1: ReadonlyArray<readonly [number, number]> = [
    [2, 3],
    [3, 4],
    [2, 5],
    [3, 5],
  ];
  const pair2: ReadonlyArray<readonly [number, number]> = [
    [1, 2],
    [1, 4],
    [2, 7],
    [3, 7],
  ];
  const [n1, d1] = pick(pair1, rng);
  const [n2, d2] = pick(pair2, rng);

  if (rng() < 0.5) {
    return buildChoiceProblem({
      question: `SPOT THE GLITCH IN (-${n1}/${d1}) ÷ (${n2}/${d2}):`,
      promptLines: [
        `Step 1: Flip the first fraction to (-${d1}/${n1})`,
        `Step 2: Change ÷ to ×`,
        `Step 3: Multiply (-${d1}/${n1}) × (${n2}/${d2})`,
      ],
      answer: 'Step 1',
      distractors: ['Step 2', 'Step 3'],
      archetype: 'SPOT_THE_GLITCH',
      rng,
    });
  }

  return buildChoiceProblem({
    question: `SPOT THE GLITCH IN (-${n1}/${d1}) ÷ (-${n2}/${d2}):`,
    promptLines: [
      `Step 1: Rewrite as (-${n1}/${d1}) × (-${d2}/${n2})`,
      `Step 2: Multiply numerators and denominators`,
      `Step 3: Keep answer NEGATIVE because both were negative`,
    ],
    answer: 'Step 3',
    distractors: ['Step 1', 'Step 2'],
    archetype: 'SPOT_THE_GLITCH',
    rng,
  });
};

const t12BenchmarkCompare: ConceptualGenerator = (rng = Math.random) => {
  const cases: ReadonlyArray<{ question: string; answer: '<' | '=' | '>' }> = [
    { question: 'COMPARE: (1/2) × (3/4)  _  3/4', answer: '<' },
    { question: 'COMPARE: (2/3) × (4/5)  _  4/5', answer: '<' },
    { question: 'COMPARE: (-3/4) × 2  _  -3/4', answer: '<' },
    { question: 'COMPARE: (-2/5) × 3  _  -2/5', answer: '<' },
    { question: 'COMPARE: (-3/4) × (-1)  _  -3/4', answer: '>' },
    { question: 'COMPARE: (-1/2) × (-1/2)  _  -1/2', answer: '>' },
    { question: 'COMPARE: (3/5) × 1  _  3/5', answer: '=' },
    { question: 'COMPARE: (-2/3) × 1  _  -2/3', answer: '=' },
  ];
  const chosen = pick(cases, rng);
  return buildBenchmarkProblem(chosen);
};


// --- TIER 11 NEW TEMPLATES ---

const t11EffectOfChange: ConceptualGenerator = (rng = Math.random) => {
  const branch = randInt(0, 2, rng);
  if (branch === 0) {
    return buildChoiceProblem({
      question: `IN SIMPLE INTEREST I = Prt, IF TIME t DOUBLES, INTEREST I...`,
      answer: 'Doubles',
      distractors: ['Stays the same', 'Halves', 'Becomes 4× as large'],
      archetype: 'EFFECT_OF_CHANGE',
      rng,
    });
  }

  if (branch === 1) {
    return buildChoiceProblem({
      question: `IN I = Prt, IF PRINCIPAL P DOUBLES AND TIME t HALVES, INTEREST I...`,
      answer: 'Stays the same',
      distractors: ['Doubles', 'Halves', 'Becomes 4× as large'],
      archetype: 'EFFECT_OF_CHANGE',
      rng,
    });
  }

  return buildChoiceProblem({
    question: `IN I = Prt, IF BOTH RATE r AND TIME t DOUBLE, INTEREST I...`,
    answer: 'Becomes 4× as large',
    distractors: ['Doubles', 'Stays the same', 'Halves'],
    archetype: 'EFFECT_OF_CHANGE',
    rng,
  });
};

const t11BenchmarkCompare: ConceptualGenerator = (rng = Math.random) => {
  if (rng() < 0.5) {
    const k1 = randInt(2, 7, rng);
    const k2 = randInt(2, 7, rng);
    const x = randInt(3, 9, rng);
    return buildBenchmarkProblem({
      question: `AT x = ${x}, COMPARE: y = ${k1}x  _  y = ${k2}x`,
      answer: compareNumbers(k1 * x, k2 * x),
    });
  }

  const price = pick([40, 60, 80, 100], rng);
  const d1 = pick([10, 20, 25], rng);
  const d2 = pick([10, 20, 25], rng);
  return buildBenchmarkProblem({
    question: `COMPARE: $${price} AFTER ${d1}% OFF  _  $${price} AFTER ${d2}% OFF`,
    answer: compareNumbers(price * (100 - d1), price * (100 - d2)),
  });
};

const t11SpotTheGlitch: ConceptualGenerator = (rng = Math.random) => {
  if (rng() < 0.5) {
    const bill = pick([20, 40, 60, 80], rng);
    const pct = pick([15, 20], rng);
    return buildChoiceProblem({
      question: `SPOT THE GLITCH FINDING ${pct}% TIP ON $${bill}:`,
      promptLines: [
        `Step 1: Multiply $${bill} × ${pct} = $${bill * pct}`,
        `Step 2: Add tip to bill: $${bill} + $${bill * pct}`,
        `Step 3: Total = $${bill + bill * pct}`,
      ],
      answer: 'Step 1',
      distractors: ['Step 2', 'Step 3'],
      archetype: 'SPOT_THE_GLITCH',
      rng,
    });
  }

  const bill = pick([30, 50, 70, 90], rng);
  const tax = bill / 10;
  return buildChoiceProblem({
    question: `SPOT THE GLITCH ADDING 10% TAX TO $${bill}:`,
    promptLines: [
      `Step 1: Find 10% of $${bill} = $${tax}`,
      `Step 2: Subtract tax: $${bill} - $${tax}`,
      `Step 3: Total = $${bill - tax}`,
    ],
    answer: 'Step 2',
    distractors: ['Step 1', 'Step 3'],
    archetype: 'SPOT_THE_GLITCH',
    rng,
  });
};

// --- TIER 12 NEW TEMPLATES ---

const t12EffectOfChange: ConceptualGenerator = (rng = Math.random) => {
  const count = pick([3, 4, 5], rng);
  if (rng() < 0.5) {
    return buildChoiceProblem({
      question: `IN A PRODUCT OF ${count} NONZERO RATIONALS, FLIPPING 1 SIGN...`,
      answer: 'Flips the sign of the product',
      distractors: [
        'Keeps the sign unchanged',
        'Always makes it positive',
        'Makes the product 0',
      ],
      archetype: 'EFFECT_OF_CHANGE',
      rng,
    });
  }

  return buildChoiceProblem({
    question: `IN A PRODUCT OF ${count} NONZERO RATIONALS, FLIPPING 2 SIGNS...`,
    answer: 'Keeps the sign unchanged',
    distractors: [
      'Flips the sign of the product',
      'Always makes it negative',
      'Makes the product 0',
    ],
    archetype: 'EFFECT_OF_CHANGE',
    rng,
  });
};

const t12EquivalenceStructure: ConceptualGenerator = (rng = Math.random) => {
  const n1 = randInt(1, 5, rng);
  const d1 = randInt(n1 + 1, 7, rng);
  const secondFractionCandidates: Array<[number, number]> = [];
  for (let num = 2; num <= 5; num++) {
    for (let den = num + 1; den <= 8; den++) {
      if (n1 * den !== num * d1) {
        secondFractionCandidates.push([num, den]);
      }
    }
  }
  const [n2, d2] = pick(secondFractionCandidates, rng);
  if (rng() < 0.5) {
    return buildChoiceProblem({
      question: `WHICH EXPRESSION EQUALS (${n1}/${d1}) ÷ (-${n2}/${d2})?`,
      answer: `(${n1}/${d1}) × (-${d2}/${n2})`,
      distractors: [
        `(${d1}/${n1}) × (-${n2}/${d2})`,
        `(${n1}/${d1}) × (${d2}/${n2})`,
        `(${n1}/${d1}) × (-${n2}/${d2})`,
      ],
      archetype: 'EQUIVALENCE_STRUCTURE',
      rng,
    });
  }

  return buildChoiceProblem({
    question: `WHICH FRACTION IS NOT EQUIVALENT TO -(${n1}/${d1})?`,
    answer: `(-${n1})/(-${d1})`,
    distractors: [`(-${n1})/${d1}`, `${n1}/(-${d1})`, `-${n1}/${d1}`],
    archetype: 'EQUIVALENCE_STRUCTURE',
    rng,
  });
};

const t12FirstStepStrategy: ConceptualGenerator = (rng = Math.random) => {
  const a = randInt(2, 5, rng);
  const b = randInt(3, 7, rng);
  const c = randInt(2, 6, rng);
  if (rng() < 0.5) {
    return buildChoiceProblem({
      question: `BEST FIRST MOVE FOR (-1/${a}) × (-1/${b}) × (1/${c}):`,
      answer: 'Count negatives to determine the final sign',
      distractors: [
        'Find a common denominator first',
        'Add all three denominators',
        'Flip the first fraction',
      ],
      archetype: 'FIRST_STEP_STRATEGY',
      rng,
    });
  }

  return buildChoiceProblem({
    question: `BEST FIRST MOVE FOR (-${a}/${b}) ÷ (${c}/${b + 1}):`,
    answer: 'Multiply by the reciprocal of the second fraction',
    distractors: [
      'Flip the first fraction and multiply',
      'Divide numerators and add denominators',
      'Find a common denominator first',
    ],
    archetype: 'FIRST_STEP_STRATEGY',
    rng,
  });
};


// ============================================================================
// TIER 13: EXPRESSION_NEXUS (Factoring, Neg-Coeff Equations, Inequalities)
// ============================================================================

const t13EquivalenceStructure: ConceptualGenerator = (rng = Math.random) => {
  const a = randInt(2, 6, rng);
  const b = pick([2, 3, 4, 5, 6, 7].filter((v) => v !== a), rng);
  const c = a * b;
  return buildChoiceProblem({
    question: `WHICH EXPRESSION EQUALS ${a}x + ${c}?`,
    answer: `${a}(x + ${b})`,
    distractors: [`${a}(x + ${c})`, `${b}(x + ${a})`, `${a}x + ${b}`],
    archetype: 'EQUIVALENCE_STRUCTURE',
    rng,
  });
};

const t13SpotTheGlitch: ConceptualGenerator = (rng = Math.random) => {
  const a = randInt(2, 5, rng);
  const bound = randInt(2, 6, rng);
  const rhs = -a * bound;
  return buildChoiceProblem({
    question: 'SPOT THE GLITCH:',
    promptLines: [
      `Solve: -${a}x > ${rhs}`,
      `Step 1: Divide both sides by -${a}`,
      `Step 2: x > ${bound}`,
    ],
    answer: 'Forgot to flip > to < when dividing by a negative',
    distractors: [
      `Should have multiplied by -${a} instead`,
      'No glitch — the inequality sign stays the same',
    ],
    archetype: 'SPOT_THE_GLITCH',
    rng,
  });
};

const t13FirstStepStrategy: ConceptualGenerator = (rng = Math.random) => {
  const a = randInt(2, 5, rng);
  const b = randInt(3, 9, rng);
  const rhs = randInt(12, 25, rng);
  return buildChoiceProblem({
    question: `BEST FIRST MOVE TO SOLVE -${a}x + ${b} = ${rhs}:`,
    answer: `Subtract ${b} from both sides`,
    distractors: [
      `Add ${a} to both sides`,
      `Multiply both sides by ${b}`,
      `Divide only ${rhs} by -${a}`,
    ],
    archetype: 'FIRST_STEP_STRATEGY',
    rng,
  });
};

const t13SignPrediction: ConceptualGenerator = (rng = Math.random) => {
  const a = randInt(2, 7, rng);
  const rhsPositive = rng() < 0.5;
  const val = randInt(2, 6, rng) * a;
  const rhs = rhsPositive ? val : -val;
  return buildChoiceProblem({
    question: `IN -${a}x = ${rhs}, THE SOLUTION x MUST BE...`,
    answer: rhsPositive ? 'Negative' : 'Positive',
    distractors: [rhsPositive ? 'Positive' : 'Negative', 'Zero'],
    archetype: 'SIGN_PREDICTION',
    rng,
  });
};

const t13EffectOfChange: ConceptualGenerator = (rng = Math.random) => {
  const k = randInt(2, 6, rng);
  return buildChoiceProblem({
    question: `IF YOU DIVIDE BOTH SIDES OF AN INEQUALITY BY -${k}, THE SIGN...`,
    answer: 'Reverses direction',
    distractors: ['Stays the same', 'Becomes an equals sign', 'Turns into 0'],
    archetype: 'EFFECT_OF_CHANGE',
    rng,
  });
};

const t13BenchmarkCompare: ConceptualGenerator = (rng = Math.random) => {
  const a = randInt(2, 5, rng);
  const b = randInt(2, 6, rng);
  const x = randInt(1, 4, rng);
  const lhs = a * (x + b);
  const rhs = pick([a * x + b, lhs, lhs + a], rng);
  const rhsLabel = rhs === a * x + b ? `${a}x + ${b}` : rhs === lhs ? `${a}x + ${a * b}` : `${a}x + ${a * b + a}`;
  return buildBenchmarkProblem({
    question: `WHEN x = ${x}, COMPARE: ${a}(x + ${b})  _  ${rhsLabel}`,
    answer: compareNumbers(lhs, rhs),
  });
};

// ============================================================================
// TIER 14: PROBABILITY_GRID (Probability, Sample Spaces, MAD, Sampling)
// ============================================================================

const t14BenchmarkCompare: ConceptualGenerator = (rng = Math.random) => {
  const total = pick([8, 10, 12], rng);
  const half = total / 2;
  const fav = pick([half - 2, half - 1, half, half + 1, half + 2], rng);
  return buildBenchmarkProblem({
    question: `COMPARE PROBABILITY: ${fav}/${total}  _  1/2`,
    answer: compareNumbers(fav, half),
  });
};

const t14MagnitudeEstimation: ConceptualGenerator = (rng = Math.random) => {
  const trials = pick([100, 200, 400], rng);
  const expected = trials / 4;
  return buildChoiceProblem({
    question: `P(HIT) = 1/4. IN ${trials} TRIALS, EXPECTED HITS IS CLOSEST TO:`,
    answer: `${expected}`,
    distractors: [`${trials / 2}`, `${trials}`, `${Math.max(4, Math.floor(expected / 5))}`],
    archetype: 'MAGNITUDE_ESTIMATION',
    rng,
  });
};

const t14EffectOfChange: ConceptualGenerator = (rng = Math.random) => {
  const extra = randInt(15, 30, rng);
  return buildChoiceProblem({
    question: `IF ALL DATA POINTS SPREAD ${extra} UNITS FURTHER FROM THE MEAN, MAD...`,
    answer: 'Increases',
    distractors: ['Decreases', 'Stays exactly the same', 'Becomes negative'],
    archetype: 'EFFECT_OF_CHANGE',
    rng,
  });
};

const t14SpotTheGlitch: ConceptualGenerator = (rng = Math.random) => {
  const a = randInt(3, 5, rng);
  const b = randInt(4, 6, rng);
  return buildChoiceProblem({
    question: 'SPOT THE GLITCH:',
    promptLines: [
      `Find total outcomes for ${a} shirts and ${b} pants.`,
      `Step 1: Add ${a} + ${b} = ${a + b} outfits.`,
    ],
    answer: 'Should multiply choices instead of adding them',
    distractors: [
      'Should subtract the smaller number',
      'No glitch — adding gives total combinations',
    ],
    archetype: 'SPOT_THE_GLITCH',
    rng,
  });
};

const t14EquivalenceStructure: ConceptualGenerator = (rng = Math.random) => {
  const pairs: Array<[string, string, string, string]> = [
    ['1/4', '25%', '40%', '14%'],
    ['1/2', '50%', '20%', '12%'],
    ['3/4', '75%', '34%', '43%'],
    ['1/5', '20%', '50%', '15%'],
  ];
  const [frac, pct, d1, d2] = pick(pairs, rng);
  return buildChoiceProblem({
    question: `WHICH PERCENT EQUALS A PROBABILITY OF ${frac}?`,
    answer: pct,
    distractors: [d1, d2, '100%'],
    archetype: 'EQUIVALENCE_STRUCTURE',
    rng,
  });
};

const t14FirstStepStrategy: ConceptualGenerator = (rng = Math.random) => {
  const m = randInt(5, 10, rng);
  return buildChoiceProblem({
    question: `BEST FIRST STEP TO FIND MAD OF [${m - 2}, ${m}, ${m}, ${m + 2}]:`,
    answer: 'Find the mean of the dataset',
    distractors: [
      'Multiply all four numbers together',
      'Drop the largest value first',
      'Square every value in the list',
    ],
    archetype: 'FIRST_STEP_STRATEGY',
    rng,
  });
};

// ============================================================================
// TIER 15: GEOMETRY_VAULT (Scale Drawings, Circles, Prisms/Pyramids, SA)
// ============================================================================

const t15EffectOfChange: ConceptualGenerator = (rng = Math.random) => {
  const askArea = rng() < 0.5;
  return buildChoiceProblem({
    question: askArea
      ? 'IF YOU DOUBLE A CIRCLE’S RADIUS, ITS AREA BECOMES...'
      : 'IF YOU DOUBLE A CIRCLE’S RADIUS, ITS CIRCUMFERENCE BECOMES...',
    answer: askArea ? '4× as large' : '2× as large',
    distractors: askArea
      ? ['2× as large', 'Half as large', 'Unchanged']
      : ['4× as large', 'Half as large', '8× as large'],
    archetype: 'EFFECT_OF_CHANGE',
    rng,
  });
};

const t15MagnitudeEstimation: ConceptualGenerator = (rng = Math.random) => {
  const r = pick([3, 4, 5], rng);
  const est = 3 * r * r;
  return buildChoiceProblem({
    question: `A CIRCLE HAS RADIUS ${r}. USING π ≈ 3, ITS AREA IS CLOSEST TO:`,
    answer: `${est}`,
    distractors: [`${3 * r}`, `${2 * r}`, `${est * 4}`],
    archetype: 'MAGNITUDE_ESTIMATION',
    rng,
  });
};

const t15BenchmarkCompare: ConceptualGenerator = (rng = Math.random) => {
  const base = pick([6, 9, 12], rng);
  const pyrH = pick([6, 9, 12], rng);
  const prismH = pick([pyrH / 3 - 1, pyrH / 3, pyrH / 3 + 2], rng);
  const pyrVol = (base * pyrH) / 3;
  const prismVol = base * prismH;
  return buildBenchmarkProblem({
    question: `COMPARE: PYRAMID VOL (B=${base}, h=${pyrH})  _  PRISM VOL (B=${base}, h=${prismH})`,
    answer: compareNumbers(pyrVol, prismVol),
  });
};

const t15SpotTheGlitch: ConceptualGenerator = (rng = Math.random) => {
  const r = randInt(3, 6, rng);
  const d = 2 * r;
  return buildChoiceProblem({
    question: 'SPOT THE GLITCH:',
    promptLines: [
      `Find area of a circle with diameter ${d} (π ≈ 3).`,
      `Step 1: Plug ${d} into A = 3 × ${d}² = ${3 * d * d}.`,
    ],
    answer: `Used diameter (${d}) instead of radius (${r})`,
    distractors: [
      'Should have used 2 × diameter instead',
      'No glitch — area uses diameter squared',
    ],
    archetype: 'SPOT_THE_GLITCH',
    rng,
  });
};

const t15EquivalenceStructure: ConceptualGenerator = (rng = Math.random) => {
  const scale = randInt(3, 8, rng);
  const cm = pick([2, 3, 4, 5, 6].filter((v) => v !== scale), rng);
  return buildChoiceProblem({
    question: `SCALE IS 1 cm = ${scale} m. WHICH EXPRESSION GIVES ACTUAL METERS FOR ${cm} cm?`,
    answer: `${cm} × ${scale}`,
    distractors: [`${cm} + ${scale}`, `${scale} ÷ ${cm}`, `${cm} ÷ ${scale}`],
    archetype: 'EQUIVALENCE_STRUCTURE',
    rng,
  });
};

const t15FirstStepStrategy: ConceptualGenerator = (rng = Math.random) => {
  const s = randInt(3, 7, rng);
  return buildChoiceProblem({
    question: `BEST FIRST MOVE FOR SURFACE AREA OF A CUBE WITH SIDE ${s}:`,
    answer: `Find one square face area (${s} × ${s})`,
    distractors: [
      `Cube the side length (${s} × ${s} × ${s})`,
      `Add 6 + ${s}`,
      `Divide ${s} by 6`,
    ],
    archetype: 'FIRST_STEP_STRATEGY',
    rng,
  });
};


export const GRADE7_TAGGED_CONCEPTUAL_GENERATORS: Record<number, readonly TaggedConceptualGenerator[]> = {
  11: [
    { id: 't11-quadrant', archetype: 'VISUAL_QUADRANT', generate: t11VisualQuadrant },
    { id: 't11-mag-est', archetype: 'MAGNITUDE_ESTIMATION', generate: t11MagnitudeEstimation },
    { id: 't11-equiv', archetype: 'EQUIVALENCE_STRUCTURE', generate: t11EquivalenceStructure },
    { id: 't11-effect', archetype: 'EFFECT_OF_CHANGE', generate: t11EffectOfChange },
    { id: 't11-bench', archetype: 'BENCHMARK_COMPARE', generate: t11BenchmarkCompare },
    { id: 't11-glitch', archetype: 'SPOT_THE_GLITCH', generate: t11SpotTheGlitch },
  ],
  12: [
    { id: 't12-sign', archetype: 'SIGN_PREDICTION', generate: t12SignPrediction },
    { id: 't12-glitch', archetype: 'SPOT_THE_GLITCH', generate: t12SpotTheGlitch },
    { id: 't12-bench', archetype: 'BENCHMARK_COMPARE', generate: t12BenchmarkCompare },
    { id: 't12-effect', archetype: 'EFFECT_OF_CHANGE', generate: t12EffectOfChange },
    { id: 't12-equiv', archetype: 'EQUIVALENCE_STRUCTURE', generate: t12EquivalenceStructure },
    { id: 't12-first-step', archetype: 'FIRST_STEP_STRATEGY', generate: t12FirstStepStrategy },
  ],
  13: [
    { id: 't13-equiv', archetype: 'EQUIVALENCE_STRUCTURE', generate: t13EquivalenceStructure },
    { id: 't13-glitch', archetype: 'SPOT_THE_GLITCH', generate: t13SpotTheGlitch },
    { id: 't13-first-step', archetype: 'FIRST_STEP_STRATEGY', generate: t13FirstStepStrategy },
    { id: 't13-sign', archetype: 'SIGN_PREDICTION', generate: t13SignPrediction },
    { id: 't13-effect', archetype: 'EFFECT_OF_CHANGE', generate: t13EffectOfChange },
    { id: 't13-bench', archetype: 'BENCHMARK_COMPARE', generate: t13BenchmarkCompare },
  ],
  14: [
    { id: 't14-bench', archetype: 'BENCHMARK_COMPARE', generate: t14BenchmarkCompare },
    { id: 't14-mag', archetype: 'MAGNITUDE_ESTIMATION', generate: t14MagnitudeEstimation },
    { id: 't14-effect', archetype: 'EFFECT_OF_CHANGE', generate: t14EffectOfChange },
    { id: 't14-glitch', archetype: 'SPOT_THE_GLITCH', generate: t14SpotTheGlitch },
    { id: 't14-equiv', archetype: 'EQUIVALENCE_STRUCTURE', generate: t14EquivalenceStructure },
    { id: 't14-first-step', archetype: 'FIRST_STEP_STRATEGY', generate: t14FirstStepStrategy },
  ],
  15: [
    { id: 't15-effect', archetype: 'EFFECT_OF_CHANGE', generate: t15EffectOfChange },
    { id: 't15-mag', archetype: 'MAGNITUDE_ESTIMATION', generate: t15MagnitudeEstimation },
    { id: 't15-bench', archetype: 'BENCHMARK_COMPARE', generate: t15BenchmarkCompare },
    { id: 't15-glitch', archetype: 'SPOT_THE_GLITCH', generate: t15SpotTheGlitch },
    { id: 't15-equiv', archetype: 'EQUIVALENCE_STRUCTURE', generate: t15EquivalenceStructure },
    { id: 't15-first-step', archetype: 'FIRST_STEP_STRATEGY', generate: t15FirstStepStrategy },
  ],
};
