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
// TIER 6: Clean Decimals & Fraction ↔ Decimal
// ============================================================================

const t6MagnitudeEstimation: ConceptualGenerator = (rng = Math.random) => {
  let m = randInt(2, 8, rng);
  let n = randInt(2, 7, rng);
  if (m * n < 10) {
    m = randInt(4, 8, rng);
    n = randInt(3, 7, rng);
  }
  const d1 = pick([-2, -1, 1, 2], rng);
  const d2 = pick([-2, -1, 1, 2], rng);
  const x = (m + d1 / 10).toFixed(1);
  const y = (n + d2 / 10).toFixed(1);
  const est = m * n;

  return buildChoiceProblem({
    question: `ESTIMATE: ${x} × ${y} IS CLOSEST TO...`,
    answer: `${est}`,
    distractors: [`${(est / 10).toFixed(1)}`, `${est * 10}`, `${est * 100}`],
    archetype: 'MAGNITUDE_ESTIMATION',
    rng,
  });
};

const t6BenchmarkCompare: ConceptualGenerator = (rng = Math.random) => {
  const decimals: ReadonlyArray<readonly [string, number, number]> = [
    ['0.25', 1, 4],
    ['0.4', 2, 5],
    ['0.5', 1, 2],
    ['0.6', 3, 5],
    ['0.75', 3, 4],
    ['0.8', 4, 5],
  ];
  const fractions: ReadonlyArray<readonly [string, number, number]> = [
    ['1/4', 1, 4],
    ['1/3', 1, 3],
    ['2/5', 2, 5],
    ['1/2', 1, 2],
    ['3/5', 3, 5],
    ['2/3', 2, 3],
    ['3/4', 3, 4],
    ['4/5', 4, 5],
  ];
  const [decStr, dn, dd] = pick(decimals, rng);
  const [fracStr, fn, fd] = pick(fractions, rng);

  return buildBenchmarkProblem({
    question: `COMPARE: ${decStr}  _  ${fracStr}`,
    answer: compareNumbers(dn * fd, fn * dd),
  });
};

const t6SpotTheGlitch: ConceptualGenerator = (rng = Math.random) => {
  const whole = randInt(2, 8, rng);
  const tenths = randInt(2, 5, rng);
  const hundredths = pick([15, 25, 35, 45], rng);
  const wrongDec = tenths + hundredths;

  if (rng() < 0.5) {
    return buildChoiceProblem({
      question: `SPOT THE GLITCH IN ${whole}.${tenths} + 0.${hundredths}:`,
      promptLines: [
        `Step 1: Keep the ones digit ${whole}`,
        `Step 2: Add decimal digits ${tenths} + ${hundredths} = ${wrongDec}`,
        `Step 3: Write result ${whole}.${wrongDec}`,
      ],
      answer: 'Step 2',
      distractors: ['Step 1', 'Step 3'],
      archetype: 'SPOT_THE_GLITCH',
      rng,
    });
  }

  return buildChoiceProblem({
    question: `SPOT THE GLITCH IN ${whole}.${tenths} + 0.${hundredths}:`,
    promptLines: [
      `Step 1: Rewrite ${whole}.${tenths} as ${whole}.0${tenths}`,
      `Step 2: Add hundredths 0${tenths} + ${hundredths}`,
      `Step 3: Keep ones digit ${whole}`,
    ],
    answer: 'Step 1',
    distractors: ['Step 2', 'Step 3'],
    archetype: 'SPOT_THE_GLITCH',
    rng,
  });
};

// ============================================================================
// TIER 7: Ratios, Unit Rates, Benchmark Percentages
// ============================================================================

const t7BenchmarkCompare: ConceptualGenerator = (rng = Math.random) => {
  const q1 = randInt(2, 5, rng);
  const q2 = randInt(2, 6, rng);
  const unit1 = randInt(3, 9, rng);
  const mode = pick(['LT', 'EQ', 'GT'] as const, rng);
  const unit2 =
    mode === 'EQ'
      ? unit1
      : mode === 'LT'
        ? unit1 + randInt(1, 3, rng)
        : Math.max(2, unit1 - randInt(1, 3, rng));

  return buildBenchmarkProblem({
    question: `COMPARE UNIT COST: $${unit1 * q1} FOR ${q1}  _  $${unit2 * q2} FOR ${q2}`,
    answer: compareNumbers(unit1, unit2),
  });
};

