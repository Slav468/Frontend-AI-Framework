// TypeScript declarations for scripts/runtime.js
// Part of FAIF core typing initiative.
// Covers the public exports: run, renderHandoff, isHighRisk.
// Internal types are kept minimal; the full runtime state machine is
// intentionally not exhaustively typed to keep declarations maintainable.

export interface RunOptions {
  resume?: boolean;
  force?: boolean;
  paths?: string[];
  implementCommand?: string | null;
  fallbackCommands?: string[];
  reworkCommand?: string | null;
  reworkMode?: string | null;
  manualTrigger?: boolean;
  judge?: boolean;
  provider?: string | null;
  model?: string | null;
  maxAttempts?: string | number;
  maxFiles?: string | number;
  agentTimeoutMs?: string | number;
}

export interface RuntimeStatusInfo {
  status:
    | 'PASS'
    | 'FAIL'
    | 'IMPLEMENTATION_HANDOFF'
    | 'WAITING_FOR_REWORK'
    | 'ROUTING'
    | 'IMPLEMENTING'
    | 'VERIFYING'
    | 'RESUMING'
    | 'BLOCKED';
  runId: string;
  task: string;
  root: string;
  startedAt: string;
  finishedAt?: string;
  attempts?: Array<{
    attempt: number;
    status: string;
    failure?: { code: string; message: string };
  }>;
  handoff?: string;
  risk?: string;
  schemaVersion?: number;
  [key: string]: unknown;
}

export interface RenderHandoffInput {
  task: string;
  route: {
    taskType: string;
    primaryTrigger: string | null;
    personas: string[];
    budget?: { estimatedTokens?: number };
    decisionTrace?: unknown;
  };
  context?: {
    metrics?: {
      size?: { estimatedTokens?: number };
      quality?: { contextEfficiency?: string };
      coverage?: { taskTermCoverage?: number; signalCoverage?: number };
      relevance?: { score?: number };
      redundancy?: { score?: number };
    };
  };
  framework?: {
    package: string;
    version?: string;
    resolvedVia: string;
    locator?: string;
  };
  [key: string]: unknown;
}

/** Run the deterministic FAIF runtime for a task. */
export function run(root: string, task: string, opts?: RunOptions): Promise<RuntimeStatusInfo>;

/** Render the markdown handoff artifact from a runtime result. */
export function renderHandoff(runtime: RenderHandoffInput): string;

/** Check whether a task contains high-risk keywords. */
export function isHighRisk(task: string): boolean;
