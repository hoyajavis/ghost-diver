import { ProblemGenerator } from '../mathGenerators';

const pickRandom = <T,>(items: readonly T[]): T =>
  items[Math.floor(Math.random() * items.length)];

export const modelingGrade8Generators: Record<number, Record<number, ProblemGenerator>> = {
  16: {
    // Floor 76: Perfect Squares & Square Roots (revisits T9 Exponents; 8.EE.A.2)
    1: () => {
      const n = pickRandom([4, 5, 6, 7, 8, 9, 10, 11, 12]);
      const sq = n * n;
      return {
        question: `EVALUATE SQUARE ROOT: √${sq}`,
        answer: n.toString(),
        complexity: 'QUICK',
        steps: [
          {
            prompt: `WHAT POSITIVE NUMBER SQUARED EQUALS ${sq}?`,
            answer: n,
            clue: `Find n where n × n = ${sq}.`,
            resultLabel: `√${sq} = ${n}`
          }
        ]
      };
    },
    // Floor 77: Perfect Cubes & Cube Roots (8.EE.A.2)
    2: () => {
      const n = pickRandom([2, 3, 4, 5, 6]);
      const cube = n * n * n;
      return {
        question: `EVALUATE CUBE ROOT: ∛${cube}`,
        answer: n.toString(),
        complexity: 'QUICK',
        steps: [
          {
            prompt: `WHAT NUMBER CUBED EQUALS ${cube}?`,
            answer: n,
            clue: `Find n where n × n × n = ${cube}.`,
            resultLabel: `∛${cube} = ${n}`
          }
        ]
      };
    },
    // Floor 78: Scientific Notation (revisits T1 Base-10 shifts; uses RADICAL_EXP slot input; 8.EE.A.3)
    3: () => {
      const cases: Array<{ standard: string; mantissa: string; exp: number }> = [
        { standard: '4500', mantissa: '4.5', exp: 3 },
        { standard: '32000', mantissa: '3.2', exp: 4 },
        { standard: '6000', mantissa: '6', exp: 3 },
        { standard: '750', mantissa: '7.5', exp: 2 },
        { standard: '920000', mantissa: '9.2', exp: 5 },
        { standard: '0.004', mantissa: '4', exp: -3 },
        { standard: '0.025', mantissa: '2.5', exp: -2 },
        { standard: '0.0008', mantissa: '8', exp: -4 },
      ];
      const chosen = pickRandom(cases);
      const ans = `${chosen.mantissa}×10^${chosen.exp}`;
      return {
        question: `SCIENTIFIC NOTATION: ${chosen.standard}`,
        answer: ans,
        inputType: 'RADICAL_EXP',
        complexity: 'COMBO',
        steps: [
          {
            prompt: `COEFFICIENT (1 TO 9.9) FOR ${chosen.standard}:`,
            answer: chosen.mantissa,
            inputType: 'NUMPAD',
            clue: 'Place the decimal right after the first non-zero digit.',
            resultLabel: `a = ${chosen.mantissa}`
          },
          {
            prompt: `POWER OF 10 EXPONENT (n):`,
            answer: chosen.exp,
            inputType: 'NUMPAD',
            clue: chosen.exp > 0
              ? 'Count decimal places shifted left (positive exponent).'
              : 'Count decimal places shifted right (negative exponent).',
            resultLabel: `10^${chosen.exp}`
          },
          {
            prompt: `WRITE ${chosen.standard} IN SCIENTIFIC NOTATION:`,
            answer: ans,
            inputType: 'RADICAL_EXP',
            clue: `Enter ${chosen.mantissa} in the first slot and ${chosen.exp} in the exponent slot.`,
            resultLabel: ans
          }
        ]
      };
    },
    // Floor 79: Estimating Irrational Square Roots to Nearest Integer (8.NS.A.2)
    4: () => {
      const n = pickRandom([3, 4, 5, 6, 7, 8, 9]);
      const offset = pickRandom([1, 2]);
      const radicand = n * n + offset;
      return {
        question: `NEAREST INTEGER TO √${radicand}`,
        answer: n.toString(),
        complexity: 'QUICK',
        steps: [
          {
            prompt: `CLOSEST PERFECT SQUARE ROOT TO √${radicand}:`,
            answer: n,
            clue: `${radicand} is just above ${n}² = ${n * n} (far from ${n + 1}² = ${(n + 1) * (n + 1)}).`,
            resultLabel: `≈ ${n}`
          }
        ]
      };
    }
  },
  17: {
    // Floor 81: Slope (m) from Two Points (revisits T8 Coordinate Plane; 8.EE.B.5)
    1: () => {
      const m = pickRandom([-4, -3, -2, -1, 1, 2, 3, 4]);
      const dx = pickRandom([1, 2, 3]);
      const x1 = pickRandom([0, 1, 2, 3]);
      const y1 = pickRandom([1, 2, 3, 4, 5]);
      const x2 = x1 + dx;
      const dy = m * dx;
      const y2 = y1 + dy;

      return {
        question: `FIND SLOPE m THROUGH (${x1}, ${y1}) AND (${x2}, ${y2})`,
        answer: m.toString(),
        complexity: 'COMBO',
        steps: [
          {
            prompt: `RISE (Δy): ${y2} - ${y1}`,
            answer: dy,
            clue: 'Subtract the y-coordinates: y₂ − y₁.',
            resultLabel: `Δy = ${dy}`
          },
          {
            prompt: `RUN (Δx): ${x2} - ${x1}`,
            answer: dx,
            clue: 'Subtract the x-coordinates: x₂ − x₁.',
            resultLabel: `Δx = ${dx}`
          },
          {
            prompt: `SLOPE m = Δy ÷ Δx (${dy} / ${dx})`,
            answer: m,
            clue: 'Divide Rise (Δy) by Run (Δx).',
            resultLabel: `m = ${m}`
          }
        ]
      };
    },
    // Floor 82: Writing Slope-Intercept Form y = mx + b (uses SLOPE_INTERCEPT slot input; 8.F.B.4)
    2: () => {
      const m = pickRandom([-4, -3, -2, 2, 3, 4]);
      const b = pickRandom([-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6]);
      const ans = b < 0 ? `y=${m}x-${Math.abs(b)}` : `y=${m}x+${b}`;

      return {
        question: `WRITE EQUATION: SLOPE m=${m}, Y-INT (0, ${b})`,
        answer: ans,
        inputType: 'SLOPE_INTERCEPT',
        complexity: 'QUICK',
        steps: [
          {
            prompt: `ENTER y = [m]x + [b]:`,
            answer: ans,
            inputType: 'SLOPE_INTERCEPT',
            clue: `Place slope ${m} before x and y-intercept ${b} in the second slot.`,
            resultLabel: ans
          }
        ]
      };
    },
    // Floor 83: Evaluating Linear Functions f(x) = mx + b (revisits T11 Proportional vs Linear; 8.F.A.1)
    3: () => {
      const m = pickRandom([-3, -2, 2, 3, 4, 5]);
      const b = pickRandom([-6, -4, -2, 2, 3, 5, 7]);
      const x = pickRandom([2, 3, 4, 5]);
      const prod = m * x;
      const result = prod + b;
      const bText = b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`;

      return {
        question: `IF f(x) = ${m}x ${bText}, FIND f(${x})`,
        answer: result.toString(),
        complexity: 'COMBO',
        steps: [
          {
            prompt: `MULTIPLY SLOPE × INPUT: ${m} * ${x}`,
            answer: prod,
            clue: `Substitute x = ${x} and multiply ${m} × ${x} first.`,
            resultLabel: `${m}(${x}) = ${prod}`
          },
          {
            prompt: `APPLY Y-INTERCEPT: ${prod} ${bText}`,
            answer: result,
            clue: `Now combine ${prod} ${bText}.`,
            resultLabel: `f(${x}) = ${result}`
          }
        ]
      };
    },
    // Floor 84: Finding y-intercept b from slope and a point (8.F.B.4)
    4: () => {
      const m = pickRandom([2, 3, 4]);
      const x = pickRandom([2, 3, 4]);
      const b = pickRandom([-5, -3, -2, 2, 3, 5, 6]);
      const prod = m * x;
      const y = prod + b;

      return {
        question: `LINE y = ${m}x + b PASSES THROUGH (${x}, ${y}). FIND b:`,
        answer: b.toString(),
        complexity: 'COMBO',
        steps: [
          {
            prompt: `COMPUTE m·x = ${m} * ${x}`,
            answer: prod,
            clue: `Plug x = ${x} into ${m}x first.`,
            resultLabel: `${m}·${x} = ${prod}`
          },
          {
            prompt: `SOLVE FOR b: ${y} - ${prod}`,
            answer: b,
            clue: `Since ${y} = ${prod} + b, subtract ${prod} from ${y}.`,
            resultLabel: `b = ${b}`
          }
        ]
      };
    }
  }
};
