// TypeScript declarations for scripts/simcheck.js
// Part of FAIF core typing initiative.

export interface SimcheckProblem {
  file: string;
  message: string;
}

export interface SimcheckResult {
  filesTotal: number;
  problems: SimcheckProblem[];
}

/** Default directories scanned by simcheck (prose layers requiring real content). */
export const DEFAULT_DIRS: string[];

/** Threshold: content lines below this = stub file. */
export const STUB_THRESHOLD: number;

/** Files allowed to be intentionally tiny. */
export const ALLOWLIST: string[];

/** Normalize a markdown body for duplicate detection. */
export function normalizeBody(raw: string): string;

/** Count content lines (non-heading, non-fence, non-blank). */
export function contentLineCount(raw: string): number;

/** Walk a directory collecting .md files. */
export function walk(dir: string, arr: { p: string; rel: string }[], root: string): void;

/** Run simcheck against given directories. Returns results without exiting. */
export function runSimcheck(dirs?: string[]): SimcheckResult;
