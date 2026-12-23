// Static dashboard content.
import { ROUTES } from '@/shared/config/routes';

export const PILLS = ['Factorizer', 'MemeGenerator', 'Finance', 'InfiniteParts', 'ExamFlow', 'AfroSimulator'];

/** Pills that open a working page; the rest show "coming soon". */
export const PILL_ROUTES: Partial<Record<string, string>> = {
  MemeGenerator: ROUTES.memeGenerator,
};
