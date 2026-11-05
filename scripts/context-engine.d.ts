// TypeScript declarations for scripts/context-engine.js
// Part of FAIF core typing initiative.

export interface SkillsConfig {
  core: string[];
  profiles: Record<string, { add?: string[]; host?: string[] }>;
  compose: Record<string, string[]>;
  activation: {
    auto: string[];
    'on-demand'?: string[];
    onDemand?: string[];
  };
  hostBuiltins?: string[];
  [key: string]: unknown;
}

export interface SkillsResult {
  core: string[];
  profile: string[];
  profileSkills: string[];
  auto: string[];
  onDemand: string[];
  host: string[];
  resolved: string[];
  count: number;
}

export interface AgentSkillsConfig {
  core: string[];
  profiles: Record<string, unknown>;
  compose: Record<string, string[]>;
  activation: {
    auto: string[];
    onDemand?: string[];
    'on-demand'?: string[];
  };
  hostBuiltins?: string[];
  [key: string]: unknown;
}

export interface ContextRoute {
  taskType: string;
  primaryTrigger: string | null;
  triggers: Array<{
    name: string;
    score: number;
    reasons: string[];
    loaded: boolean;
    skipReason?: string;
    [key: string]: unknown;
  }>;
  selectedTriggers: Array<{
    name: string;
    score: number;
    reasons: string[];
    [key: string]: unknown;
  }>;
  loadedTriggers: Array<{
    name: string;
    score: number;
    reasons: string[];
    [key: string]: unknown;
  }>;
  candidateTriggers: Array<{
    name: string;
    score: number;
    reasons: string[];
    [key: string]: unknown;
  }>;
  personas: string[];
  memory: Array<{
    ref: string;
    score: number;
    excerpt: string;
    [key: string]: unknown;
  }>;
  decisionTrace: unknown;
}

export interface ContextRepository {
  framework: { name: string; version?: string } | null;
  language: {
    typescript: boolean;
    aliases: string[];
    [key: string]: unknown;
  };
  styling: string[];
  state: string[];
  testing: string[];
  routing: string[];
  architecture: { style: string | null };
  conventions: {
    dominantFileNaming: string | null;
    conventionMiner?: Array<{
      kind: string;
      value: string;
      confidence: number;
    }>;
  };
  dependencyIntelligence?: {
    compatibility: Array<{ rule: string; status: string }>;
  };
  [key: string]: unknown;
}

export interface ContextFeedback {
  hints: string[];
  [key: string]: unknown;
}

export interface ConfigurationResult {
  status: 'OK' | 'ERROR';
  errors: string[];
  effective: {
    rules: Array<string | { id: string }>;
    skills: Array<string | { id: string }>;
    workflows: Array<string | { id: string }>;
    policies: Array<string | { id: string }>;
    commands: Array<string | { id: string }>;
  };
}

export interface ContextQualityMetrics {
  [key: string]: unknown;
}

export interface ContextQualityConfig {
  [key: string]: unknown;
}

export interface ContextEngineResult {
  schemaVersion: number;
  task: string;
  files: string[];
  route: ContextRoute;
  repository: ContextRepository;
  selected: string[];
  include: {
    rules: string[];
    skills: string[];
    workflows: string[];
    policies: string[];
    commands: string[];
  };
  reasons: Array<{ ref: string; reason: string }>;
  budget: { target: number; hard: number };
  feedback: ContextFeedback;
  versions: import('./version-resolver').ContextBlock;
  configuration: {
    agentId: string | null;
    status: string;
    errors: string[];
    added: Record<string, string[]>;
  };
  skills: SkillsResult;
  metrics: ContextQualityMetrics;
  quality: unknown;
  optimization: { changed: boolean; include: Record<string, string[]> };
  degradation: unknown;
}

/** Load agent skills config from canonical file or per-host override. */
export function loadAgentSkillsConfig(projectRoot: string): SkillsConfig;

/** Resolve skills for a given task and profile. */
export function resolveSkills(
  skillsConfig: AgentSkillsConfig,
  task: string,
  profile?: string,
  taskType?: string,
): SkillsResult;

/** Run a sibling runtime script as JSON subprocess. */
export function runJson(script: string, scriptArgs: string[]): unknown;

/** Build a complete context for a task in a project. */
export function buildContext(opts: {
  task: string;
  projectRoot?: string;
  agentId?: string | null;
  filePaths?: string[];
  json?: boolean;
}): ContextEngineResult;
