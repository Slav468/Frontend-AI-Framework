// TypeScript declarations for scripts/refscheck.js
// Part of FAIF core typing initiative.

export interface LayoutSection {
  [section: string]: string[];
}

export interface Layouts {
  root: LayoutSection;
  cline: LayoutSection;
  cursor: LayoutSection;
}

/** Mapping of trigger include sections to their layer directories, per layout. */
export const layouts: Layouts;

/** Check if a ref exists in any of the given directories with supported extensions. */
export function existsAny(ref: string, dirs: string[]): string | null;

/** Result of refscheck: unresolved errors and unknown sections. */
export interface RefscheckResult {
  unresolved: string[];
  unknownSections: Map<string, { refs: number; triggers: string[] }>;
}

/** Run refscheck against a target directory. Returns results without exiting. */
export function checkRefs(
  targetDir?: string,
  layoutName?: 'root' | 'cline' | 'cursor',
): RefscheckResult;
