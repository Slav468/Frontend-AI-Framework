# Architecture Index (V2/P phase reports)

The `V2-*` / `P*` files in `docs/` are the phase reports of the v2 build: one
document per subsystem, written when that subsystem landed. They are **live
architecture documentation**, not history — each maps to code that exists and
runs today. (Reports of *removed* subsystems live in `docs/archive/` — moved
there in PRs #98/#100.)

| Subsystem | Phase report | Code |
| --- | --- | --- |
| Routing (v2) | [ROUTING-V2-1.md](ROUTING-V2-1.md) · [AGENT-ROUTING-P5.md](AGENT-ROUTING-P5.md) | `config/routing-v2.json`, `scripts/route-task.js` |
| Verification engine | [VERIFICATION-ENGINE-V2.md](VERIFICATION-ENGINE-V2.md) · [VERIFICATION-ENGINE-V2-1.md](VERIFICATION-ENGINE-V2-1.md) · [VERIFICATION-HARDENING-P3.md](VERIFICATION-HARDENING-P3.md) | `scripts/verification.js`, runtime verification stage |
| Decision & regression learning | [DECISION-REGRESSION-LEARNING-V2-10.md](DECISION-REGRESSION-LEARNING-V2-10.md) | `npm run learning:analyze` / `learning:capture` / `learning:validate` |
| Impact & risk engine | [IMPACT-RISK-ENGINE-V2-7.md](IMPACT-RISK-ENGINE-V2-7.md) | `npm run impact`, `npm run risk` |
| Convention & dependency intelligence | [CONVENTION-DEPENDENCY-INTELLIGENCE-V2-8.md](CONVENTION-DEPENDENCY-INTELLIGENCE-V2-8.md) | `npm run conventions`, `scripts/dependency-intel.js` |
| Constraint self-review | [CONSTRAINT-SELF-REVIEW-V2-9.md](CONSTRAINT-SELF-REVIEW-V2-9.md) | `npm run constraints` |
| Context quality | [CONTEXT-QUALITY-P2.md](CONTEXT-QUALITY-P2.md) | `faif context-quality`, `scripts/context-quality.js` |
| Security hardening | [SECURITY-HARDENING-P10.2.md](SECURITY-HARDENING-P10.2.md) | `npm run security:audit`, `content-security.js` |
| Release hardening | [RELEASE-HARDENING-P10.md](RELEASE-HARDENING-P10.md) | `npm run release`, `scripts/release.js` |
| Developer experience | [DEVELOPER-EXPERIENCE-P8.md](DEVELOPER-EXPERIENCE-P8.md) | `faif diagnostics` |
| Diagnostics contract | [DEVELOPER-EXPERIENCE-P8.md](DEVELOPER-EXPERIENCE-P8.md) | `npm run diagnostics` |
| Extension API | [EXTENSION-API-P9.md](EXTENSION-API-P9.md) | `scripts/faif-cli.js` routes |
| Pre-commit hook | [AGENT-HOOKS.md](AGENT-HOOKS.md) | `.githooks/pre-commit.js` |
| Project map | [PROJECT-MAP.md](PROJECT-MAP.md) | `npm run project:graph` |
| v2 audit summary | [FAIF-V2-AUDIT.md](FAIF-V2-AUDIT.md) | audit of the whole v2 build |

Archived (removed subsystems — replication scheduling, evidence retention,
experiments, provenance): see `docs/archive/`, V2-11..V2-22 and the P4/P6/P7/P9
reports that documented them.
