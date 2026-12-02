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
// TIER 1: Place Value, Rounding, 3-Digit Mental Add/Sub
// ============================================================================

const t1MagnitudeEstimation: ConceptualGenerator = (rng = Math.random) => {
  const h1 = randInt(2, 5, rng);
  const h2 = randInt(2, 5, rng);
  const d1 = pick([-4, -3, -2, -1, 1, 2, 3, 4], rng);
  const d2 = pick([-4, -3, -2, -1, 1, 2, 3, 4], rng);
  const a = h1 * 100 + d1;
  const b = h2 * 100 + d2;
  const est = (h1 + h2) * 100;

  return buildChoiceProblem({
    question: `ESTIMATE: ${a} + ${b} IS CLOSEST TO...`,
    answer: formatNumber(est),
    distractors: [
      formatNumber(est / 10),
      formatNumber(est * 10),
      formatNumber((h1 + h2 - 2) * 100),
    ],
    archetype: 'MAGNITUDE_ESTIMATION',
    rng,
  });
};

const t1BenchmarkCompare: ConceptualGenerator = (rng = Math.random) => {
  if (rng() < 0.5) {
    const base = randInt(12, 89, rng);
    const shift = pick([10, 100], rng);
    const actual = base * shift;
    const mode = pick(['LT', 'EQ', 'GT'] as const, rng);
    const rhs =
      mode === 'EQ'
        ? actual
        : mode === 'LT'
          ? actual + shift
          : Math.max(10, actual - shift);
    return buildBenchmarkProblem({
      question: `COMPARE: ${base} × ${shift}  _  ${formatNumber(rhs)}`,
      answer: compareNumbers(actual, rhs),
    });
  }

  const h1 = randInt(2, 5, rng);
  const h2 = randInt(2, 4, rng);
  const mode = pick(['LT', 'EQ', 'GT'] as const, rng);
  const benchmark = (h1 + h2) * 100;
  let a: number;
  let b: number;
  if (mode === 'LT') {
    a = h1 * 100 - randInt(4, 15, rng);
    b = h2 * 100 - randInt(3, 12, rng);
  } else if (mode === 'GT') {
    a = h1 * 100 + randInt(4, 15, rng);
    b = h2 * 100 + randInt(3, 12, rng);
  } else {
    const offset = randInt(3, 15, rng);
    a = h1 * 100 + offset;
    b = h2 * 100 - offset;
  }

  return buildBenchmarkProblem({
    question: `COMPARE: ${a} + ${b}  _  ${benchmark}`,
    answer: compareNumbers(a + b, benchmark),
  });
};

const t1SpotTheGlitch: ConceptualGenerator = (rng = Math.random) => {
  const baseHundreds = randInt(4, 8, rng);
  const subHundreds = randInt(1, baseHundreds - 2, rng);
  const base = baseHundreds * 100 + randInt(1, 7, rng) * 10;
  const overshoot = randInt(1, 4, rng);
  const sub = subHundreds * 100 - overshoot;
  const roundSub = subHundreds * 100;
  const mid = base - roundSub;

  if (rng() < 0.5) {
    return buildChoiceProblem({
      question: `SPOT THE GLITCH IN ${base} - ${sub}:`,
      promptLines: [
        `Step 1: Round ${sub} up to ${roundSub} (+${overshoot})`,
        `Step 2: Subtract ${base} - ${roundSub} = ${mid}`,
        `Step 3: Adjust ${mid} - ${overshoot} = ${mid - overshoot}`,
      ],
      answer: 'Step 3',
      distractors: ['Step 1', 'Step 2'],
      archetype: 'SPOT_THE_GLITCH',
      rng,
    });
  }

  const wrongMid = mid + 100;
  return buildChoiceProblem({
    question: `SPOT THE GLITCH IN ${base} - ${sub}:`,
    promptLines: [
      `Step 1: Round ${sub} up to ${roundSub} (+${overshoot})`,
      `Step 2: Subtract ${base} - ${roundSub} = ${wrongMid}`,
      `Step 3: Add back ${overshoot} to adjust`,
    ],
    answer: 'Step 2',
    distractors: ['Step 1', 'Step 3'],
    archetype: 'SPOT_THE_GLITCH',
    rng,
  });
};

// ============================================================================
// TIER 2: 2×1 Multiplication, Factors, Multiples, Primes
// ============================================================================

const t2EquivalenceStructure: ConceptualGenerator = (rng = Math.random) => {
  const tens = randInt(2, 8, rng);
  const ones = randInt(2, 9, rng);
  const mult = randInt(3, 9, rng);
  const n = tens * 10 + ones;

  return buildChoiceProblem({
    question: `WHICH EXPRESSION EQUALS ${n} × ${mult}?`,
    answer: `(${tens * 10} × ${mult}) + (${ones} × ${mult})`,
    distractors: [
      `(${tens} × ${mult}) + (${ones} × ${mult})`,
      `(${tens * 10} + ${mult}) × (${ones} + ${mult})`,
      `(${tens * 10} × ${ones}) + ${mult}`,
    ],
    archetype: 'EQUIVALENCE_STRUCTURE',
    rng,
  });
};

const t2MagnitudeEstimation: ConceptualGenerator = (rng = Math.random) => {
  const tens = randInt(2, 8, rng);
  const delta = pick([-1, 1], rng);
  const n = tens * 10 + delta;
  const mult = randInt(3, 9, rng);
  const est = tens * 10 * mult;

  return buildChoiceProblem({
    question: `ESTIMATE: ${n} × ${mult} IS CLOSEST TO...`,
    answer: formatNumber(est),
    distractors: [
      formatNumber(tens * mult),
      formatNumber(est * 10),
      formatNumber(est + 100),
    ],
    archetype: 'MAGNITUDE_ESTIMATION',
    rng,
  });
};