const t7MagnitudeEstimation: ConceptualGenerator = (rng = Math.random) => {
  const cases: ReadonlyArray<{ pct: number; total: number; est: number }> = [
    { pct: 24, total: 200, est: 50 },
    { pct: 26, total: 400, est: 100 },
    { pct: 49, total: 120, est: 60 },
    { pct: 51, total: 80, est: 40 },
    { pct: 11, total: 300, est: 30 },
    { pct: 9, total: 500, est: 50 },
    { pct: 74, total: 200, est: 150 },
    { pct: 76, total: 400, est: 300 },
  ];
  const { pct, total, est } = pick(cases, rng);

  return buildChoiceProblem({
    question: `ESTIMATE: ${pct}% OF ${total} IS CLOSEST TO...`,
    answer: formatNumber(est),
    distractors: [
      formatNumber(est / 10),
      formatNumber(est * 10),
      formatNumber(total + est),
    ],
    archetype: 'MAGNITUDE_ESTIMATION',
    rng,
  });
};

const t7EquivalenceStructure: ConceptualGenerator = (rng = Math.random) => {
  const baseRatios: ReadonlyArray<readonly [number, number]> = [
    [1, 2],
    [1, 3],
    [2, 3],
    [1, 4],
    [3, 4],
    [2, 5],
    [3, 5],
    [4, 5],
    [2, 7],
    [3, 7],
  ];
  const [a, b] = pick(baseRatios, rng);
  const k = randInt(2, 5, rng);

  return buildChoiceProblem({
    question: `WHICH RATIO IS EQUIVALENT TO ${a}:${b}?`,
    answer: `${a * k}:${b * k}`,
    distractors: [`${a + k}:${b + k}`, `${b * k}:${a * k}`, `${a * k}:${b}`],
    archetype: 'EQUIVALENCE_STRUCTURE',
    rng,
  });
};

// ============================================================================
// TIER 8: Signed Integers, Absolute Value, 4-Quadrant Grid
// ============================================================================

const t8SignPrediction: ConceptualGenerator = (rng = Math.random) => {
  const a = randInt(-18, 18, rng) || 5;
  const b = randInt(-18, 18, rng) || -7;
  const useSub = rng() < 0.5;
  const value = useSub ? a - b : a + b;
  const expr = useSub ? `${a} - (${b})` : `${a} + (${b})`;
  const answer = value > 0 ? 'POSITIVE' : value < 0 ? 'NEGATIVE' : 'ZERO';
  const distractors = ['POSITIVE', 'NEGATIVE', 'ZERO'].filter((c) => c !== answer);

  return buildChoiceProblem({
    question: `PREDICT THE SIGN OF: ${expr}`,
    answer,
    distractors,
    archetype: 'SIGN_PREDICTION',
    rng,
  });
};

const t8VisualQuadrant: ConceptualGenerator = (rng = Math.random) => {
  const xSign = rng() < 0.5 ? 1 : -1;
  const ySign = rng() < 0.5 ? 1 : -1;
  const x = xSign * randInt(1, 9, rng);
  const y = ySign * randInt(1, 9, rng);
  const answer =
    x > 0 && y > 0
      ? 'Quadrant I'
      : x < 0 && y > 0
        ? 'Quadrant II'
        : x < 0 && y < 0
          ? 'Quadrant III'
          : 'Quadrant IV';
  const distractors = ['Quadrant I', 'Quadrant II', 'Quadrant III', 'Quadrant IV'].filter(
    (q) => q !== answer
  );

  return buildChoiceProblem({
    question: `WHICH QUADRANT CONTAINS THE POINT (${x}, ${y})?`,
    answer,
    distractors,
    archetype: 'VISUAL_QUADRANT',
    rng,
  });
};

const t8BenchmarkCompare: ConceptualGenerator = (rng = Math.random) => {
  if (rng() < 0.5) {
    const a = -randInt(2, 15, rng);
    const b = -randInt(2, 15, rng);
    return buildBenchmarkProblem({
      question: `COMPARE: ${a}  _  ${b}`,
      answer: compareNumbers(a, b),
    });
  }

  const a = -randInt(2, 15, rng);
  const b = randInt(2, 15, rng);
  if (rng() < 0.5) {
    return buildBenchmarkProblem({
      question: `COMPARE: |${a}|  _  |${b}|`,
      answer: compareNumbers(Math.abs(a), Math.abs(b)),
    });
  }
  return buildBenchmarkProblem({
    question: `COMPARE: |${a}|  _  ${a}`,
    answer: compareNumbers(Math.abs(a), a),
  });
};

