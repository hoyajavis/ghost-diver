import { ProblemGenerator } from '../mathGenerators';

const pickRandom = <T,>(items: readonly T[]): T =>
  items[Math.floor(Math.random() * items.length)];

export const modelingGenerators: Record<number, Record<number, ProblemGenerator>> = {
  11: {
    // Floor 51: Identifying the Constant of Proportionality (k) from tables
    1: () => {
      const k = Math.floor(Math.random() * 8) + 2; // 2 to 9
      const x1 = Math.floor(Math.random() * 3) + 1;
      const x2 = x1 + Math.floor(Math.random() * 3) + 1;
      const y1 = k * x1;
      const y2 = k * x2;
      
      return {
        question: `FIND k: x=[${x1}, ${x2}], y=[${y1}, ${y2}]`,
        answer: k.toString(),
        complexity: 'COMBO',
        steps: [
          {
            prompt: `DIVIDE y BY x: ${y1} / ${x1}`,
            answer: k,
            clue: 'Constant of proportionality k = y ÷ x for any pair.',
            resultLabel: `k = ${k}`
          },
          {
            prompt: `VERIFY WITH SECOND PAIR: ${y2} / ${x2}`,
            answer: k,
            clue: 'Check that the second y ÷ x ratio gives the same k.',
            resultLabel: `Verified: k=${k}`
          }
        ]
      };
    },
    // Floor 52: Solving multi-step Ratio and Percentage problems (Tax, Tip, Markup)
    2: () => {
      const isTax = Math.random() > 0.5;
      const base = (Math.floor(Math.random() * 10) + 2) * 10; // 20 to 110
      const percent = isTax ? (Math.floor(Math.random() * 3) + 5) : (Math.floor(Math.random() * 3) * 5 + 10); // 5-7% tax or 10-20% tip
      const amount = Math.round(base * percent) / 100;
      const total = Math.round((base + amount) * 100) / 100;
      
      return {
        question: `${isTax ? 'TAX' : 'TIP'}: ${percent}% ON $${base}. TOTAL?`,
        answer: total.toString(),
        complexity: 'COMBO',
        steps: [
          {
            prompt: `CALCULATE ${percent}% OF ${base}`,
            answer: amount,
            clue: 'Find 1% (divide by 100) or 10% (divide by 10), then scale to the percent.',
            resultLabel: `${isTax ? 'Tax' : 'Tip'} = $${amount}`
          },
          {
            prompt: `ADD TO BASE: ${base} + ${amount}`,
            answer: total,
            clue: `Total = original base amount + ${isTax ? 'tax' : 'tip'}.`,
            resultLabel: `Total = $${total}`
          }
        ]
      };
    },
    // Floor 53: Simple Interest calculations (I = Prt, mental-friendly 2-step chain)
    3: () => {
      const p = pickRandom([100, 200, 300, 400, 500]);
      const r = pickRandom([2, 4, 5, 10]);
      const t = pickRandom([2, 3, 4]);
      const annual = (p * r) / 100;
      const i = annual * t;
      
      return {
        question: `INTEREST: P=$${p}, r=${r}%, t=${t}yrs. I=?`,
        answer: i.toString(),
        complexity: 'COMBO',
        steps: [
          {
            prompt: `1-YEAR INTEREST: ${r}% OF $${p}`,
            answer: annual,
            clue: 'Find 1 year of interest first: (Principal × rate) ÷ 100.',
            resultLabel: `1yr = $${annual}`
          },
          {
            prompt: `MULTIPLY BY ${t} YEARS: ${annual} * ${t}`,
            answer: i,
            clue: 'Simple interest I = P × r × t: multiply 1-year interest by years.',
            resultLabel: `I = $${i}`
          }
        ]
      };
    },
    // Floor 54: Conceptual Check (Proportional vs Linear)
    4: () => {
      const isProportional = Math.random() > 0.5;
      const m = Math.floor(Math.random() * 4) + 2;
      const b = Math.floor(Math.random() * 5) + 1;
      
      const eq = isProportional ? `y = ${m}x` : `y = ${m}x + ${b}`;
      
      return {
        question: `IS PROPORTIONAL? ${eq}`,
        answer: isProportional ? 'YES' : 'NO',
        complexity: 'QUICK',
        choices: ['YES', 'NO'],
        steps: [
          {
            prompt: `DOES ${eq} PASS THROUGH (0,0)?`,
            answer: isProportional ? 'YES' : 'NO',
            choices: ['YES', 'NO'],
            clue: 'Plug in x = 0: proportional equations give y = 0 (no "+ b" offset).',
            resultLabel: isProportional ? 'Proportional' : 'Not Prop.'
          }
        ]
      };
    }
  },
  12: {
    // Floor 56: Adding and Subtracting positive and negative fractions/decimals
    1: () => {
      const isFraction = Math.random() > 0.5;
      if (isFraction) {
        const d = [2, 3, 4, 5][Math.floor(Math.random() * 4)];
        const n1 = Math.floor(Math.random() * 5) + 1;
        const n2 = Math.floor(Math.random() * 5) + 1;
        const sign1 = Math.random() > 0.5 ? 1 : -1;
        const sign2 = Math.random() > 0.5 ? 1 : -1;
        
        const num1 = sign1 * n1;
        const num2 = sign2 * n2;
        const sumN = num1 + num2;
        
        return {
          question: `EVALUATE: ${num1}/${d} + (${num2}/${d})`,
          answer: `${sumN}/${d}`,
          complexity: 'QUICK',
          inputType: 'FRACTION',
          steps: [
            {
              prompt: `ADD NUMERATORS: ${num1} + (${num2})`,
              answer: sumN,
              clue: 'Combine the signed numerators using integer addition rules.',
              resultLabel: `Num = ${sumN}`
            },
            {
              prompt: `WRITE ${num1}/${d} + (${num2}/${d}) AS A FRACTION (OVER ${d})`,
              answer: `${sumN}/${d}`,
              clue: `Keep the shared denominator ${d}.`,
              resultLabel: `${sumN}/${d}`
            }
          ]
        };
      } else {
        const num1 = (Math.floor(Math.random() * 100) - 50) / 10;
        const num2 = (Math.floor(Math.random() * 100) - 50) / 10;
        const sum = Math.round((num1 + num2) * 10) / 10;
        
        return {
          question: `EVALUATE: ${num1.toFixed(1)} + (${num2.toFixed(1)})`,
          answer: sum.toString(),
          complexity: 'QUICK',
          steps: [
            {
              prompt: `ALIGN DECIMALS AND ADD: ${num1.toFixed(1)} + (${num2.toFixed(1)})`,
              answer: sum.toString(),
              clue: 'Line up decimal points and watch the signs (same add, opposite subtract).',
              resultLabel: `Sum = ${sum}`
            }
          ]
        };
      }
    },
    // Floor 57: Multiplying and Dividing negative fractions and mixed numbers
    2: () => {
      const isMult = Math.random() > 0.5;
      const d1 = [2, 3, 4][Math.floor(Math.random() * 3)];
      const d2 = [2, 3, 4][Math.floor(Math.random() * 3)];
      const n1 = (Math.floor(Math.random() * 5) + 1) * (Math.random() > 0.5 ? 1 : -1);
      const n2 = (Math.floor(Math.random() * 5) + 1) * (Math.random() > 0.5 ? 1 : -1);
      
      if (isMult) {
        const resN = n1 * n2;
        const resD = d1 * d2;
        return {
          question: `MULTIPLY: (${n1}/${d1}) * (${n2}/${d2})`,
          answer: `${resN}/${resD}`,
          complexity: 'COMBO',
          inputType: 'FRACTION',
          steps: [
            {
              prompt: `MULTIPLY NUMERATORS: ${n1} * ${n2}`,
              answer: resN,
              clue: 'Multiply straight across the top; same signs → positive, different → negative.',
              resultLabel: `Num = ${resN}`
            },
            {
              prompt: `MULTIPLY DENOMINATORS: ${d1} * ${d2}`,
              answer: resD,
              clue: 'Multiply straight across the bottom.',
              resultLabel: `Den = ${resD}`
            },
            {
              prompt: `WRITE (${n1}/${d1}) * (${n2}/${d2}) AS A FRACTION`,
              answer: `${resN}/${resD}`,
              clue: 'Place (num × num) over (den × den).',
              resultLabel: `${resN}/${resD}`
            }
          ]
        };
      } else {
        const recipN = n2 < 0 ? -d2 : d2;
        const recipD = Math.abs(n2);
        const finalN = n1 * recipN;
        const finalD = d1 * recipD;
        
        return {
          question: `DIVIDE: (${n1}/${d1}) / (${n2}/${d2})`,
          answer: `${finalN}/${finalD}`,
          complexity: 'COMBO',
          inputType: 'FRACTION',
          steps: [
            {
              prompt: `FLIP SECOND FRACTION (RECIPROCAL OF ${n2}/${d2})`,
              answer: `${recipN}/${recipD}`,
              inputType: 'FRACTION',
              clue: 'Keep–Change–Flip: swap the second fraction’s top and bottom, keeping its sign.',
              resultLabel: `Flip = ${recipN}/${recipD}`
            },
            {
              prompt: `MULTIPLY NUMERATORS: ${n1} * ${recipN}`,
              answer: finalN,
              clue: 'Multiply the first numerator by the reciprocal’s numerator.',
              resultLabel: `Num = ${finalN}`
            },
            {
              prompt: `MULTIPLY DENOMINATORS (${d1} * ${recipD}) & WRITE FRACTION`,
              answer: `${finalN}/${finalD}`,
              inputType: 'FRACTION',
              clue: 'Multiply the denominators and place the new numerator on top.',
              resultLabel: `${finalN}/${finalD}`
            }
          ]
        };
      }
    },
    // Floor 58: Multi-step operations with Rational Numbers
    3: () => {
      const a = ((Math.floor(Math.random() * 9) + 1) * (Math.random() > 0.5 ? 1 : -1)) / 2; // halves from -4.5 to 4.5
      const b = ((Math.floor(Math.random() * 9) + 1) * (Math.random() > 0.5 ? 1 : -1)) / 2;
      const c = (Math.floor(Math.random() * 4) + 2) * (Math.random() > 0.5 ? 1 : -1); // -5 to -2 or 2 to 5
      const sum = Math.round((a + b) * 10) / 10;
      const result = Math.round(sum * c * 10) / 10;

      return {
        question: `EVALUATE: (${a} + ${b < 0 ? `(${b})` : b}) * (${c})`,
        answer: result.toString(),
        complexity: 'COMBO',
        steps: [
          {
            prompt: `EVALUATE PARENTHESES: ${a} + ${b < 0 ? `(${b})` : b}`,
            answer: sum,
            clue: 'PEMDAS: combine the numbers inside the parentheses first.',
            resultLabel: `Paren = ${sum}`
          },
          {
            prompt: `MULTIPLY BY ${c}: ${sum} * (${c})`,
            answer: result,
            clue: `Multiply the parentheses result by ${c} and watch the sign.`,
            resultLabel: `Ans = ${result}`
          }
        ]
      };
    },
    // Floor 59: Conceptual Check (Rules of Signs)
    4: () => {
      const isMult = Math.random() > 0.5;
      const sameSign = Math.random() > 0.5;
      const expr = isMult
        ? (sameSign ? 'NEG * NEG' : 'POS * NEG')
        : (sameSign ? 'NEG / NEG' : 'NEG / POS');
      
      return {
        question: `SIGN OF: ${expr}`,
        answer: sameSign ? 'POS' : 'NEG',
        complexity: 'QUICK',
        choices: ['POS', 'NEG'],
        steps: [
          {
            prompt: `DO SIGNS MATCH IN ${expr}?`,
            answer: sameSign ? 'YES' : 'NO',
            choices: ['YES', 'NO'],
            clue: 'Check if both terms share the same sign (+/+ or -/-).',
            resultLabel: `Match = ${sameSign ? 'YES' : 'NO'}`
          },
          {
            prompt: `RESULTING SIGN OF ${expr}?`,
            answer: sameSign ? 'POS' : 'NEG',
            choices: ['POS', 'NEG'],
            clue: 'Same signs → POS; different signs → NEG.',
            resultLabel: `Sign = ${sameSign ? 'POS' : 'NEG'}`
          }
        ]
      };
    }
  },
  13: {
    // Floor 61: Factoring linear expressions (revisits T2 GCF; uses ALGEBRA_EXPR slot input)
    1: () => {
      const a = pickRandom([2, 3, 4, 5, 6]);
      const b = pickRandom([-6, -5, -4, -3, -2, 2, 3, 4, 5, 6]);
      const c = a * b;
      const expr = `${a}x ${c >= 0 ? '+' : '-'} ${Math.abs(c)}`;
      const factored = b >= 0 ? `${a}(x+${b})` : `${a}(x-${Math.abs(b)})`;

      return {
        question: `FACTOR: ${expr}`,
        answer: factored,
        inputType: 'ALGEBRA_EXPR',
        complexity: 'COMBO',
        steps: [
          {
            prompt: `FIND GCF OF ${a} AND ${Math.abs(c)}`,
            answer: a,
            inputType: 'NUMPAD',
            clue: `Both ${a}x and ${Math.abs(c)} are divisible by ${a}.`,
            resultLabel: `GCF = ${a}`
          },
          {
            prompt: `WRITE FACTORED FORM OF ${expr}`,
            answer: factored,
            inputType: 'ALGEBRA_EXPR',
            clue: `Divide both terms by ${a} to fill a(x + b). Use a minus sign for negative b.`,
            resultLabel: factored
          }
        ]
      };
    },
    // Floor 62: Two-step equations with negative coefficients (revisits T9-10 Equations)
    2: () => {
      const a = pickRandom([2, 3, 4, 5]);
      const x = pickRandom([-5, -4, -3, -2, 2, 3, 4, 5]);
      const b = pickRandom([2, 4, 6, 8, 10]);
      const rhs = -a * x + b;
      const isolated = rhs - b;

      return {
        question: `SOLVE: -${a}x + ${b} = ${rhs}`,
        answer: x.toString(),
        complexity: 'COMBO',
        steps: [
          {
            prompt: `SUBTRACT ${b} FROM BOTH SIDES: ${rhs} - ${b}`,
            answer: isolated,
            clue: `Undo + ${b} first by subtracting ${b} from ${rhs}.`,
            resultLabel: `-${a}x = ${isolated}`
          },
          {
            prompt: `DIVIDE BY -${a}: ${isolated} / (-${a})`,
            answer: x,
            clue: `Divide ${isolated} by -${a} and watch the sign rule!`,
            resultLabel: `x = ${x}`
          }
        ]
      };
    },
    // Floor 63: Multi-step inequalities with sign-flip awareness (revisits T10 Inequalities)
    3: () => {
      const flipSign = Math.random() > 0.5;
      const a = pickRandom([2, 3, 4]);
      const bound = pickRandom([2, 3, 4, 5]);
      const b = pickRandom([2, 4, 6]);
      if (flipSign) {
        const rhs = -a * bound + b;
        const isolated = rhs - b;
        return {
          question: `SOLVE FOR x: -${a}x + ${b} > ${rhs}`,
          answer: `<${bound}`,
          inputType: 'INEQUALITY',
          complexity: 'COMBO',
          steps: [
            {
              prompt: `SUBTRACT ${b} FROM ${rhs}: ${rhs} - ${b}`,
              answer: isolated,
              inputType: 'NUMPAD',
              clue: `Isolate -${a}x first by subtracting ${b} from both sides.`,
              resultLabel: `-${a}x > ${isolated}`
            },
            {
              prompt: `DIVIDE BY -${a} (FLIP SIGN!): -${a}x > ${isolated}`,
              answer: `<${bound}`,
              inputType: 'INEQUALITY',
              clue: 'Dividing by a negative flips > into <.',
              resultLabel: `x < ${bound}`
            }
          ]
        };
      }

      const rhs = a * bound + b;
      const isolated = rhs - b;
      return {
        question: `SOLVE FOR x: ${a}x + ${b} > ${rhs}`,
        answer: `>${bound}`,
        inputType: 'INEQUALITY',
        complexity: 'COMBO',
        steps: [
          {
            prompt: `SUBTRACT ${b} FROM ${rhs}: ${rhs} - ${b}`,
            answer: isolated,
            inputType: 'NUMPAD',
            clue: `Isolate ${a}x first by subtracting ${b} from both sides.`,
            resultLabel: `${a}x > ${isolated}`
          },
          {
            prompt: `DIVIDE BY ${a}: ${a}x > ${isolated}`,
            answer: `>${bound}`,
            inputType: 'INEQUALITY',
            clue: `Dividing by positive ${a} keeps the > direction the same.`,
            resultLabel: `x > ${bound}`
          }
        ]
      };
    },
    // Floor 64: Conceptual Check (Expression vs Equation)
    4: () => {
      const isEquation = Math.random() > 0.5;
      const a = pickRandom([2, 3, 4, 5]);
      const b = pickRandom([3, 5, 7, 9]);
      const rhs = pickRandom([11, 15, 19]);
      const sample = isEquation ? `${a}x + ${b} = ${rhs}` : `${a}x + ${b}`;
      const ans = isEquation ? 'EQUATION' : 'EXPRESSION';

      return {
        question: `CLASSIFY: ${sample}`,
        answer: ans,
        complexity: 'QUICK',
        choices: ['EXPRESSION', 'EQUATION'],
        steps: [
          {
            prompt: `DOES "${sample}" HAVE AN EQUALS SIGN (=)?`,
            answer: ans,
            choices: ['EXPRESSION', 'EQUATION'],
            clue: 'An equation has an "=" sign; an expression does not.',
            resultLabel: ans
          }
        ]
      };
    }
  },
  14: {
    // Floor 66: Theoretical Probability (revisits T4 simplified fractions)
    1: () => {
      const cases = [
        { fav: 2, total: 8, simp: '1/4' },
        { fav: 3, total: 6, simp: '1/2' },
        { fav: 4, total: 10, simp: '2/5' },
        { fav: 3, total: 12, simp: '1/4' },
        { fav: 2, total: 6, simp: '1/3' },
        { fav: 6, total: 8, simp: '3/4' },
      ];
      const item = pickRandom(cases);

      return {
        question: `BAG: ${item.fav} CYAN OF ${item.total} CHIPS. P(CYAN)?`,
        answer: item.simp,
        inputType: 'FRACTION',
        requireSimplified: true,
        complexity: 'COMBO',
        steps: [
          {
            prompt: `HOW MANY FAVORABLE CHIPS OUT OF ${item.total}?`,
            answer: item.fav,
            inputType: 'NUMPAD',
            clue: 'Probability = favorable outcomes ÷ total outcomes.',
            resultLabel: `${item.fav}/${item.total}`
          },
          {
            prompt: `SIMPLIFY PROBABILITY ${item.fav}/${item.total}`,
            answer: item.simp,
            inputType: 'FRACTION',
            requireSimplified: true,
            clue: 'Divide numerator and denominator by their greatest common factor.',
            resultLabel: `P = ${item.simp}`
          }
        ]
      };
    },
    // Floor 67: Sample Spaces (counting compound outcomes)
    2: () => {
      const scenarios = [
        { a: 2, b: 6, text: 'COIN (2) & DIE (6)' },
        { a: 3, b: 4, text: '3 RIGS & 4 CHIPS' },
        { a: 4, b: 5, text: '4 DOORS & 5 CODES' },
        { a: 2, b: 5, text: 'COIN (2) & SPINNER (5)' },
        { a: 3, b: 6, text: '3 CORES & DIE (6)' },
      ];
      const sc = pickRandom(scenarios);
      const total = sc.a * sc.b;

      return {
        question: `SAMPLE SPACE: ${sc.text}. OUTCOMES?`,
        answer: total.toString(),
        complexity: 'QUICK',
        steps: [
          {
            prompt: `MULTIPLY CHOICES: ${sc.a} * ${sc.b}`,
            answer: total,
            clue: 'Multiply the number of outcomes for each independent step.',
            resultLabel: `${total} outcomes`
          }
        ]
      };
    },
    // Floor 68: Mean Absolute Deviation (revisits T10 Mean with friendly symmetric data)
    3: () => {
      const mean = pickRandom([6, 8, 10, 12]);
      const mad = pickRandom([1, 2, 3, 4]);
      const data = [mean - mad, mean - mad, mean + mad, mean + mad];

      return {
        question: `FIND MAD OF [${data.join(', ')}]`,
        answer: mad.toString(),
        complexity: 'COMBO',
        steps: [
          {
            prompt: `FIND MEAN OF [${data.join(', ')}]`,
            answer: mean,
            clue: 'Add the 4 values and divide by 4 (or spot the exact middle!).',
            resultLabel: `Mean = ${mean}`
          },
          {
            prompt: `AVG DISTANCE FROM MEAN ${mean} (MAD)?`,
            answer: mad,
            clue: `Each value is ${mad} away from ${mean}, so the average distance is ${mad}.`,
            resultLabel: `MAD = ${mad}`
          }
        ]
      };
    },
    // Floor 69: Predicting population counts from a small sample (revisits T7 Proportions)
    4: () => {
      const sample = 10;
      const hits = pickRandom([2, 3, 4, 6]);
      const scale = pickRandom([3, 4, 5, 6]);
      const pop = sample * scale;
      const predicted = hits * scale;

      return {
        question: `SAMPLE: ${hits} OF ${sample} ACTIVE. PREDICT OUT OF ${pop}:`,
        answer: predicted.toString(),
        complexity: 'COMBO',
        steps: [
          {
            prompt: `SCALE FACTOR: ${pop} / ${sample}`,
            answer: scale,
            clue: `Find how many times larger ${pop} is than the sample of ${sample}.`,
            resultLabel: `Scale = ×${scale}`
          },
          {
            prompt: `MULTIPLY SAMPLE HITS: ${hits} * ${scale}`,
            answer: predicted,
            clue: 'Scale the sample count up by the same factor.',
            resultLabel: `Predict = ${predicted}`
          }
        ]
      };
    }
  },
  15: {
    // Floor 71: Scale Drawings (revisits T7 Ratios & Unit Rates)
    1: () => {
      const scale = pickRandom([3, 4, 5, 6, 8, 10]);
      const drawing = pickRandom([2, 3, 4, 5, 6, 7]);
      const actual = scale * drawing;

      return {
        question: `SCALE 1cm=${scale}m. MAP=${drawing}cm. ACTUAL (m)?`,
        answer: actual.toString(),
        complexity: 'QUICK',
        steps: [
          {
            prompt: `MULTIPLY MAP LENGTH BY SCALE: ${drawing} * ${scale}`,
            answer: actual,
            clue: `Every 1 cm stands for ${scale} m, so multiply ${drawing} × ${scale}.`,
            resultLabel: `${actual} m`
          }
        ]
      };
    },
    // Floor 72: Circles using friendly pi ≈ 3 (mental-math friendly 7.G.B.4)
    2: () => {
      const isArea = Math.random() > 0.5;
      const r = pickRandom([2, 3, 4, 5]);
      if (isArea) {
        const rSq = r * r;
        const area = 3 * rSq;
        return {
          question: `CIRCLE AREA (π≈3): RADIUS r=${r}`,
          answer: area.toString(),
          complexity: 'COMBO',
          steps: [
            {
              prompt: `SQUARE THE RADIUS: ${r} * ${r}`,
              answer: rSq,
              clue: 'Circle area is A = π × r². Compute r² first.',
              resultLabel: `r² = ${rSq}`
            },
            {
              prompt: `MULTIPLY BY π≈3: 3 * ${rSq}`,
              answer: area,
              clue: `Multiply r² (${rSq}) by 3.`,
              resultLabel: `Area ≈ ${area}`
            }
          ]
        };
      }

      const d = 2 * r;
      const circ = 3 * d;
      return {
        question: `CIRCUMFERENCE (π≈3): RADIUS r=${r}`,
        answer: circ.toString(),
        complexity: 'COMBO',
        steps: [
          {
            prompt: `FIND DIAMETER: 2 * ${r}`,
            answer: d,
            clue: 'Diameter d = 2 × radius.',
            resultLabel: `d = ${d}`
          },
          {
            prompt: `MULTIPLY BY π≈3: 3 * ${d}`,
            answer: circ,
            clue: 'Circumference C = π × d.',
            resultLabel: `C ≈ ${circ}`
          }
        ]
      };
    },
    // Floor 73: Right Pyramid Volume (revisits T5 Rectangular Prism Volume)
    3: () => {
      const l = pickRandom([3, 4, 5, 6]);
      const w = pickRandom([2, 3, 4]);
      const h = pickRandom([3, 6, 9]);
      const baseArea = l * w;
      const volume = (baseArea * h) / 3;

      return {
        question: `PYRAMID VOL: BASE ${l}×${w}, HEIGHT ${h}`,
        answer: volume.toString(),
        complexity: 'COMBO',
        steps: [
          {
            prompt: `BASE AREA: ${l} * ${w}`,
            answer: baseArea,
            clue: 'Find the rectangular base area B = length × width first.',
            resultLabel: `B = ${baseArea}`
          },
          {
            prompt: `PYRAMID VOLUME: (${baseArea} * ${h}) / 3`,
            answer: volume,
            clue: `A pyramid holds 1/3 of a prism: divide ${h} by 3 first, then multiply by ${baseArea}.`,
            resultLabel: `V = ${volume}`
          }
        ]
      };
    },
    // Floor 74: Surface Area of a Cube (7.G.B.6)
    4: () => {
      const s = pickRandom([2, 3, 4, 5]);
      const face = s * s;
      const sa = 6 * face;

      return {
        question: `CUBE SURFACE AREA: SIDE s=${s}`,
        answer: sa.toString(),
        complexity: 'COMBO',
        steps: [
          {
            prompt: `AREA OF ONE SQUARE FACE: ${s} * ${s}`,
            answer: face,
            clue: 'Each face of a cube is a square with area s × s.',
            resultLabel: `1 face = ${face}`
          },
          {
            prompt: `MULTIPLY BY 6 FACES: 6 * ${face}`,
            answer: sa,
            clue: 'A cube has 6 identical square faces.',
            resultLabel: `SA = ${sa}`
          }
        ]
      };
    }
  },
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