const t2SpotTheGlitch: ConceptualGenerator = (rng = Math.random) => {
  const oddComposites: ReadonlyArray<readonly [number, number, number]> = [
    [21, 3, 7],
    [27, 3, 9],
    [33, 3, 11],
    [39, 3, 13],
    [49, 7, 7],
    [51, 3, 17],
    [57, 3, 19],
    [63, 7, 9],
    [77, 7, 11],
    [91, 7, 13],
  ];
  const [n, p, q] = pick(oddComposites, rng);

  if (rng() < 0.5) {
    return buildChoiceProblem({
      question: `SPOT THE GLITCH IN THIS PRIME CHECK FOR ${n}:`,
      promptLines: [
        `Step 1: ${n} is odd, so 2 does not divide it`,
        `Step 2: All odd numbers are prime`,
        `Step 3: Conclude ${n} has no other factors`,
      ],
      answer: 'Step 2',
      distractors: ['Step 1', 'Step 3'],
      archetype: 'SPOT_THE_GLITCH',
      rng,
    });
  }

  return buildChoiceProblem({
    question: `SPOT THE GLITCH IN THIS FACTOR CHECK FOR ${n}:`,
    promptLines: [
      `Step 1: Factors divide ${n} with no remainder`,
      `Step 2: Notice ${p} × ${q} = ${n}`,
      `Step 3: Conclude ${n * 2} is a factor of ${n}`,
    ],
    answer: 'Step 3',
    distractors: ['Step 1', 'Step 2'],
    archetype: 'SPOT_THE_GLITCH',
    rng,
  });
};

// ============================================================================
// TIER 3: 2×2 Multiplication, Division, Remainders
// ============================================================================

const t3MagnitudeEstimation: ConceptualGenerator = (rng = Math.random) => {
  const t1 = randInt(2, 6, rng);
  const t2 = randInt(2, 5, rng);
  const a = t1 * 10 + pick([-2, -1, 1, 2], rng);
  const b = t2 * 10 + pick([-2, -1, 1, 2], rng);
  const est = t1 * t2 * 100;

  return buildChoiceProblem({
    question: `ESTIMATE: ${a} × ${b} IS CLOSEST TO...`,
    answer: formatNumber(est),
    distractors: [
      formatNumber(est / 10),
      formatNumber(est * 10),
      formatNumber(est + 500),
    ],
    archetype: 'MAGNITUDE_ESTIMATION',
    rng,
  });
};

const t3FirstStepStrategy: ConceptualGenerator = (rng = Math.random) => {
  const divisor = randInt(4, 8, rng);
  const quot = randInt(3, 7, rng);
  const rem = randInt(1, divisor - 1, rng);
  const total = divisor * quot + rem;
  const roundUp = rng() < 0.5;

  if (roundUp) {
    return buildChoiceProblem({
      question: `${total} DIVERS NEED PODS THAT HOLD ${divisor} EACH. AFTER ${total} ÷ ${divisor} = ${quot} R ${rem}, WHAT NEXT?`,
      answer: 'Round up (+1 pod)',
      distractors: ['Drop the remainder', 'Use only the remainder', 'Multiply by divisor'],
      archetype: 'FIRST_STEP_STRATEGY',
      rng,
    });
  }

  return buildChoiceProblem({
    question: `${total} SHARDS MAKE KITS OF ${divisor} EACH. AFTER ${total} ÷ ${divisor} = ${quot} R ${rem}, HOW TO FIND FULL KITS?`,
    answer: 'Drop the remainder',
    distractors: ['Round up (+1 kit)', 'Use only the remainder', 'Multiply by divisor'],
    archetype: 'FIRST_STEP_STRATEGY',
    rng,
  });
};

const t3SpotTheGlitch: ConceptualGenerator = (rng = Math.random) => {
  const a = randInt(12, 24, rng);
  const tens = randInt(1, 3, rng);
  const ones = randInt(2, 5, rng);
  const b = tens * 10 + ones;
  const partOnes = a * ones;
  const partTensCorrect = a * tens * 10;
  const partTensWrong = a * tens;

  if (rng() < 0.5) {
    return buildChoiceProblem({
      question: `SPOT THE GLITCH IN ${a} × ${b}:`,
      promptLines: [
        `Step 1: Multiply ones: ${a} × ${ones} = ${partOnes}`,
        `Step 2: Multiply tens: ${a} × ${tens} = ${partTensWrong}`,
        `Step 3: Add parts: ${partOnes} + ${partTensWrong} = ${partOnes + partTensWrong}`,
      ],
      answer: 'Step 2',
      distractors: ['Step 1', 'Step 3'],
      archetype: 'SPOT_THE_GLITCH',
      rng,
    });
  }

  return buildChoiceProblem({
    question: `SPOT THE GLITCH IN ${a} × ${b}:`,
    promptLines: [
      `Step 1: Multiply ones: ${a} × ${ones} = ${partOnes}`,
      `Step 2: Multiply tens: ${a} × ${tens * 10} = ${partTensCorrect}`,
      `Step 3: Combine: ${partTensCorrect} - ${partOnes} = ${partTensCorrect - partOnes}`,
    ],
    answer: 'Step 3',
    distractors: ['Step 1', 'Step 2'],
    archetype: 'SPOT_THE_GLITCH',
    rng,
  });
};

// ============================================================================
// TIER 4: Equivalent, Comparing & Like Fractions
// ============================================================================

const t4BenchmarkCompare: ConceptualGenerator = (rng = Math.random) => {
  const den = pick([4, 6, 8, 10, 12], rng);
  const half = den / 2;
  const mode = pick(['LT', 'EQ', 'GT'] as const, rng);
  const num =
    mode === 'EQ'
      ? half
      : mode === 'LT'
        ? randInt(1, half - 1, rng)
        : randInt(half + 1, den - 1, rng);

  return buildBenchmarkProblem({
    question: `COMPARE TO ONE-HALF: ${num}/${den}  _  1/2`,
    answer: compareNumbers(num * 2, den),
  });
};