// ============================================================================
// TIER 9: Exponents, PEMDAS, Linear Expressions, 1-Step Equations
// ============================================================================

const t9FirstStepStrategy: ConceptualGenerator = (rng = Math.random) => {
  const a = randInt(2, 9, rng);
  const x = randInt(2, 10, rng);
  const form = pick(['ADD', 'SUB', 'MUL', 'DIV'] as const, rng);

  let eq: string;
  let answer: string;
  if (form === 'ADD') {
    eq = `x + ${a} = ${x + a}`;
    answer = `Subtract ${a}`;
  } else if (form === 'SUB') {
    eq = `x - ${a} = ${x}`;
    answer = `Add ${a}`;
  } else if (form === 'MUL') {
    eq = `${a}x = ${a * x}`;
    answer = `Divide by ${a}`;
  } else {
    eq = `x / ${a} = ${x}`;
    answer = `Multiply by ${a}`;
  }

  const allChoices = [`Add ${a}`, `Subtract ${a}`, `Multiply by ${a}`, `Divide by ${a}`];
  return buildChoiceProblem({
    question: `BEST FIRST MOVE TO SOLVE ${eq}?`,
    answer,
    distractors: allChoices.filter((c) => c !== answer),
    archetype: 'FIRST_STEP_STRATEGY',
    rng,
  });
};

const t9SpotTheGlitch: ConceptualGenerator = (rng = Math.random) => {
  if (rng() < 0.5) {
    const a = randInt(2, 9, rng);
    const b = randInt(2, 7, rng);
    const c = randInt(2, 6, rng);
    const wrongSum = a + b;

    return buildChoiceProblem({
      question: `SPOT THE GLITCH IN ${a} + ${b} × ${c}:`,
      promptLines: [
        `Step 1: Add first: ${a} + ${b} = ${wrongSum}`,
        `Step 2: Multiply: ${wrongSum} × ${c} = ${wrongSum * c}`,
        `Step 3: Output ${wrongSum * c}`,
      ],
      answer: 'Step 1',
      distractors: ['Step 2', 'Step 3'],
      archetype: 'SPOT_THE_GLITCH',
      rng,
    });
  }

  const base = randInt(3, 9, rng);
  const addend = randInt(2, 8, rng);
  const wrongPow = base * 2;
  return buildChoiceProblem({
    question: `SPOT THE GLITCH IN ${base}² + ${addend}:`,
    promptLines: [
      `Step 1: Identify exponent on ${base}²`,
      `Step 2: Compute ${base}² = ${base} × 2 = ${wrongPow}`,
      `Step 3: Add ${wrongPow} + ${addend} = ${wrongPow + addend}`,
    ],
    answer: 'Step 2',
    distractors: ['Step 1', 'Step 3'],
    archetype: 'SPOT_THE_GLITCH',
    rng,
  });
};

const t9EquivalenceStructure: ConceptualGenerator = (rng = Math.random) => {
  const k = randInt(2, 7, rng);
  const a = randInt(2, 9, rng);
  const sign = rng() < 0.5 ? '+' : '-';

  return buildChoiceProblem({
    question: `WHICH EXPRESSION EQUALS ${k}(x ${sign} ${a})?`,
    answer: `${k}x ${sign} ${k * a}`,
    distractors: [`${k}x ${sign} ${a}`, `x ${sign} ${k * a}`, `${k + a}x`],
    archetype: 'EQUIVALENCE_STRUCTURE',
    rng,
  });
};

// ============================================================================
// TIER 10: 2-Step Equations, Inequalities, Area, Statistics
// ============================================================================

const t10FirstStepStrategy: ConceptualGenerator = (rng = Math.random) => {
  const a = randInt(2, 8, rng);
  const b = randInt(2, 12, rng);
  const x = randInt(2, 9, rng);
  const isAdd = rng() < 0.5;
  const eq = isAdd ? `${a}x + ${b} = ${a * x + b}` : `${a}x - ${b} = ${a * x - b}`;
  const answer = isAdd ? `Subtract ${b}` : `Add ${b}`;

  const allChoices = [`Subtract ${b}`, `Add ${b}`, `Divide by ${a}`, `Multiply by ${a}`];
  return buildChoiceProblem({
    question: `BEST FIRST MOVE TO SOLVE ${eq}?`,
    answer,
    distractors: allChoices.filter((c) => c !== answer),
    archetype: 'FIRST_STEP_STRATEGY',
    rng,
  });
};

