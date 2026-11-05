// TypeScript declarations for scripts/version-resolver.js
// Part of FAIF core typing initiative.

export interface TechnologySpec {
  package?: string;
  ruleFamily?: RuleFamilySpec;
  supportedMajors?: number[];
  [key: string]: unknown;
}

export interface RuleFamilySpec {
  byMajor?: Record<string, string>;
  generic?: string | null;
  [key: string]: unknown;
}

export interface TechnologyResolution {
  name: string;
  package: string;
  declared: string | null;
  resolved: string | null;
  major: number | null;
  majorSource: 'resolved' | 'declared' | 'unknown';
  source: 'lockfile' | 'manifest' | 'unknown';
  status: 'absent' | 'resolved' | 'declared-only';
  confidence: 'none' | 'high' | 'medium';
  supportedMajors: number[] | null;
  supportedMajor: boolean | null;
}

export interface RuleFamilyDecision {
  ruleFamily: string | null;
  status: 'version-routed' | 'unsupported-major' | 'generic' | 'unresolved';
  reason: string;
}

export interface CompatFinding {
  technology: string;
  status: 'unknown' | string;
  reason: string;
  evidence: Record<string, number | null> | null;
}

export interface ConflictFinding {
  technology: string;
  id: string;
  status: string;
  reason: string;
  evidence: string | null;
}

export interface DetectionResult {
  manifest: Record<string, string>;
  lock: {
    resolved: Record<string, string>;
    type: string;
  };
  packageManager: string;
  hasManifest: boolean;
}

export interface VersionResolutionResult {
  schemaVersion: number;
  engine: string;
  root: string;
  baseline: string;
  packageManager: string;
  technologies: Record<string, TechnologyResolution>;
  routing: Record<string, RuleFamilyDecision>;
  compatibility: CompatFinding[];
  conflicts: ConflictFinding[];
  status: 'NO_BASELINE' | 'UNRESOLVED' | 'RESOLVED' | 'PARTIAL' | 'DECLARED-ONLY';
}

export interface ContextBlockTechnology {
  declared: string | null;
  resolved: string | null;
  major: number | 'unknown';
  majorSource: string;
  source: string;
  status: string;
  supportedMajor: number | null;
}

export interface ContextBlockRouting {
  ruleFamily: string;
  status: string;
}

export interface ContextBlock {
  status: string;
  packageManager: string | null;
  technologies: Record<string, ContextBlockTechnology>;
  routing: Record<string, ContextBlockRouting>;
}

export interface RouteDecision {
  ruleFamily: string;
  status: string;
  reason: string;
  major: number | null;
  majorSource: string;
  versionStatus: string;
}

export interface RouteIncludesResult {
  includes: string[];
  decisions: Record<string, RouteDecision>;
}

/** Relative path to the technology baseline config. */
export const BASELINE_RELATIVE: string;

/** Load the technology baseline from config/technology-baseline.json. */
export function loadBaseline(opts?: {
  path?: string;
}): { path: string; [key: string]: unknown } | null;

/** Detect declared dependencies and lockfile versions for a project root. */
export function detect(root: string): DetectionResult;

/** Resolve a single technology's version and routing family. */
export function resolveTechnology(
  name: string,
  spec: TechnologySpec,
  detected: DetectionResult,
): TechnologyResolution;

/** Select a rule family for a technology based on its version resolution. */
export function selectRuleFamily(
  spec: TechnologySpec,
  resolution: TechnologyResolution,
): RuleFamilyDecision;

/** Resolve all technologies for a project root. */
export function resolve(root?: string, opts?: { baseline?: unknown }): VersionResolutionResult;

/** Compact projection of a resolution result for the agent/context layer. */
export function contextBlock(result: VersionResolutionResult): ContextBlock;

/** Version-aware routing: prune version-gated siblings, add resolved family. */
export function routeIncludes(
  projectDir: string | undefined,
  includes: string[],
  opts?: { baseline?: unknown },
): RouteIncludesResult | null;

/** Extract major version number from a technologies map. */
export function majorOf(
  technologies: Record<string, TechnologyResolution>,
  name: string,
): number | null;