const t4EquivalenceStructure: ConceptualGenerator = (rng = Math.random) => {
  const baseFractions: ReadonlyArray<readonly [number, number]> = [
    [1, 2],
    [1, 3],
    [2, 3],
    [1, 4],
    [3, 4],
    [1, 5],
    [2, 5],
    [3, 5],
    [4, 5],
    [1, 6],
    [5, 6],
  ];
  const [n, d] = pick(baseFractions, rng);
  const k = randInt(2, 4, rng);

  return buildChoiceProblem({
    question: `WHICH FRACTION IS EQUIVALENT TO ${n}/${d}?`,
    answer: `${n * k}/${d * k}`,
    distractors: [`${n + k}/${d + k}`, `${n * k}/${d}`, `${n}/${d * k}`],
    archetype: 'EQUIVALENCE_STRUCTURE',
    rng,
  });
};

const t4SpotTheGlitch: ConceptualGenerator = (rng = Math.random) => {
  const den = pick([5, 6, 7, 8, 9, 10], rng);
  const a = randInt(1, Math.floor(den / 2), rng);
  const b = randInt(1, den - a - 1, rng);

  if (rng() < 0.5 || a * b === a + b) {
    return buildChoiceProblem({
      question: `SPOT THE GLITCH IN ${a}/${den} + ${b}/${den}:`,
      promptLines: [
        `Step 1: Add numerators: ${a} + ${b} = ${a + b}`,
        `Step 2: Add denominators: ${den} + ${den} = ${den * 2}`,
        `Step 3: Write sum: ${a + b}/${den * 2}`,
      ],
      answer: 'Step 2',
      distractors: ['Step 1', 'Step 3'],
      archetype: 'SPOT_THE_GLITCH',
      rng,
    });
  }

  return buildChoiceProblem({
    question: `SPOT THE GLITCH IN ${a}/${den} + ${b}/${den}:`,
    promptLines: [
      `Step 1: Multiply numerators: ${a} × ${b} = ${a * b}`,
      `Step 2: Keep denominator: ${den}`,
      `Step 3: Write sum: ${a * b}/${den}`,
    ],
    answer: 'Step 1',
    distractors: ['Step 2', 'Step 3'],
    archetype: 'SPOT_THE_GLITCH',
    rng,
  });
};

// ============================================================================
// TIER 5: Unlike Fractions, Prism Volume, Unit Conversions
// ============================================================================

const t5BenchmarkCompare: ConceptualGenerator = (rng = Math.random) => {
  const mode = pick(['LT', 'EQ', 'GT'] as const, rng);
  let n1: number;
  let d1: number;
  let n2: number;
  let d2: number;

  if (mode === 'LT') {
    const smallPairs: ReadonlyArray<readonly [number, number, number, number]> = [
      [1, 3, 1, 4],
      [1, 4, 2, 5],
      [2, 5, 1, 3],
      [1, 6, 3, 8],
      [3, 8, 1, 3],
    ];
    [n1, d1, n2, d2] = pick(smallPairs, rng);
  } else if (mode === 'GT') {
    const bigPairs: ReadonlyArray<readonly [number, number, number, number]> = [
      [5, 8, 4, 7],
      [2, 3, 3, 5],
      [3, 4, 3, 5],
      [5, 6, 3, 8],
      [4, 5, 2, 3],
    ];
    [n1, d1, n2, d2] = pick(bigPairs, rng);
  } else {
    const eqPairs: ReadonlyArray<readonly [number, number, number, number]> = [
      [1, 4, 6, 8],
      [1, 3, 4, 6],
      [2, 5, 6, 10],
      [1, 2, 3, 6],
      [3, 4, 2, 8],
    ];
    [n1, d1, n2, d2] = pick(eqPairs, rng);
  }

  return buildBenchmarkProblem({
    question: `COMPARE SUM TO 1: ${n1}/${d1} + ${n2}/${d2}  _  1`,
    answer: compareNumbers(n1 * d2 + n2 * d1, d1 * d2),
  });
};

const t5FirstStepStrategy: ConceptualGenerator = (rng = Math.random) => {
  const conversions: ReadonlyArray<{
    from: string;
    to: string;
    factor: number;
    op: 'Multiply' | 'Divide';
  }> = [
    { from: 'ft', to: 'in', factor: 12, op: 'Multiply' },
    { from: 'in', to: 'ft', factor: 12, op: 'Divide' },
    { from: 'yd', to: 'ft', factor: 3, op: 'Multiply' },
    { from: 'ft', to: 'yd', factor: 3, op: 'Divide' },
    { from: 'lb', to: 'oz', factor: 16, op: 'Multiply' },
    { from: 'kg', to: 'g', factor: 1000, op: 'Multiply' },
  ];
  const conv = pick(conversions, rng);
  const qty = conv.op === 'Divide' ? conv.factor * randInt(2, 5, rng) : randInt(2, 9, rng);
  const opposite = conv.op === 'Multiply' ? 'Divide' : 'Multiply';

  return buildChoiceProblem({
    question: `TO CONVERT ${qty} ${conv.from} TO ${conv.to}, WHAT DO YOU DO?`,
    answer: `${conv.op} by ${conv.factor}`,
    distractors: [
      `${opposite} by ${conv.factor}`,
      `Add ${conv.factor}`,
      `Subtract ${conv.factor}`,
    ],
    archetype: 'FIRST_STEP_STRATEGY',
    rng,
  });
};

const t5MagnitudeEstimation: ConceptualGenerator = (rng = Math.random) => {
  const volume = pick([12, 16, 18, 20, 24, 30, 36, 40], rng);
  const scale = pick([2, 3] as const, rng);
  const verb = scale === 2 ? 'DOUBLES' : 'TRIPLES';
  const answerLabel = scale === 2 ? `Doubles to ${volume * 2}` : `Triples to ${volume * 3}`;

  return buildChoiceProblem({
    question: `A PRISM HAS VOLUME ${volume}. IF ITS HEIGHT ${verb}, THE NEW VOLUME...`,
    answer: answerLabel,
    distractors: [
      `Adds ${scale} (${volume + scale})`,
      `Halves to ${volume / 2}`,
      `Stays ${volume}`,
    ],
    archetype: 'MAGNITUDE_ESTIMATION',
    rng,
  });
};


// --- TIER 1 NEW TEMPLATES ---