const t10SpotTheGlitch: ConceptualGenerator = (rng = Math.random) => {
  const a = randInt(2, 6, rng);
  const b = randInt(2, 9, rng);
  const x = randInt(2, 8, rng);
  const c = a * x + b;

  if (rng() < 0.5) {
    const wrongRhs = c + b;
    return buildChoiceProblem({
      question: `SPOT THE GLITCH IN SOLVING ${a}x + ${b} = ${c}:`,
      promptLines: [
        `Step 1: Add ${b} to both sides -> ${a}x = ${wrongRhs}`,
        `Step 2: Divide both sides by ${a}`,
        `Step 3: Report value of x`,
      ],
      answer: 'Step 1',
      distractors: ['Step 2', 'Step 3'],
      archetype: 'SPOT_THE_GLITCH',
      rng,
    });
  }

  const rhs = a * x;
  return buildChoiceProblem({
    question: `SPOT THE GLITCH IN SOLVING ${a}x + ${b} = ${c}:`,
    promptLines: [
      `Step 1: Subtract ${b} from both sides -> ${a}x = ${rhs}`,
      `Step 2: Multiply both sides by ${a} -> x = ${rhs * a}`,
      `Step 3: Report x = ${rhs * a}`,
    ],
    answer: 'Step 2',
    distractors: ['Step 1', 'Step 3'],
    archetype: 'SPOT_THE_GLITCH',
    rng,
  });
};

const t10VisualQuadrant: ConceptualGenerator = (rng = Math.random) => {
  if (rng() < 0.5) {
    const b = randInt(4, 12, rng);
    const h = randInt(4, 10, rng);
    return buildChoiceProblem({
      question: `A TRIANGLE AND PARALLELOGRAM SHARE BASE ${b} AND HEIGHT ${h}. THE TRIANGLE'S AREA IS...`,
      answer: 'Half as large',
      distractors: ['Equal', 'Twice as large', 'One-fourth as large'],
      archetype: 'VISUAL_QUADRANT',
      rng,
    });
  }

  const base = randInt(4, 10, rng);
  const outlier = base + randInt(25, 50, rng);
  return buildChoiceProblem({
    question: `DATA [${base}, ${base + 1}, ${base + 2}] ADDS OUTLIER ${outlier}. THE MEAN...`,
    answer: 'Increases',
    distractors: ['Decreases', 'Stays the same', 'Becomes zero'],
    archetype: 'VISUAL_QUADRANT',
    rng,
  });
};


// --- TIER 6 NEW TEMPLATES ---

const t6EffectOfChange: ConceptualGenerator = (rng = Math.random) => {
  const whole = randInt(1, 9, rng);
  const tenths = randInt(1, 9, rng);
  const numStr = `${whole}.${tenths}`;
  const cases = [
    {
      op: '× 10',
      answer: '1 place right',
      distractors: ['1 place left', '2 places right', 'Does not move'],
    },
    {
      op: '× 100',
      answer: '2 places right',
      distractors: ['1 place right', '2 places left', 'Does not move'],
    },
    {
      op: '÷ 10',
      answer: '1 place left',
      distractors: ['1 place right', '2 places left', 'Does not move'],
    },
    {
      op: '÷ 100',
      answer: '2 places left',
      distractors: ['1 place left', '2 places right', 'Does not move'],
    },
  ];
  const chosen = pick(cases, rng);
  return buildChoiceProblem({
    question: `FOR ${numStr} ${chosen.op}, THE DECIMAL POINT SHIFTS...`,
    answer: chosen.answer,
    distractors: chosen.distractors,
    archetype: 'EFFECT_OF_CHANGE',
    rng,
  });
};

