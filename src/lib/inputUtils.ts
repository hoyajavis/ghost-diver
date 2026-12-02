import { InputType, MathProblem, MathStep } from '../types';

export function hasProblemSteps(problem: MathProblem): problem is MathProblem & { steps: MathStep[] } {
  return Array.isArray(problem.steps) && problem.steps.length > 0;
}

export function getCurrentStep(problem: MathProblem, hintStepIndex: number | null): MathStep | null {
  if (hintStepIndex === null || !hasProblemSteps(problem)) {
    return null;
  }
  return problem.steps[hintStepIndex] ?? null;
}

export function getExpectedAnswer(problem: MathProblem, hintStepIndex: number | null): string {
  const currentStep = getCurrentStep(problem, hintStepIndex);
  return currentStep ? currentStep.answer.toString() : problem.answer.toString();
}

export function getActiveChoices(problem: MathProblem, currentStep: MathStep | null): string[] | undefined {
  if (currentStep) {
    return currentStep.choices;
  }
  return problem.choices;
}

export function getActiveMultiSelectOptions(
  problem: MathProblem,
  currentStep: MathStep | null
): string[] | undefined {
  if (currentStep) {
    // Only reuse multi-select options if the step expects comma-separated options from that pool
    if (problem.multiSelectOptions && currentStep.answer.toString().includes(',')) {
      return problem.multiSelectOptions;
    }
    return undefined;
  }
  return problem.multiSelectOptions;
}

export function getRequireSimplified(problem: MathProblem, currentStep: MathStep | null): boolean {
  if (currentStep) {
    return Boolean(currentStep.requireSimplified);
  }
  return Boolean(problem.requireSimplified);
}

const ALGEBRA_EXPR_PATTERN = /^-?\d+\(x[+-]\d+\)$/;

export function formatAlgebraExprSlot(outer: string, inner: string): string {
  const cleanOuter = outer.trim();
  const cleanInner = inner.trim();
  if (!cleanOuter || !cleanInner) return '';
  if (cleanInner.startsWith('-')) {
    return `${cleanOuter}(x-${cleanInner.slice(1)})`;
  }
  return `${cleanOuter}(x+${cleanInner})`;
}

export function inferInputType(problem: MathProblem, currentStep: MathStep | null): InputType {
  if (currentStep) {
    if (currentStep.inputType) return currentStep.inputType;
    const expected = currentStep.answer.toString();
    const compact = expected.replace(/\s+/g, '');
    if (ALGEBRA_EXPR_PATTERN.test(compact)) return 'ALGEBRA_EXPR';
    if (expected.includes('/')) return 'FRACTION';
    if (expected.includes(':')) return 'RATIO';
    if (expected.includes(',')) return 'COORDINATE';
    if (['<', '>', '=', '≤', '≥'].includes(expected)) return 'RELATIONSHIP';
    if (
      expected.includes('<') ||
      expected.includes('>') ||
      expected.includes('≤') ||
      expected.includes('≥')
    ) {
      return 'INEQUALITY';
    }
    return 'NUMPAD';
  }
  if (problem.inputType) return problem.inputType;
  if (ALGEBRA_EXPR_PATTERN.test(problem.answer.toString().replace(/\s+/g, ''))) {
    return 'ALGEBRA_EXPR';
  }
  return 'NUMPAD';
}

export const RELATIONSHIP_SYMBOLS = ['<', '=', '>'] as const;
export const INCLUSIVE_RELATIONSHIP_SYMBOLS = ['<', '≤', '=', '≥', '>'] as const;

export function resolveRelationshipShortcutKey(
  key: string,
  shiftKey: boolean,
  includeInclusive: boolean
): string | null {
  const symbols: readonly string[] = includeInclusive
    ? INCLUSIVE_RELATIONSHIP_SYMBOLS
    : RELATIONSHIP_SYMBOLS;

  if (symbols.includes(key)) {
    return key;
  }

  if (!shiftKey) {
    const upper = key.toUpperCase();
    const letterIdx = ['A', 'B', 'C', 'D', 'E'].indexOf(upper);
    const numIdx = ['1', '2', '3', '4', '5'].indexOf(upper);
    const idx = letterIdx !== -1 ? letterIdx : numIdx;
    if (idx !== -1 && idx < symbols.length) {
      return symbols[idx];
    }
  }

  return null;
}