const t1EffectOfChange: ConceptualGenerator = (rng = Math.random) => {
  if (rng() < 0.5) {
    const a = randInt(120, 480, rng);
    const b = randInt(110, 390, rng);
    const delta = pick([10, 20, 100, 200], rng);
    return buildChoiceProblem({
      question: `IN ${a} + ${b}, IF YOU ADD ${delta} TO ${a}, THE SUM...`,
      answer: `Increases by ${delta}`,
      distractors: [
        `Decreases by ${delta}`,
        `Stays the same`,
        `Increases by ${delta * 2}`,
      ],
      archetype: 'EFFECT_OF_CHANGE',
      rng,
    });
  }

  const base = randInt(12, 89, rng);
  const mult = pick([10, 100], rng);
  const shift = mult === 10 ? '1 place left' : '2 places left';
  return buildChoiceProblem({
    question: `WHEN YOU MULTIPLY ${base} BY ${mult}, ITS DIGITS SHIFT...`,
    answer: shift,
    distractors: [
      mult === 10 ? '2 places left' : '1 place left',
      '1 place right',
      'Do not move',
    ],
    archetype: 'EFFECT_OF_CHANGE',
    rng,
  });
};

const t1EquivalenceStructure: ConceptualGenerator = (rng = Math.random) => {
  const a = randInt(145, 585, rng);
  const offset = pick([1, 2], rng);
  const nearHundred = 100 - offset;
  if (rng() < 0.5) {
    return buildChoiceProblem({
      question: `WHICH EXPRESSION EQUALS ${a} + ${nearHundred}?`,
      answer: `${a} + 100 - ${offset}`,
      distractors: [
        `${a} + 100 + ${offset}`,
        `${a} - 100 + ${offset}`,
        `${a} + 90 - ${offset}`,
      ],
      archetype: 'EQUIVALENCE_STRUCTURE',
      rng,
    });
  }

  return buildChoiceProblem({
    question: `WHICH EXPRESSION EQUALS ${a} - ${nearHundred}?`,
    answer: `${a} - 100 + ${offset}`,
    distractors: [
      `${a} - 100 - ${offset}`,
      `${a} + 100 - ${offset}`,
      `${a} - 90 + ${offset}`,
    ],
    archetype: 'EQUIVALENCE_STRUCTURE',
    rng,
  });
};

const t1FirstStepStrategy: ConceptualGenerator = (rng = Math.random) => {
  if (rng() < 0.5) {
    const hundreds = pick([200, 300, 400], rng);
    const diff = pick([1, 2, 3], rng);
    const near = hundreds - diff;
    const other = randInt(135, 465, rng);
    return buildChoiceProblem({
      question: `FASTEST MENTAL STRATEGY FOR ${near} + ${other}:`,
      answer: `Add ${hundreds}, then subtract ${diff}`,
      distractors: [
        `Add ${hundreds}, then add ${diff}`,
        `Subtract ${hundreds}, then add ${diff}`,
        `Multiply by ${diff}`,
      ],
      archetype: 'FIRST_STEP_STRATEGY',
      rng,
    });
  }

  const start = pick([500, 600, 700, 800], rng);
  const hundreds = pick([200, 300], rng);
  const diff = pick([1, 2, 3], rng);
  const sub = hundreds - diff;
  return buildChoiceProblem({
    question: `FASTEST MENTAL STRATEGY FOR ${start} - ${sub}:`,
    answer: `Subtract ${hundreds}, then add ${diff}`,
    distractors: [
      `Subtract ${hundreds}, then subtract ${diff}`,
      `Add ${hundreds}, then subtract ${diff}`,
      `Divide by ${diff}`,
    ],
    archetype: 'FIRST_STEP_STRATEGY',
    rng,
  });
};

// --- TIER 2 NEW TEMPLATES ---

const t2EffectOfChange: ConceptualGenerator = (rng = Math.random) => {
  const a = randInt(4, 12, rng) * 2;
  const b = randInt(3, 9, rng);
  if (rng() < 0.5) {
    return buildChoiceProblem({
      question: `IN ${a} × ${b}, IF YOU DOUBLE ${b}, THE PRODUCT...`,
      answer: 'Doubles',
      distractors: ['Stays the same', 'Halves', 'Triples'],
      archetype: 'EFFECT_OF_CHANGE',
      rng,
    });
  }

  return buildChoiceProblem({
    question: `IN ${a} × ${b}, IF YOU HALVE ${a} AND DOUBLE ${b}, THE PRODUCT...`,
    answer: 'Stays the same',
    distractors: ['Doubles', 'Halves', 'Becomes 4× as large'],
    archetype: 'EFFECT_OF_CHANGE',
    rng,
  });
};

const t2BenchmarkCompare: ConceptualGenerator = (rng = Math.random) => {
  const cases: Array<{ a: number; b: number; c: number; d: number }> = [
    { a: 18, b: 5, c: 20, d: 5 },
    { a: 24, b: 4, c: 12, d: 8 },
    { a: 31, b: 6, c: 30, d: 6 },
    { a: 15, b: 6, c: 30, d: 3 },
    { a: 29, b: 4, c: 30, d: 4 },
    { a: 42, b: 5, c: 40, d: 5 },
    { a: 16, b: 3, c: 8, d: 6 },
    { a: 25, b: 7, c: 25, d: 8 },
  ];
  const { a, b, c, d } = pick(cases, rng);
  return buildBenchmarkProblem({
    question: `COMPARE: ${a} × ${b}  _  ${c} × ${d}`,
    answer: compareNumbers(a * b, c * d),
  });
};

