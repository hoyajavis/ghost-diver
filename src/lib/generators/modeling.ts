import { ProblemGenerator } from '../mathGenerators';
import { modelingGrade7Generators } from './modelingGrade7';
import { modelingGrade8Generators } from './modelingGrade8';

export const modelingGenerators: Record<number, Record<number, ProblemGenerator>> = {
  ...modelingGrade7Generators,
  ...modelingGrade8Generators,
};