const t6EquivalenceStructure: ConceptualGenerator = (rng = Math.random) => {
  const cases = [
    { dec: '0.25', answer: '1/4', distractors: ['2/5', '1/25', '1/5'] },
    { dec: '0.75', answer: '3/4', distractors: ['7/5', '3/5', '7/10'] },
    { dec: '0.2', answer: '1/5', distractors: ['1/2', '2/5', '1/20'] },
    { dec: '0.4', answer: '2/5', distractors: ['1/4', '4/5', '1/40'] },
    { dec: '0.6', answer: '3/5', distractors: ['1/6', '6/100', '2/3'] },
    { dec: '0.5', answer: '1/2', distractors: ['1/5', '5/100', '2/5'] },
    { dec: '0.8', answer: '4/5', distractors: ['1/8', '8/100', '3/4'] },
  ];
  const chosen = pick(cases, rng);
  return buildChoiceProblem({
    question: `WHICH SIMPLIFIED FRACTION EQUALS ${chosen.dec}?`,
    answer: chosen.answer,
    distractors: chosen.distractors,
    archetype: 'EQUIVALENCE_STRUCTURE',
    rng,
  });
};

const t6FirstStepStrategy: ConceptualGenerator = (rng = Math.random) => {
  const a = `${randInt(2, 9, rng)}.${randInt(1, 9, rng)}`;
  const b = `0.${randInt(11, 89, rng)}`;
  if (rng() < 0.5) {
    return buildChoiceProblem({
      question: `BEST FIRST MOVE FOR ${a} + ${b}:`,
      answer: 'Line up the decimal points vertically',
      distractors: [
        'Line up the rightmost digits',
        'Count total decimal places first',
        'Ignore the decimal points completely',
      ],
      archetype: 'FIRST_STEP_STRATEGY',
      rng,
    });
  }

  return buildChoiceProblem({
    question: `HOW DO YOU PLACE THE DECIMAL IN ${a} × ${b}?`,
    answer: 'Count total decimal places in both factors',
    distractors: [
      'Line up the decimal points before multiplying',
      'Always keep 1 decimal place',
      'Move the decimal point 1 place right',
    ],
    archetype: 'FIRST_STEP_STRATEGY',
    rng,
  });
};

// --- TIER 7 NEW TEMPLATES ---

const t7EffectOfChange: ConceptualGenerator = (rng = Math.random) => {
  if (rng() < 0.5) {
    const pct = pick([15, 20, 25, 30], rng);
    return buildChoiceProblem({
      question: `IF A TOTAL DOUBLES, THEN ${pct}% OF THAT TOTAL...`,
      answer: 'Doubles',
      distractors: ['Stays the same', 'Halves', 'Becomes 4× as large'],
      archetype: 'EFFECT_OF_CHANGE',
      rng,
    });
  }

  const a = randInt(2, 5, rng);
  const b = randInt(3, 7, rng);
  const scale = pick([2, 3, 4], rng);
  return buildChoiceProblem({
    question: `IF YOU MULTIPLY BOTH TERMS OF ${a}:${b} BY ${scale}, THE UNIT RATE...`,
    answer: 'Stays the same',
    distractors: [
      `Becomes ${scale}× as large`,
      `Divides by ${scale}`,
      `Increases by ${scale}`,
    ],
    archetype: 'EFFECT_OF_CHANGE',
    rng,
  });
};

const t7SpotTheGlitch: ConceptualGenerator = (rng = Math.random) => {
  const a = randInt(2, 5, rng);
  const b = a + randInt(1, 4, rng);
  const addK = randInt(2, 5, rng);
  return buildChoiceProblem({
    question: `SPOT THE GLITCH MAKING AN EQUIVALENT RATIO TO ${a}:${b}:`,
    promptLines: [
      `Step 1: Start with ratio ${a}:${b}`,
      `Step 2: Add ${addK} to both terms: (${a}+${addK}):(${b}+${addK})`,
      `Step 3: Write equivalent ratio ${a + addK}:${b + addK}`,
    ],
    answer: 'Step 2',
    distractors: ['Step 1', 'Step 3'],
    archetype: 'SPOT_THE_GLITCH',
    rng,
  });
};

const t7FirstStepStrategy: ConceptualGenerator = (rng = Math.random) => {
  if (rng() < 0.5) {
    const pct = pick([15, 20, 30, 40], rng);
    const total = pick([60, 80, 120, 140, 240], rng);
    return buildChoiceProblem({
      question: `FASTEST MENTAL FIRST STEP FOR ${pct}% OF ${total}:`,
      answer: `Find 10% of ${total} first`,
      distractors: [
        `Divide ${total} by ${pct}`,
        `Add ${pct} to ${total}`,
        `Multiply ${total} by ${pct}`,
      ],
      archetype: 'FIRST_STEP_STRATEGY',
      rng,
    });
  }

  const qty = pick([4, 5, 6, 8], rng);
  const cost = qty * randInt(3, 7, rng);
  return buildChoiceProblem({
    question: `${qty} CORES COST $${cost}. BEST FIRST STEP TO FIND COST OF 7 CORES:`,
    answer: `Divide $${cost} by ${qty} to get unit rate`,
    distractors: [
      `Multiply $${cost} by ${qty}`,
      `Add 7 to $${cost}`,
      `Subtract ${qty} from $${cost}`,
    ],
    archetype: 'FIRST_STEP_STRATEGY',
    rng,
  });
};

