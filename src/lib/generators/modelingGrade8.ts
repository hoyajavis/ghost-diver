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
  },
  18: {
    // Floor 86: Intersection Point of y = mx + b and y = k (revisits T10 & T17; ORDERED_PAIR; 8.EE.C.8)
    1: () => {
      const m = pickRandom([2, 3, 4]);
      const x = pickRandom([-3, -2, 1, 2, 3, 4]);
      const b = pickRandom([1, 2, 3, 4, 5]);
      const y = m * x + b;
      const rhsDiff = y - b;
      const ans = `(${x},${y})`;

      return {
        question: `FIND INTERSECTION: y = ${m}x + ${b} AND y = ${y}`,
        answer: ans,
        inputType: 'ORDERED_PAIR',
        complexity: 'COMBO',
        steps: [
          {
            prompt: `SUBTRACT ${b} FROM ${y}: ${m}x = ?`,
            answer: rhsDiff,
            inputType: 'NUMPAD',
            clue: `Set ${m}x + ${b} = ${y} and subtract ${b} from both sides.`,
            resultLabel: `${m}x = ${rhsDiff}`
          },
          {
            prompt: `SOLVE FOR x: ${rhsDiff} / ${m}`,
            answer: x,
            inputType: 'NUMPAD',
            clue: `Divide ${rhsDiff} by ${m} to isolate x.`,
            resultLabel: `x = ${x}`
          },
          {
            prompt: `ENTER INTERSECTION (x, y) WITH x=${x}, y=${y}:`,
            answer: ans,
            inputType: 'ORDERED_PAIR',
            clue: `Enter x = ${x} in the first slot and y = ${y} in the second slot.`,
            resultLabel: ans
          }
        ]
      };
    },
    // Floor 87: Substitution System y = kx and x + y = total (ORDERED_PAIR; 8.EE.C.8)
    2: () => {
      const k = pickRandom([2, 3, 4]);
      const x = pickRandom([1, 2, 3, 4, 5]);
      const y = k * x;
      const total = x + y;
      const coeff = k + 1;
      const ans = `(${x},${y})`;

      return {
        question: `SOLVE SYSTEM: y = ${k}x AND x + y = ${total}`,
        answer: ans,
        inputType: 'ORDERED_PAIR',
        complexity: 'COMBO',
        steps: [
          {
            prompt: `SUBSTITUTE y=${k}x INTO x+y=${total}: ${coeff}x=${total}, FIND x`,
            answer: x,
            inputType: 'NUMPAD',
            clue: `x + ${k}x = ${coeff}x, so divide ${total} by ${coeff}.`,
            resultLabel: `x = ${x}`
          },
          {
            prompt: `FIND y = ${k} * ${x}`,
            answer: y,
            inputType: 'NUMPAD',
            clue: `Plug x = ${x} back into y = ${k}x.`,
            resultLabel: `y = ${y}`
          },
          {
            prompt: `ENTER SOLUTION PAIR (x, y) FOR x=${x}, y=${y}:`,
            answer: ans,
            inputType: 'ORDERED_PAIR',
            clue: `Combine x = ${x} and y = ${y} into (${x}, ${y}).`,
            resultLabel: ans
          }
        ]
      };
    },
    // Floor 88: Elimination System x + y = S and x - y = D (ORDERED_PAIR; 8.EE.C.8)
    3: () => {
      const x = pickRandom([3, 4, 5, 6, 7]);
      const y = pickRandom([1, 2, 3, 4].filter((v) => v < x));
      const sum = x + y;
      const diff = x - y;
      const ans = `(${x},${y})`;

      return {
        question: `ELIMINATE y: x + y = ${sum} AND x - y = ${diff}`,
        answer: ans,
        inputType: 'ORDERED_PAIR',
        complexity: 'COMBO',
        steps: [
          {
            prompt: `ADD EQUATIONS: 2x = ${sum} + ${diff}. FIND x:`,
            answer: x,
            inputType: 'NUMPAD',
            clue: `Add ${sum} + ${diff} = ${sum + diff}, then divide by 2.`,
            resultLabel: `x = ${x}`
          },
          {
            prompt: `FIND y FROM ${x} + y = ${sum}:`,
            answer: y,
            inputType: 'NUMPAD',
            clue: `Subtract ${x} from ${sum} to find y.`,
            resultLabel: `y = ${y}`
          },
          {
            prompt: `ENTER ORDERED PAIR FOR x=${x}, y=${y}:`,
            answer: ans,
            inputType: 'ORDERED_PAIR',
            clue: `Enter x = ${x} and y = ${y}.`,
            resultLabel: ans
          }
        ]
      };
    },
    // Floor 89: Classifying Number of Solutions (0, 1, or Infinite; 8.EE.C.8.b)
    4: () => {
      const m1 = pickRandom([2, 3, 4, 5]);
      const b1 = pickRandom([1, 2, 3, 4]);
      const kind = pickRandom(['ZERO', 'ONE', 'INFINITE'] as const);
      const choices = ['0', '1', 'Infinite'];

      if (kind === 'ZERO') {
        const b2 = b1 + pickRandom([2, 3, 4]);
        return {
          question: `HOW MANY SOLUTIONS: y = ${m1}x + ${b1} AND y = ${m1}x + ${b2}?`,
          answer: '0',
          choices,
          complexity: 'QUICK',
          steps: [
            {
              prompt: `SAME SLOPE (${m1}), DIFFERENT Y-INT (${b1} vs ${b2}): SOLUTIONS?`,
              answer: '0',
              choices,
              clue: 'Parallel lines share the same slope but never cross (0 solutions).',
              resultLabel: '0 solutions'
            }
          ]
        };
      }

      if (kind === 'INFINITE') {
        return {
          question: `HOW MANY SOLUTIONS: y = ${m1}x + ${b1} AND 2y = ${2 * m1}x + ${2 * b1}?`,
          answer: 'Infinite',
          choices,
          complexity: 'QUICK',
          steps: [
            {
              prompt: `DIVIDE 2y = ${2 * m1}x + ${2 * b1} BY 2 — SAME LINE?`,
              answer: 'Infinite',
              choices,
              clue: 'Both equations describe the exact same line (infinite shared points).',
              resultLabel: 'Infinite'
            }
          ]
        };
      }

      const m2 = m1 + pickRandom([1, 2]);
      return {
        question: `HOW MANY SOLUTIONS: y = ${m1}x + ${b1} AND y = ${m2}x + ${b1}?`,
        answer: '1',
        choices,
        complexity: 'QUICK',
        steps: [
          {
            prompt: `DIFFERENT SLOPES (${m1} vs ${m2}): HOW MANY INTERSECTIONS?`,
            answer: '1',
            choices,
            clue: 'Two lines with different slopes always cross at exactly 1 point.',
            resultLabel: '1 solution'
          }
        ]
      };
    }
  },
  19: {
    // Floor 91: Translations on [-5..5] Coordinate Grid (revisits T8; 8.G.A.3)
    1: () => {
      const x = pickRandom([-2, -1, 0, 1, 2]);
      const y = pickRandom([-2, -1, 0, 1, 2]);
      const dx = pickRandom([-3, -2, 2, 3]);
      const dy = pickRandom([-3, -2, 2, 3]);
      const nx = x + dx;
      const ny = y + dy;
      const dxText = dx > 0 ? `RIGHT ${dx}` : `LEFT ${Math.abs(dx)}`;
      const dyText = dy > 0 ? `UP ${dy}` : `DOWN ${Math.abs(dy)}`;

      return {
        question: `TRANSLATE (${x}, ${y}) ${dxText}, ${dyText}`,
        answer: `${nx},${ny}`,
        inputType: 'COORDINATE',
        complexity: 'COMBO',
        steps: [
          {
            prompt: `NEW X: ${x} ${dx > 0 ? `+ ${dx}` : `- ${Math.abs(dx)}`}`,
            answer: nx,
            clue: `Right adds to x; left subtracts from x.`,
            resultLabel: `x' = ${nx}`
          },
          {
            prompt: `NEW Y: ${y} ${dy > 0 ? `+ ${dy}` : `- ${Math.abs(dy)}`}`,
            answer: ny,
            clue: `Up adds to y; down subtracts from y.`,
            resultLabel: `y' = ${ny}`
          },
          {
            prompt: `PLOT IMAGE (${nx}, ${ny}) ON GRID`,
            answer: `${nx},${ny}`,
            inputType: 'COORDINATE',
            clue: `Tap (${nx}, ${ny}) or use arrow keys to slide there.`,
            resultLabel: `(${nx}, ${ny})`
          }
        ]
      };
    },
    // Floor 92: Reflections across x-axis or y-axis (COORDINATE; 8.G.A.3)
    2: () => {
      const x = pickRandom([-4, -3, -2, -1, 1, 2, 3, 4]);
      const y = pickRandom([-4, -3, -2, -1, 1, 2, 3, 4]);
      const overX = Math.random() < 0.5;
      const nx = overX ? x : -x;
      const ny = overX ? -y : y;
      const axis = overX ? 'X-AXIS' : 'Y-AXIS';

      return {
        question: `REFLECT (${x}, ${y}) ACROSS THE ${axis}`,
        answer: `${nx},${ny}`,
        inputType: 'COORDINATE',
        complexity: 'QUICK',
        steps: [
          {
            prompt: `PLOT REFLECTION OF (${x}, ${y}) OVER ${axis}:`,
            answer: `${nx},${ny}`,
            inputType: 'COORDINATE',
            clue: overX
              ? 'Reflecting across the x-axis keeps x and flips the sign of y.'
              : 'Reflecting across the y-axis flips the sign of x and keeps y.',
            resultLabel: `(${nx}, ${ny})`
          }
        ]
      };
    },
    // Floor 93: Rotations about Origin (180° or 90° CCW; COORDINATE; 8.G.A.3)
    3: () => {
      const x = pickRandom([-4, -3, -2, -1, 1, 2, 3, 4]);
      const y = pickRandom([-4, -3, -2, -1, 1, 2, 3, 4]);
      const is180 = Math.random() < 0.5;
      const nx = is180 ? -x : -y;
      const ny = is180 ? -y : x;
      const label = is180 ? '180°' : '90° CCW';

      return {
        question: `ROTATE (${x}, ${y}) ${label} ABOUT ORIGIN (0,0)`,
        answer: `${nx},${ny}`,
        inputType: 'COORDINATE',
        complexity: 'COMBO',
        steps: [
          {
            prompt: `FIND NEW X FOR (${x}, ${y}) UNDER ${label} ROTATION:`,
            answer: nx,
            clue: is180 ? '180° flips both signs: (x, y) → (−x, −y).' : '90° CCW maps (x, y) → (−y, x).',
            resultLabel: `x' = ${nx}`
          },
          {
            prompt: `PLOT ROTATED IMAGE (${nx}, ${ny}) ON GRID:`,
            answer: `${nx},${ny}`,
            inputType: 'COORDINATE',
            clue: `Plot (${nx}, ${ny}) on the coordinate grid.`,
            resultLabel: `(${nx}, ${ny})`
          }
        ]
      };
    },
    // Floor 94: Dilations from Origin by Scale Factor k (revisits T15 Scale; ORDERED_PAIR; 8.G.A.3)
    4: () => {
      const x = pickRandom([-4, -3, -2, 1, 2, 3, 4]);
      const y = pickRandom([-4, -3, -2, 1, 2, 3, 4]);
      const k = pickRandom([2, 3, 4]);
      const nx = x * k;
      const ny = y * k;
      const ans = `(${nx},${ny})`;

      return {
        question: `DILATE (${x}, ${y}) BY SCALE FACTOR k=${k}`,
        answer: ans,
        inputType: 'ORDERED_PAIR',
        complexity: 'COMBO',
        steps: [
          {
            prompt: `SCALE X: ${x} * ${k}`,
            answer: nx,
            inputType: 'NUMPAD',
            clue: `Multiply the x-coordinate by scale factor ${k}.`,
            resultLabel: `x' = ${nx}`
          },
          {
            prompt: `SCALE Y: ${y} * ${k}`,
            answer: ny,
            inputType: 'NUMPAD',
            clue: `Multiply the y-coordinate by scale factor ${k}.`,
            resultLabel: `y' = ${ny}`
          },
          {
            prompt: `ENTER DILATED POINT (${nx}, ${ny}):`,
            answer: ans,
            inputType: 'ORDERED_PAIR',
            clue: `Enter (${nx}, ${ny}) into the ordered-pair slots.`,
            resultLabel: ans
          }
        ]
      };
    }
  },
  20: {
    // Floor 96: Pythagorean Theorem with Friendly Triples (revisits T16 Roots; 8.G.B.7)
    1: () => {
      const triples: Array<[number, number, number]> = [
        [3, 4, 5],
        [6, 8, 10],
        [5, 12, 13],
        [9, 12, 15],
      ];
      const [a, b, c] = pickRandom(triples);
      const sumSq = a * a + b * b;

      return {
        question: `RIGHT TRIANGLE LEGS a=${a}, b=${b}. FIND HYPOTENUSE c:`,
        answer: c.toString(),
        complexity: 'COMBO',
        steps: [
          {
            prompt: `COMPUTE a² + b² = ${a}² + ${b}²`,
            answer: sumSq,
            clue: `Square each leg (${a * a} + ${b * b}) and add them.`,
            resultLabel: `c² = ${sumSq}`
          },
          {
            prompt: `TAKE SQUARE ROOT: √${sumSq}`,
            answer: c,
            clue: `Find the positive number whose square is ${sumSq}.`,
            resultLabel: `c = ${c}`
          }
        ]
      };
    },
    // Floor 97: Distance Between Two Points on Coordinate Plane (revisits T8 & T16; 8.G.B.8)
    2: () => {
      const triples: Array<[number, number, number]> = [
        [3, 4, 5],
        [4, 3, 5],
        [6, 8, 10],
        [5, 12, 13],
      ];
      const [dx, dy, dist] = pickRandom(triples);
      const x1 = pickRandom([0, 1, 2]);
      const y1 = pickRandom([0, 1, 2]);
      const x2 = x1 + dx;
      const y2 = y1 + dy;

      return {
        question: `DISTANCE BETWEEN (${x1}, ${y1}) AND (${x2}, ${y2}):`,
        answer: dist.toString(),
        complexity: 'COMBO',
        steps: [
          {
            prompt: `HORIZONTAL CHANGE Δx = ${x2} - ${x1}`,
            answer: dx,
            clue: 'Find the horizontal leg Δx = x₂ − x₁.',
            resultLabel: `Δx = ${dx}`
          },
          {
            prompt: `VERTICAL CHANGE Δy = ${y2} - ${y1}`,
            answer: dy,
            clue: 'Find the vertical leg Δy = y₂ − y₁.',
            resultLabel: `Δy = ${dy}`
          },
          {
            prompt: `HYPOTENUSE √(${dx}² + ${dy}²):`,
            answer: dist,
            clue: `Compute √(${dx * dx} + ${dy * dy}) = √${dx * dx + dy * dy}.`,
            resultLabel: `d = ${dist}`
          }
        ]
      };
    },
    // Floor 98: Volume of Cylinder, Cone, and Sphere with friendly pi ≈ 3 (revisits T15; 8.G.C.9)
    3: () => {
      const shape = pickRandom(['CYLINDER', 'CONE', 'SPHERE'] as const);
      if (shape === 'CYLINDER') {
        const r = pickRandom([2, 3, 4]);
        const h = pickRandom([3, 4, 5]);
        const base = 3 * r * r;
        const vol = base * h;
        return {
          question: `CYLINDER VOLUME (π≈3): r=${r}, h=${h}`,
          answer: vol.toString(),
          complexity: 'COMBO',
          steps: [
            {
              prompt: `CIRCLE BASE AREA (π≈3): 3 * ${r}²`,
              answer: base,
              clue: `Square radius ${r} first, then multiply by 3.`,
              resultLabel: `B = ${base}`
            },
            {
              prompt: `MULTIPLY BY HEIGHT: ${base} * ${h}`,
              answer: vol,
              clue: 'Cylinder volume is Base Area × height.',
              resultLabel: `V = ${vol}`
            }
          ]
        };
      }

      if (shape === 'CONE') {
        const r = pickRandom([2, 3, 4]);
        const h = pickRandom([3, 4, 5, 6]);
        const rSq = r * r;
        const vol = rSq * h; // (1/3) * 3 * r^2 * h = r^2 * h
        return {
          question: `CONE VOLUME (π≈3): r=${r}, h=${h}`,
          answer: vol.toString(),
          complexity: 'COMBO',
          steps: [
            {
              prompt: `COMPUTE r² = ${r} * ${r}`,
              answer: rSq,
              clue: `Since (1/3) × π ≈ (1/3) × 3 = 1, cone volume simplifies to r² × h!`,
              resultLabel: `r² = ${rSq}`
            },
            {
              prompt: `CONE VOLUME (1/3·3·r²·h): ${rSq} * ${h}`,
              answer: vol,
              clue: `Multiply r² (${rSq}) by height (${h}).`,
              resultLabel: `V = ${vol}`
            }
          ]
        };
      }

      const r = pickRandom([2, 3]);
      const rCube = r * r * r;
      const vol = 4 * rCube; // (4/3) * 3 * r^3 = 4 * r^3
      return {
        question: `SPHERE VOLUME (π≈3): r=${r}`,
        answer: vol.toString(),
        complexity: 'COMBO',
        steps: [
          {
            prompt: `COMPUTE r³ = ${r} * ${r} * ${r}`,
            answer: rCube,
            clue: `Cube the radius ${r} first.`,
            resultLabel: `r³ = ${rCube}`
          },
          {
            prompt: `SPHERE VOLUME (4/3·3·r³): 4 * ${rCube}`,
            answer: vol,
            clue: 'With π ≈ 3, (4/3) × 3 = 4, so multiply 4 × r³.',
            resultLabel: `V = ${vol}`
          }
        ]
      };
    },
    // Floor 99: Scatter Plot Line of Best Fit Prediction (revisits T17; 8.SP.A.3)
    4: () => {
      const m = pickRandom([2, 3, 4, 5]);
      const b = pickRandom([10, 15, 20, 25]);
      const x = pickRandom([4, 5, 6, 8, 10]);
      const prod = m * x;
      const pred = prod + b;

      return {
        question: `TREND LINE y = ${m}x + ${b}. PREDICT y AT x = ${x}:`,
        answer: pred.toString(),
        complexity: 'COMBO',
        steps: [
          {
            prompt: `COMPUTE RATE TERM: ${m} * ${x}`,
            answer: prod,
            clue: `Multiply slope ${m} by input x = ${x}.`,
            resultLabel: `${m}(${x}) = ${prod}`
          },
          {
            prompt: `ADD BASELINE: ${prod} + ${b}`,
            answer: pred,
            clue: `Add the y-intercept ${b} to get the predicted value.`,
            resultLabel: `y = ${pred}`
          }
        ]
      };
    }
  }
};