const t2FirstStepStrategy: ConceptualGenerator = (rng = Math.random) => {
  const cases = [
    {
      divisor: 2,
      n: pick([146, 238, 412, 574], rng),
      answer: 'Check if the last digit is even',
      distractors: [
        'Add all the digits together',
        'Check if it ends in 0 only',
        'Check if the first digit is even',
      ],
    },
    {
      divisor: 5,
      n: pick([135, 240, 385, 610], rng),
      answer: 'Check if the last digit is 0 or 5',
      distractors: [
        'Add all the digits together',
        'Check if the last digit is even',
        'Check if the first digit is 5',
      ],
    },
    {
      divisor: 10,
      n: pick([190, 340, 520, 870], rng),
      answer: 'Check if the last digit is 0',
      distractors: [
        'Check if the last digit is 5',
        'Add all the digits together',
        'Check if the first digit is 1',
      ],
    },
    {
      divisor: 3,
      n: pick([126, 234, 351, 417], rng),
      answer: 'Check if the sum of digits divides by 3',
      distractors: [
        'Check if the last digit is 3',
        'Check if the number is odd',
        'Check if the last digit is 0 or 5',
      ],
    },
  ];
  const chosen = pick(cases, rng);
  return buildChoiceProblem({
    question: `FASTEST WAY TO CHECK IF ${chosen.n} IS DIVISIBLE BY ${chosen.divisor}:`,
    answer: chosen.answer,
    distractors: chosen.distractors,
    archetype: 'FIRST_STEP_STRATEGY',
    rng,
  });
};

// --- TIER 3 NEW TEMPLATES ---

const t3EffectOfChange: ConceptualGenerator = (rng = Math.random) => {
  const divisor = pick([4, 6, 8], rng);
  const dividend = divisor * randInt(6, 14, rng);
  if (rng() < 0.5) {
    return buildChoiceProblem({
      question: `IN ${dividend} ÷ ${divisor}, IF YOU DOUBLE ${dividend}, THE QUOTIENT...`,
      answer: 'Doubles',
      distractors: ['Halves', 'Stays the same', 'Becomes 4× as large'],
      archetype: 'EFFECT_OF_CHANGE',
      rng,
    });
  }

  return buildChoiceProblem({
    question: `IN ${dividend} ÷ ${divisor}, IF YOU DOUBLE ${divisor}, THE QUOTIENT...`,
    answer: 'Halves',
    distractors: ['Doubles', 'Stays the same', 'Increases by 2'],
    archetype: 'EFFECT_OF_CHANGE',
    rng,
  });
};

const t3BenchmarkCompare: ConceptualGenerator = (rng = Math.random) => {
  if (rng() < 0.5) {
    const dividend = pick([48, 60, 72, 96, 120], rng);
    const d1 = pick([3, 4, 6, 8, 12], rng);
    const d2 = pick([3, 4, 6, 8, 12], rng);
    return buildBenchmarkProblem({
      question: `COMPARE: ${dividend} ÷ ${d1}  _  ${dividend} ÷ ${d2}`,
      answer: compareNumbers(dividend / d1, dividend / d2),
    });
  }

  const divisor = pick([4, 5, 6, 8], rng);
  const q1 = randInt(8, 22, rng);
  const q2 = randInt(8, 22, rng);
  return buildBenchmarkProblem({
    question: `COMPARE: ${divisor * q1} ÷ ${divisor}  _  ${divisor * q2} ÷ ${divisor}`,
    answer: compareNumbers(q1, q2),
  });
};

const t3EquivalenceStructure: ConceptualGenerator = (rng = Math.random) => {
  if (rng() < 0.5) {
    const a = randInt(6, 14, rng);
    const b = pick([7, 8, 9, 10, 11, 12, 13, 14, 15].filter((v) => v !== a), rng);
    const prod = a * b;
    return buildChoiceProblem({
      question: `IF ${a} × ${b} = ${prod}, WHICH STATEMENT MUST BE TRUE?`,
      answer: `${prod} ÷ ${b} = ${a}`,
      distractors: [
        `${prod} ÷ ${a} = ${a}`,
        `${b} ÷ ${prod} = ${a}`,
        `${prod} × ${b} = ${a}`,
      ],
      archetype: 'EQUIVALENCE_STRUCTURE',
      rng,
    });
  }

  const tens = randInt(2, 5, rng) * 10;
  const ones = randInt(2, 8, rng);
  const mult = randInt(11, 15, rng);
  return buildChoiceProblem({
    question: `WHICH AREA-MODEL SPLIT EQUALS ${tens + ones} × ${mult}?`,
    answer: `(${tens} × ${mult}) + (${ones} × ${mult})`,
    distractors: [
      `(${tens} + ${mult}) × (${ones} + ${mult})`,
      `(${tens} × ${ones}) + ${mult}`,
      `(${tens} × ${mult}) + ${ones}`,
    ],
    archetype: 'EQUIVALENCE_STRUCTURE',
    rng,
  });
};

// --- TIER 4 NEW TEMPLATES ---

const t4EffectOfChange: ConceptualGenerator = (rng = Math.random) => {
  const num = randInt(2, 5, rng);
  const den = randInt(num + 2, 11, rng);
  if (rng() < 0.5) {
    return buildChoiceProblem({
      question: `IN ${num}/${den}, IF YOU INCREASE THE DENOMINATOR (SAME TOP), THE FRACTION...`,
      answer: 'Gets smaller',
      distractors: ['Gets larger', 'Stays the same', 'Becomes greater than 1'],
      archetype: 'EFFECT_OF_CHANGE',
      rng,
    });
  }

  return buildChoiceProblem({
    question: `IN ${num}/${den}, IF YOU INCREASE THE NUMERATOR (SAME BOTTOM), THE FRACTION...`,
    answer: 'Gets larger',
    distractors: ['Gets smaller', 'Stays the same', 'Always equals 1'],
    archetype: 'EFFECT_OF_CHANGE',
    rng,
  });
};