// --- TIER 8 NEW TEMPLATES ---

const t8EffectOfChange: ConceptualGenerator = (rng = Math.random) => {
  const a = randInt(-8, 8, rng);
  const b = randInt(2, 9, rng);
  const branch = randInt(0, 2, rng);

  if (branch === 0) {
    return buildChoiceProblem({
      question: `ON A NUMBER LINE, SUBTRACTING (-${b}) FROM ${a} MOVES...`,
      answer: `${b} units right`,
      distractors: [`${b} units left`, `Stays at ${a}`, `${b * 2} units right`],
      archetype: 'EFFECT_OF_CHANGE',
      rng,
    });
  }

  if (branch === 1) {
    return buildChoiceProblem({
      question: `ON A NUMBER LINE, ADDING (-${b}) TO ${a} MOVES...`,
      answer: `${b} units left`,
      distractors: [`${b} units right`, `Stays at ${a}`, `${b * 2} units left`],
      archetype: 'EFFECT_OF_CHANGE',
      rng,
    });
  }

  const nonZero = pick([-7, -5, -3, 3, 5, 7], rng);
  return buildChoiceProblem({
    question: `MULTIPLYING ${nonZero} BY -1 ON A NUMBER LINE...`,
    answer: 'Reflects it across 0',
    distractors: ['Moves it 1 unit left', 'Moves it 1 unit right', 'Makes it 0'],
    archetype: 'EFFECT_OF_CHANGE',
    rng,
  });
};

const t8SpotTheGlitch: ConceptualGenerator = (rng = Math.random) => {
  const a = randInt(3, 12, rng);
  const b = randInt(2, 9, rng);
  if (rng() < 0.5) {
    return buildChoiceProblem({
      question: `SPOT THE GLITCH IN ${a} - (-${b}):`,
      promptLines: [
        `Step 1: Rewrite ${a} - (-${b}) as ${a} - ${b}`,
        `Step 2: Subtract: ${a} - ${b} = ${a - b}`,
        `Step 3: Result = ${a - b}`,
      ],
      answer: 'Step 1',
      distractors: ['Step 2', 'Step 3'],
      archetype: 'SPOT_THE_GLITCH',
      rng,
    });
  }

  const big = randInt(7, 14, rng);
  const small = randInt(2, big - 2, rng);
  return buildChoiceProblem({
    question: `SPOT THE GLITCH IN -${big} + ${small}:`,
    promptLines: [
      `Step 1: Find difference of magnitudes: ${big} - ${small} = ${big - small}`,
      `Step 2: Keep positive sign because of +${small}`,
      `Step 3: Result = +${big - small}`,
    ],
    answer: 'Step 2',
    distractors: ['Step 1', 'Step 3'],
    archetype: 'SPOT_THE_GLITCH',
    rng,
  });
};

const t8EquivalenceStructure: ConceptualGenerator = (rng = Math.random) => {
  const a = pick([-9, -8, -7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], rng);
  const b = pick([2, 3, 4, 5, 6, 7, 8, 9, 10, 11].filter((v) => v !== Math.abs(a)), rng);
  const negA = -a;
  if (rng() < 0.5) {
    return buildChoiceProblem({
      question: `WHICH EXPRESSION EQUALS ${a} - (-${b})?`,
      answer: `${a} + ${b}`,
      distractors: [`${a} - ${b}`, `${negA} - ${b}`, `${negA} + ${b}`],
      archetype: 'EQUIVALENCE_STRUCTURE',
      rng,
    });
  }

  return buildChoiceProblem({
    question: `WHICH EXPRESSION EQUALS ${a} + (-${b})?`,
    answer: `${a} - ${b}`,
    distractors: [`${a} + ${b}`, `${negA} + ${b}`, `${negA} - ${b}`],
    archetype: 'EQUIVALENCE_STRUCTURE',
    rng,
  });
};

// --- TIER 9 NEW TEMPLATES ---

