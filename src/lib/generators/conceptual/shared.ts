import { ConceptualArchetype, MathProblem } from '../../../types';

export type ConceptualGenerator = (rng?: () => number) => Omit<MathProblem, 'type'>;

export interface TaggedConceptualGenerator {
  id: string;
  archetype: ConceptualArchetype;
  generate: ConceptualGenerator;
}

export function randInt(min: number, max: number, rng: () => number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function pick<T>(items: readonly T[], rng: () => number): T {
  const index = Math.min(items.length - 1, Math.floor(rng() * items.length));
  return items[index];
}

export function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function formatNumber(n: number): string {
  return n.toLocaleString('en-US');
}

export function buildChoiceProblem(params: {
  question: string;
  answer: string;
  distractors: string[];
  archetype: ConceptualArchetype;
  promptLines?: string[];
  rng: () => number;
}): Omit<MathProblem, 'type'> {
  const { question, answer, distractors, archetype, promptLines, rng } = params;
  const unique = Array.from(new Set([answer, ...distractors]));
  const choices = shuffle(unique, rng);
  return {
    question,
    answer,
    complexity: 'QUICK',
    category: 'CONCEPTUAL',
    archetype,
    ...(promptLines ? { promptLines } : {}),
    choices,
    steps: [],
  };
}

export function buildBenchmarkProblem(params: {
  question: string;
  answer: '<' | '=' | '>';
}): Omit<MathProblem, 'type'> {
  return {
    question: params.question,
    answer: params.answer,
    complexity: 'QUICK',
    category: 'CONCEPTUAL',
    archetype: 'BENCHMARK_COMPARE',
    inputType: 'RELATIONSHIP',
    steps: [],
  };
}

export function compareNumbers(left: number, right: number): '<' | '=' | '>' {
  if (left < right) return '<';
  if (left > right) return '>';
  return '=';
}