const t4MagnitudeEstimation: ConceptualGenerator = (rng = Math.random) => {
  const den = pick([8, 10, 12], rng);
  const branch = randInt(0, 2, rng);

  if (branch === 0) {
    // Near 1
    const n1 = den / 2;
    const n2 = den / 2 - 1;
    return buildChoiceProblem({
      question: `ESTIMATE: ${n1}/${den} + ${n2}/${den} IS CLOSEST TO...`,
      answer: '1',
      distractors: ['0', '1/2', '2'],
      archetype: 'MAGNITUDE_ESTIMATION',
      rng,
    });
  }

  if (branch === 1) {
    // Near 0
    const n2 = randInt(2, den - 2, rng);
    const n1 = n2 + 1;
    return buildChoiceProblem({
      question: `ESTIMATE: ${n1}/${den} - ${n2}/${den} IS CLOSEST TO...`,
      answer: '0',
      distractors: ['1/2', '1', '2'],
      archetype: 'MAGNITUDE_ESTIMATION',
      rng,
    });
  }

  // Near 1/2
  const half = den / 2;
  const n1 = 2;
  const n2 = half - 1;
  return buildChoiceProblem({
    question: `ESTIMATE: ${n1}/${den} + ${n2}/${den} IS CLOSEST TO...`,
    answer: '1/2',
    distractors: ['0', '1', '2'],
    archetype: 'MAGNITUDE_ESTIMATION',
    rng,
  });
};

const t4FirstStepStrategy: ConceptualGenerator = (rng = Math.random) => {
  if (rng() < 0.5) {
    const num = randInt(2, 5, rng);
    const d1 = num + randInt(2, 4, rng);
    const d2 = d1 + randInt(2, 4, rng);
    return buildChoiceProblem({
      question: `FASTEST WAY TO COMPARE ${num}/${d1} AND ${num}/${d2}:`,
      answer: 'Same top: smaller denominator is larger',
      distractors: [
        'Same top: larger denominator is larger',
        'Add the two denominators first',
        'Multiply the numerators together',
      ],
      archetype: 'FIRST_STEP_STRATEGY',
      rng,
    });
  }

  const den = pick([7, 9, 11, 12], rng);
  const n1 = randInt(2, den - 3, rng);
  const n2 = n1 + randInt(1, 2, rng);
  return buildChoiceProblem({
    question: `FASTEST WAY TO COMPARE ${n1}/${den} AND ${n2}/${den}:`,
    answer: 'Same bottom: larger numerator is larger',
    distractors: [
      'Same bottom: smaller numerator is larger',
      'Find a new common denominator first',
      'Divide both numerators by 2',
    ],
    archetype: 'FIRST_STEP_STRATEGY',
    rng,
  });
};

// --- TIER 5 NEW TEMPLATES ---

const t5EffectOfChange: ConceptualGenerator = (rng = Math.random) => {
  const baseVol = pick([12, 18, 24, 30, 40], rng);
  if (rng() < 0.5) {
    return buildChoiceProblem({
      question: `A PRISM HAS VOLUME ${baseVol}. IF YOU DOUBLE BOTH LENGTH AND WIDTH, VOLUME BECOMES...`,
      answer: `${baseVol * 4}`,
      distractors: [`${baseVol * 2}`, `${baseVol * 8}`, `${baseVol}`],
      archetype: 'EFFECT_OF_CHANGE',
      rng,
    });
  }

  return buildChoiceProblem({
    question: `A PRISM HAS VOLUME ${baseVol}. IF YOU DOUBLE HEIGHT AND HALVE WIDTH, VOLUME...`,
    answer: 'Stays the same',
    distractors: ['Doubles', 'Halves', 'Becomes 4× as large'],
    archetype: 'EFFECT_OF_CHANGE',
    rng,
  });
};

const t5SpotTheGlitch: ConceptualGenerator = (rng = Math.random) => {
  const pairs: Array<{ n1: number; d1: number; n2: number; d2: number }> = [
    { n1: 1, d1: 2, n2: 1, d2: 4 },
    { n1: 1, d1: 3, n2: 1, d2: 6 },
    { n1: 2, d1: 3, n2: 1, d2: 6 },
    { n1: 1, d1: 4, n2: 1, d2: 8 },
    { n1: 3, d1: 4, n2: 1, d2: 8 },
    { n1: 2, d1: 5, n2: 1, d2: 10 },
  ];
  const { n1, d1, n2, d2 } = pick(pairs, rng);
  const k = d2 / d1;
  const scaledN1 = n1 * k;

  if (rng() < 0.5) {
    return buildChoiceProblem({
      question: `SPOT THE GLITCH IN ${n1}/${d1} + ${n2}/${d2}:`,
      promptLines: [
        `Step 1: Rewrite ${n1}/${d1} as ${n1}/${d2}`,
        `Step 2: Add numerators: ${n1} + ${n2} = ${n1 + n2}`,
        `Step 3: Result = ${n1 + n2}/${d2}`,
      ],
      answer: 'Step 1',
      distractors: ['Step 2', 'Step 3'],
      archetype: 'SPOT_THE_GLITCH',
      rng,
    });
  }

  return buildChoiceProblem({
    question: `SPOT THE GLITCH IN ${n1}/${d1} + ${n2}/${d2}:`,
    promptLines: [
      `Step 1: Rewrite ${n1}/${d1} as ${scaledN1}/${d2}`,
      `Step 2: Add tops and bottoms: (${scaledN1}+${n2})/(${d2}+${d2})`,
      `Step 3: Result = ${scaledN1 + n2}/${d2 * 2}`,
    ],
    answer: 'Step 2',
    distractors: ['Step 1', 'Step 3'],
    archetype: 'SPOT_THE_GLITCH',
    rng,
  });
};

const t5EquivalenceStructure: ConceptualGenerator = (rng = Math.random) => {
  const cases = [
    { expr: '1/2 + 1/4', answer: '2/4 + 1/4', distractors: ['1/4 + 1/4', '2/2 + 1/4', '1/6 + 1/6'] },
    { expr: '1/3 + 1/6', answer: '2/6 + 1/6', distractors: ['1/6 + 1/6', '3/6 + 1/6', '2/9 + 1/9'] },
    { expr: '2/3 + 1/6', answer: '4/6 + 1/6', distractors: ['2/6 + 1/6', '3/6 + 1/6', '2/9 + 1/9'] },
    { expr: '1/2 + 1/6', answer: '3/6 + 1/6', distractors: ['1/6 + 1/6', '2/6 + 1/6', '1/8 + 1/8'] },
    { expr: '3/4 + 1/8', answer: '6/8 + 1/8', distractors: ['3/8 + 1/8', '4/8 + 1/8', '3/12 + 1/12'] },
    { expr: '2/5 + 3/10', answer: '4/10 + 3/10', distractors: ['2/10 + 3/10', '5/10 + 3/10', '2/15 + 3/15'] },
  ];
  const chosen = pick(cases, rng);
  return buildChoiceProblem({
    question: `WHICH REWRITE EQUALS ${chosen.expr}?`,
    answer: chosen.answer,
    distractors: chosen.distractors,
    archetype: 'EQUIVALENCE_STRUCTURE',
    rng,
  });
};


