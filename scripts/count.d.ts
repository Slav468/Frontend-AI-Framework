// TypeScript declarations for scripts/count.js
// Part of FAIF core typing initiative.

export interface CountRow {
  count: number | null;
  lineIdx: number;
  parts: string[];
}

export interface ManifestContent {
  [layer: string]: number;
}

export interface Manifest {
  name: string;
  version: string;
  new_layers: string[];
  note: string;
  content: ManifestContent;
  layer_versions?: Record<string, string>;
}

/** Per-layer file counts computed from disk. */
export const content: ManifestContent;

/** SHA-256 of all file contents per layer. Detects layer drift between releases. */
export const layerVersions: Record<string, string>;

/** Compute the SHA-256 layer hash for a given directory. */
export function layerHash(dir: string): string | null;

/** List of content layers tracked by the manifest. */
export const LAYERS: string[];

/** AI-friendly root files counted separately from content layers. */
export const ROOT_FILES: string[];

/** Files ignored during counting (generated artifacts). */
export const IGNORED_FILES: Set<string>;

/** Parse a count segment like "17 files", "5", " 13 files" into a number. */
export function parseCount(seg: string): number | null;

/** Parse README rows into a Map<layer, CountRow>. */
export function readmeRows(text: string): Map<string, CountRow>;

/** Parse USAGE.md rows into a Map<layer, CountRow>. */
export function usageRows(text: string): Map<string, CountRow>;

/** Sync README inventory counts. Returns synced text or original if unchanged. */
export function syncReadme(text: string, content: ManifestContent): string;

/** Sync USAGE.md inventory counts. Returns synced text or original if unchanged. */
export function syncUsage(text: string, content: ManifestContent): string;

/** Write MANIFEST.json with current counts and version. Returns number of changes. */
export function writeManifest(): number;

/** Print the layer inventory table to stdout. */
export function printInventory(): number;

/** Run the --check guard: exit 0 if in sync, exit 1 with error message if drift. */
export function check(): void;

/** Get package.json version, or null if absent. */
export function pkgVersion(): string | null;

/** Count files in a directory recursively (excluding node_modules, .git). */
export function countFiles(dir: string): number;