const t9EffectOfChange: ConceptualGenerator = (rng = Math.random) => {
  if (rng() < 0.5) {
    return buildChoiceProblem({
      question: `IF x DOUBLES (x > 0), THEN x² BECOMES...`,
      answer: '4× as large',
      distractors: ['2× as large', 'Stays the same', '8× as large'],
      archetype: 'EFFECT_OF_CHANGE',
      rng,
    });
  }

  const k = randInt(2, 6, rng);
  const b = pick([3, 4, 5, 6, 7, 8, 9].filter((v) => v !== k), rng);
  return buildChoiceProblem({
    question: `IN ${k}x + ${b}, IF x INCREASES BY 1, THE VALUE...`,
    answer: `Increases by ${k}`,
    distractors: [
      `Increases by 1`,
      `Increases by ${b}`,
      `Increases by ${k + b}`,
    ],
    archetype: 'EFFECT_OF_CHANGE',
    rng,
  });
};

const t9BenchmarkCompare: ConceptualGenerator = (rng = Math.random) => {
  if (rng() < 0.6) {
    const a = randInt(1, 6, rng);
    return buildBenchmarkProblem({
      question: `COMPARE: ${a}²  _  2 × ${a}`,
      answer: compareNumbers(a * a, 2 * a),
    });
  }

  const a = randInt(1, 4, rng);
  return buildBenchmarkProblem({
    question: `COMPARE: ${a}³  _  3 × ${a}`,
    answer: compareNumbers(a * a * a, 3 * a),
  });
};

const t9MagnitudeEstimation: ConceptualGenerator = (rng = Math.random) => {
  const k = pick([4, 5, 6], rng);
  const roundX = pick([10, 20], rng);
  const x = roundX + pick([-1, 1], rng);
  const b = randInt(1, 3, rng);
  const est = k * roundX;

  return buildChoiceProblem({
    question: `IF x = ${x}, ESTIMATE ${k}x + ${b} (CLOSEST TO):`,
    answer: formatNumber(est),
    distractors: [
      formatNumber(est / 2),
      formatNumber(est * 2),
      formatNumber(est * 5),
    ],
    archetype: 'MAGNITUDE_ESTIMATION',
    rng,
  });
};

// --- TIER 10 NEW TEMPLATES ---

const t10EffectOfChange: ConceptualGenerator = (rng = Math.random) => {
  if (rng() < 0.5) {
    const k = pick([5, 10, 12], rng);
    return buildChoiceProblem({
      question: `IF YOU ADD +${k} TO EVERY NUMBER IN A DATA SET, THE RANGE...`,
      answer: 'Stays the same',
      distractors: [
        `Increases by ${k}`,
        `Decreases by ${k}`,
        `Doubles`,
      ],
      archetype: 'EFFECT_OF_CHANGE',
      rng,
    });
  }

  const outlier = pick([100, 200, 500], rng);
  return buildChoiceProblem({
    question: `REPLACING THE MAX OF {4, 6, 8, 10, 12} WITH ${outlier}: WHICH STAYS THE SAME?`,
    answer: 'Median',
    distractors: ['Mean', 'Range', 'Sum'],
    archetype: 'EFFECT_OF_CHANGE',
    rng,
  });
};

const t10BenchmarkCompare: ConceptualGenerator = (rng = Math.random) => {
  const a = randInt(2, 5, rng);
  const x = randInt(2, 6, rng);
  const b = randInt(1, 9, rng);
  const lhs = a * x + b;
  const delta = pick([-4, -2, 0, 2, 4], rng);
  const rhs = lhs + delta;

  return buildBenchmarkProblem({
    question: `WHEN x = ${x}, COMPARE: ${a}x + ${b}  _  ${rhs}`,
    answer: compareNumbers(lhs, rhs),
  });
};

const t10EquivalenceStructure: ConceptualGenerator = (rng = Math.random) => {
  const a = randInt(2, 6, rng);
  const b = randInt(3, 9, rng);
  const c = randInt(12, 28, rng);
  if (rng() < 0.5) {
    return buildChoiceProblem({
      question: `WHICH EQUATION IS EQUIVALENT TO ${a}x + ${b} = ${c}?`,
      answer: `${a}x = ${c - b}`,
      distractors: [
        `${a}x = ${c + b}`,
        `x + ${b} = ${c}`,
        `${a}x = ${c * b}`,
      ],
      archetype: 'EQUIVALENCE_STRUCTURE',
      rng,
    });
  }

  return buildChoiceProblem({
    question: `WHICH EQUATION IS EQUIVALENT TO ${a}x - ${b} = ${c}?`,
    answer: `${a}x = ${c + b}`,
    distractors: [
      `${a}x = ${c - b}`,
      `x - ${b} = ${c + a}`,
      `${a}x = ${c * b}`,
    ],
    archetype: 'EQUIVALENCE_STRUCTURE',
    rng,
  });
};