// ============================================================================
// CROSS-TIER FOUNDATIONAL POOL (8 Grade-4+ Templates for Early Signal Sweeps)
// ============================================================================

const fEffectScale10: ConceptualGenerator = (rng = Math.random) => {
  const n = randInt(12, 95, rng);
  const factor = pick([10, 100], rng);
  return buildChoiceProblem({
    question: `IF YOU MULTIPLY ${n} BY ${factor}, ITS VALUE BECOMES...`,
    answer: `${factor}× as large`,
    distractors: [
      `${factor} more`,
      `1/${factor} as large`,
      'Stays the same',
    ],
    archetype: 'EFFECT_OF_CHANGE',
    rng,
  });
};

const fEffectAddendBalance: ConceptualGenerator = (rng = Math.random) => {
  const a = randInt(25, 85, rng);
  const b = randInt(25, 85, rng);
  const k = randInt(3, 12, rng);
  return buildChoiceProblem({
    question: `IN ${a} + ${b}, ADD ${k} TO ${a} AND SUBTRACT ${k} FROM ${b}. THE SUM...`,
    answer: 'Stays the same',
    distractors: [
      `Increases by ${k}`,
      `Decreases by ${k}`,
      `Increases by ${k * 2}`,
    ],
    archetype: 'EFFECT_OF_CHANGE',
    rng,
  });
};

const fEstRoundSum: ConceptualGenerator = (rng = Math.random) => {
  const t1 = randInt(2, 6, rng);
  const t2 = randInt(2, 5, rng);
  const a = t1 * 10 + pick([-2, -1, 1, 2], rng);
  const b = t2 * 10 + pick([-2, -1, 1, 2], rng);
  const est = (t1 + t2) * 10;
  return buildChoiceProblem({
    question: `ESTIMATE: ${a} + ${b} IS CLOSEST TO...`,
    answer: `${est}`,
    distractors: [`${est + 30}`, `${Math.max(10, est - 30)}`, `${est * 10}`],
    archetype: 'MAGNITUDE_ESTIMATION',
    rng,
  });
};

const fBenchThousand: ConceptualGenerator = (rng = Math.random) => {
  if (rng() < 0.5) {
    const a = pick([480, 495, 500, 515, 540], rng);
    const b = pick([480, 500, 505, 520], rng);
    return buildBenchmarkProblem({
      question: `COMPARE: ${a} + ${b}  _  1,000`,
      answer: compareNumbers(a + b, 1000),
    });
  }

  const a = pick([8, 10, 12, 15], rng);
  const b = pick([8, 10, 12], rng);
  return buildBenchmarkProblem({
    question: `COMPARE: ${a} × ${b}  _  100`,
    answer: compareNumbers(a * b, 100),
  });
};

const fEquivGrouping: ConceptualGenerator = (rng = Math.random) => {
  const pairs: Array<[number, number]> = [
    [17, 3],
    [26, 4],
    [38, 2],
    [45, 5],
    [64, 6],
    [72, 8],
  ];
  const [a, c] = pick(pairs, rng);
  const b = randInt(11, 29, rng);
  return buildChoiceProblem({
    question: `WHICH REGROUPING EQUALS (${a} + ${b}) + ${c}?`,
    answer: `(${a} + ${c}) + ${b}`,
    distractors: [
      `(${a} × ${c}) + ${b}`,
      `(${a} - ${c}) + ${b}`,
      `${a} + (${b} × ${c})`,
    ],
    archetype: 'EQUIVALENCE_STRUCTURE',
    rng,
  });
};

const fStrategyOperation: ConceptualGenerator = (rng = Math.random) => {
  const groups = randInt(4, 9, rng);
  const perGroup = randInt(6, 15, rng);
  if (rng() < 0.5) {
    return buildChoiceProblem({
      question: `${groups} SQUADS EACH CARRY ${perGroup} CELLS. WHICH OPERATION FINDS THE TOTAL?`,
      answer: 'Multiply',
      distractors: ['Divide', 'Subtract', 'Add once'],
      archetype: 'FIRST_STEP_STRATEGY',
      rng,
    });
  }

  const total = groups * perGroup;
  return buildChoiceProblem({
    question: `${total} CELLS SPLIT EQUALLY AMONG ${groups} SQUADS. WHICH OPERATION FINDS EACH SHARE?`,
    answer: 'Divide',
    distractors: ['Multiply', 'Add', 'Subtract once'],
    archetype: 'FIRST_STEP_STRATEGY',
    rng,
  });
};

const fGlitchPlaceValue: ConceptualGenerator = (rng = Math.random) => {
  const hundreds = randInt(2, 6, rng);
  const tens = randInt(1, 5, rng);
  const base = hundreds * 100 + tens * 10;
  const ones = randInt(2, 8, rng);
  if (rng() < 0.5) {
    return buildChoiceProblem({
      question: `SPOT THE GLITCH IN ${base} + ${ones}:`,
      promptLines: [
        `Step 1: Line up ${ones} under the hundreds digit (${hundreds})`,
        `Step 2: Add hundreds: ${hundreds} + ${ones} = ${hundreds + ones}`,
        `Step 3: Result = ${(hundreds + ones) * 100 + tens * 10}`,
      ],
      answer: 'Step 1',
      distractors: ['Step 2', 'Step 3'],
      archetype: 'SPOT_THE_GLITCH',
      rng,
    });
  }

  return buildChoiceProblem({
    question: `SPOT THE GLITCH IN ${base} + ${ones}:`,
    promptLines: [
      `Step 1: Add ones: 0 + ${ones} = ${ones}`,
      `Step 2: Also add ${ones} to tens: ${tens} + ${ones} = ${tens + ones}`,
      `Step 3: Result = ${hundreds * 100 + (tens + ones) * 10 + ones}`,
    ],
    answer: 'Step 2',
    distractors: ['Step 1', 'Step 3'],
    archetype: 'SPOT_THE_GLITCH',
    rng,
  });
};

