// TypeScript declarations for scripts/adapter-registry.js
// Generated as part of FAIF core typing initiative.
// This module is pure CommonJS; declarations allow TS consumers to import safely.

export interface BootstrapSpec {
  file: string;
  dir: string;
  globalDir: string;
}

export interface AdapterDescriptor {
  id: string;
  name: string;
  env: string;
  default: () => string;
  adapterRoot: string;
  runtimeRoot: string;
  bootstrap: BootstrapSpec;
  skillsSubdir: string | null;
  layers: Record<string, string>;
  skipLayersPerProject?: string[];
}

export interface AgentViewEntry {
  name: string;
  env: string;
  default: () => string;
  adapterRoot: string;
  skillsSubdir: string | null;
}

export interface E2ESpecEntry {
  name: string;
  env: string;
  adapterRoot: string;
}

export interface LayerOverrides {
  [layer: string]: string;
}

/** The canonical adapter registry table. Keyed by adapter id. */
export const ADAPTERS: Record<string, AdapterDescriptor>;

/** List of all adapter ids. */
export const ADAPTER_IDS: string[];

/** Type guard: true if id is a registered adapter. */
export function isAdapter(id: string): boolean;

/** Get adapter descriptor by id, or null if not registered. */
export function get(id: string): AdapterDescriptor | null;

/** Compatibility view for agent-paths.AGENTS. */
export function agentsView(): Record<string, AgentViewEntry>;

/** Compatibility view for adapter-runtime.SPECS. */
export function specsView(): Record<string, BootstrapSpec>;

/** Compatibility view for adapter-runtime.DEFAULT_ROOTS. */
export function defaultRootsView(): Record<string, string>;

/** Compatibility view for adapter-runtime.LABELS. */
export function labelsView(): Record<string, string>;

/** Compatibility view for doctor.ADAPTER_ROOTS. */
export function adapterRootsView(): string[];

/** Compatibility view for E2E ADAPTER_SPECS. */
export function e2eSpecsView(): Record<string, E2ESpecEntry>;

/** Installer layer overrides for a given adapter. */
export function layersView(id: string): LayerOverrides;

/** Layers to skip per-project for a given adapter. */
export function skipLayersPerProject(id: string): string[];

declare const _module: {
  ADAPTERS: typeof ADAPTERS;
  ADAPTER_IDS: typeof ADAPTER_IDS;
  isAdapter: typeof isAdapter;
  get: typeof get;
  agentsView: typeof agentsView;
  specsView: typeof specsView;
  defaultRootsView: typeof defaultRootsView;
  labelsView: typeof labelsView;
  adapterRootsView: typeof adapterRootsView;
  e2eSpecsView: typeof e2eSpecsView;
  layersView: typeof layersView;
  skipLayersPerProject: typeof skipLayersPerProject;
};
export = _module;