export const GRADE6_TAGGED_CONCEPTUAL_GENERATORS: Record<number, readonly TaggedConceptualGenerator[]> = {
  6: [
    { id: 't6-mag-est', archetype: 'MAGNITUDE_ESTIMATION', generate: t6MagnitudeEstimation },
    { id: 't6-bench', archetype: 'BENCHMARK_COMPARE', generate: t6BenchmarkCompare },
    { id: 't6-glitch', archetype: 'SPOT_THE_GLITCH', generate: t6SpotTheGlitch },
    { id: 't6-effect', archetype: 'EFFECT_OF_CHANGE', generate: t6EffectOfChange },
    { id: 't6-equiv', archetype: 'EQUIVALENCE_STRUCTURE', generate: t6EquivalenceStructure },
    { id: 't6-first-step', archetype: 'FIRST_STEP_STRATEGY', generate: t6FirstStepStrategy },
  ],
  7: [
    { id: 't7-bench', archetype: 'BENCHMARK_COMPARE', generate: t7BenchmarkCompare },
    { id: 't7-mag-est', archetype: 'MAGNITUDE_ESTIMATION', generate: t7MagnitudeEstimation },
    { id: 't7-equiv', archetype: 'EQUIVALENCE_STRUCTURE', generate: t7EquivalenceStructure },
    { id: 't7-effect', archetype: 'EFFECT_OF_CHANGE', generate: t7EffectOfChange },
    { id: 't7-glitch', archetype: 'SPOT_THE_GLITCH', generate: t7SpotTheGlitch },
    { id: 't7-first-step', archetype: 'FIRST_STEP_STRATEGY', generate: t7FirstStepStrategy },
  ],
  8: [
    { id: 't8-sign', archetype: 'SIGN_PREDICTION', generate: t8SignPrediction },
    { id: 't8-quadrant', archetype: 'VISUAL_QUADRANT', generate: t8VisualQuadrant },
    { id: 't8-bench', archetype: 'BENCHMARK_COMPARE', generate: t8BenchmarkCompare },
    { id: 't8-effect', archetype: 'EFFECT_OF_CHANGE', generate: t8EffectOfChange },
    { id: 't8-glitch', archetype: 'SPOT_THE_GLITCH', generate: t8SpotTheGlitch },
    { id: 't8-equiv', archetype: 'EQUIVALENCE_STRUCTURE', generate: t8EquivalenceStructure },
  ],
  9: [
    { id: 't9-first-step', archetype: 'FIRST_STEP_STRATEGY', generate: t9FirstStepStrategy },
    { id: 't9-glitch', archetype: 'SPOT_THE_GLITCH', generate: t9SpotTheGlitch },
    { id: 't9-equiv', archetype: 'EQUIVALENCE_STRUCTURE', generate: t9EquivalenceStructure },
    { id: 't9-effect', archetype: 'EFFECT_OF_CHANGE', generate: t9EffectOfChange },
    { id: 't9-bench', archetype: 'BENCHMARK_COMPARE', generate: t9BenchmarkCompare },
    { id: 't9-mag-est', archetype: 'MAGNITUDE_ESTIMATION', generate: t9MagnitudeEstimation },
  ],
  10: [
    { id: 't10-first-step', archetype: 'FIRST_STEP_STRATEGY', generate: t10FirstStepStrategy },
    { id: 't10-glitch', archetype: 'SPOT_THE_GLITCH', generate: t10SpotTheGlitch },
    { id: 't10-quadrant', archetype: 'VISUAL_QUADRANT', generate: t10VisualQuadrant },
    { id: 't10-effect', archetype: 'EFFECT_OF_CHANGE', generate: t10EffectOfChange },
    { id: 't10-bench', archetype: 'BENCHMARK_COMPARE', generate: t10BenchmarkCompare },
    { id: 't10-equiv', archetype: 'EQUIVALENCE_STRUCTURE', generate: t10EquivalenceStructure },
  ],
};