const fBenchHalfOfTotal: ConceptualGenerator = (rng = Math.random) => {
  const total = pick([40, 60, 80, 100, 120, 200], rng);
  const half = total / 2;
  const n = half + pick([-10, -5, 0, 5, 10], rng);
  return buildBenchmarkProblem({
    question: `COMPARE: ${n}  _  HALF OF ${total}`,
    answer: compareNumbers(n, half),
  });
};


export const ELEMENTARY_TAGGED_CONCEPTUAL_GENERATORS: Record<number, readonly TaggedConceptualGenerator[]> = {
  1: [
    { id: 't1-mag-est', archetype: 'MAGNITUDE_ESTIMATION', generate: t1MagnitudeEstimation },
    { id: 't1-bench', archetype: 'BENCHMARK_COMPARE', generate: t1BenchmarkCompare },
    { id: 't1-glitch', archetype: 'SPOT_THE_GLITCH', generate: t1SpotTheGlitch },
    { id: 't1-effect', archetype: 'EFFECT_OF_CHANGE', generate: t1EffectOfChange },
    { id: 't1-equiv', archetype: 'EQUIVALENCE_STRUCTURE', generate: t1EquivalenceStructure },
    { id: 't1-first-step', archetype: 'FIRST_STEP_STRATEGY', generate: t1FirstStepStrategy },
  ],
  2: [
    { id: 't2-equiv', archetype: 'EQUIVALENCE_STRUCTURE', generate: t2EquivalenceStructure },
    { id: 't2-mag-est', archetype: 'MAGNITUDE_ESTIMATION', generate: t2MagnitudeEstimation },
    { id: 't2-glitch', archetype: 'SPOT_THE_GLITCH', generate: t2SpotTheGlitch },
    { id: 't2-effect', archetype: 'EFFECT_OF_CHANGE', generate: t2EffectOfChange },
    { id: 't2-bench', archetype: 'BENCHMARK_COMPARE', generate: t2BenchmarkCompare },
    { id: 't2-first-step', archetype: 'FIRST_STEP_STRATEGY', generate: t2FirstStepStrategy },
  ],
  3: [
    { id: 't3-mag-est', archetype: 'MAGNITUDE_ESTIMATION', generate: t3MagnitudeEstimation },
    { id: 't3-first-step', archetype: 'FIRST_STEP_STRATEGY', generate: t3FirstStepStrategy },
    { id: 't3-glitch', archetype: 'SPOT_THE_GLITCH', generate: t3SpotTheGlitch },
    { id: 't3-effect', archetype: 'EFFECT_OF_CHANGE', generate: t3EffectOfChange },
    { id: 't3-bench', archetype: 'BENCHMARK_COMPARE', generate: t3BenchmarkCompare },
    { id: 't3-equiv', archetype: 'EQUIVALENCE_STRUCTURE', generate: t3EquivalenceStructure },
  ],
  4: [
    { id: 't4-bench', archetype: 'BENCHMARK_COMPARE', generate: t4BenchmarkCompare },
    { id: 't4-equiv', archetype: 'EQUIVALENCE_STRUCTURE', generate: t4EquivalenceStructure },
    { id: 't4-glitch', archetype: 'SPOT_THE_GLITCH', generate: t4SpotTheGlitch },
    { id: 't4-effect', archetype: 'EFFECT_OF_CHANGE', generate: t4EffectOfChange },
    { id: 't4-mag-est', archetype: 'MAGNITUDE_ESTIMATION', generate: t4MagnitudeEstimation },
    { id: 't4-first-step', archetype: 'FIRST_STEP_STRATEGY', generate: t4FirstStepStrategy },
  ],
  5: [
    { id: 't5-bench', archetype: 'BENCHMARK_COMPARE', generate: t5BenchmarkCompare },
    { id: 't5-first-step', archetype: 'FIRST_STEP_STRATEGY', generate: t5FirstStepStrategy },
    { id: 't5-mag-est', archetype: 'MAGNITUDE_ESTIMATION', generate: t5MagnitudeEstimation },
    { id: 't5-effect', archetype: 'EFFECT_OF_CHANGE', generate: t5EffectOfChange },
    { id: 't5-glitch', archetype: 'SPOT_THE_GLITCH', generate: t5SpotTheGlitch },
    { id: 't5-equiv', archetype: 'EQUIVALENCE_STRUCTURE', generate: t5EquivalenceStructure },
  ],
};

export const FOUNDATIONAL_TAGGED_GENERATORS: readonly TaggedConceptualGenerator[] = [
  { id: 'f-effect-scale10', archetype: 'EFFECT_OF_CHANGE', generate: fEffectScale10 },
  { id: 'f-effect-balance', archetype: 'EFFECT_OF_CHANGE', generate: fEffectAddendBalance },
  { id: 'f-mag-est-sum', archetype: 'MAGNITUDE_ESTIMATION', generate: fEstRoundSum },
  { id: 'f-bench-1000', archetype: 'BENCHMARK_COMPARE', generate: fBenchThousand },
  { id: 'f-equiv-group', archetype: 'EQUIVALENCE_STRUCTURE', generate: fEquivGrouping },
  { id: 'f-first-step-op', archetype: 'FIRST_STEP_STRATEGY', generate: fStrategyOperation },
  { id: 'f-glitch-place', archetype: 'SPOT_THE_GLITCH', generate: fGlitchPlaceValue },
  { id: 'f-bench-half', archetype: 'BENCHMARK_COMPARE', generate: fBenchHalfOfTotal },
];
