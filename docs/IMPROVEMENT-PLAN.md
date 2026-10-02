# Improvement plan — checklist

Живой чек-лист плана улучшений: ✅ — сделано, ⬜ — впереди. Обновляется после
каждой задачи (правки включаются в коммит задачи).

Прогресс: **10/10**. Текущий шаг: **P1 benchmark**.

## Фаза A — дыры детерминированных гейтов

- [x] **A1** — tag-drift гейт в `scripts/health.js` (`[tag-drift]`: тег
  `vX.Y.Z` на HEAD обязан совпадать с `package.json`) + 3 фикстурных теста.
  Дрейф v1.5.1 разрешён: релиз доведён, тег переставлен (`a6729df`).
- [x] **A2** — SHA-пины в `.github/workflows/release.yml` (checkout v4.4.0,
  setup-node v4.4.0, gh-release v2.6.2; SHA проверены через `git ls-remote`)
  (`e05278f`).
- [x] **A3** — provenance-гейт eval-результатов: frontmatter
  (`eval/date/commit/agent/model/validated_by`) в новых файлах, автозаполнение
  `commit` из HEAD, `[unverified]` в `--score`, невалидный новейший результат =
  FAIL в `evals-staleness --strict`; 30 легаси-файлов бэкфиллены честно
  (`commit` из git-истории, маркер `unknown-pre-a3`) (`2599e8a`).

## Фаза B — tooling JS-скриптов

- [x] **B2** — убран шум в именовании: `scenarioify-data2.js` слит в единый
  `scripts/scenarioify-data.js` (30 сценариев, один require в `scenarioify.js`;
  эквивалентность `Object.assign(d1, d2)` доказана эталонным снапшотом)
  (`d469bf8`).
- [x] **B1** — самописный `scripts/stylecheck.js` (zero-dep, без
  devDependencies): 6 правил для `scripts/**/*.js` (77 файлов) — табы,
  trailing whitespace, LF, финальный newline, BOM, смешивание кавычек в
  requires/imports (лексический скан — sample-код в строках не триггерит);
  `--fix` для механических классов; встроен в `validate` → CI; 5 новых
  тестов. Baseline нормализован: 14 файлов, по одной строке
  (12 — отсутствовавший финальный newline, 2 — trailing whitespace).

## Фаза C — консолидация сложности

- [x] **C1** — аудит advisory-слоя выполнен (шаг 1): отчёт
  [advisory-layer-audit.md](advisory-layer-audit.md) — 25 модулей / 796 строк /
  71 npm-запись (55% всех npm-скриптов); всё нагружено (runtime + 30+ тестов +
  межмодульные цепочки), кандидатов на удаление нет. Предложение: 5 диспетчеров
  с подкомандами, 71 → 5 npm-записей (−66 при цели −40). Консолидация — шаг 2,
  по группам с полным гейтом на каждую. Прогресс: 그룹 1/5 (experiment) — ✅
  14→1 npm-запись, 5 файлов → `scripts/experiment.js`; группа 2/5 (evidence) — ✅
  21→1 npm-запись, 8 файлов → `scripts/evidence.js`; группа 3/5 (replication) — ✅
  9→1 npm-запись, 3 файла → `scripts/replication.js`; группа 4/5
  (validation-intel) — ✅ 16→1 npm-запись, 6 файлов → `scripts/validation-intel.js`;
  группа 5/5 (regression) — ✅ две модули (`regression-registry` +
  `regression-test-synthesis`) → `scripts/regression.js`, 8 подкоманд сохранены
  через `ROUTES`, npm-поверхность + все rewires и документация приведены к одному
  диспетчеру, гейты пройдены. C1 завершён (8/8): advisory layer audited (25
  modules / 796 lines / 71 npm entries), collapsed to 5 dispatchers (71 → 5 npm
  entries, −66 vs goal −40), per-group gates passed, CHANGELOG + IMPROVEMENT-PLAN
  updated (`341beec`).
- [x] **C2** — `CONTRIBUTING.md` расширен в контракт контрибьютора: карта
  слоёв (путь → гейт), обязательные команды перед коммитом (manifest →
  validate → test + health, `stylecheck --fix`), CI-only гейты и политика
  версий/тегов (package.json — источник истины; тег ставит только
  `npm run release`; `[tag-drift]` следит; опубликованные теги не двигаются).
  Попутно честно: `.husky/pre-commit` был спящим (нет `core.hooksPath` +
  потерян exec-бит) — бит восстановлен (100644→100755), активация на клон
  задокументирована.

## Фаза D — глубина контента

- [x] **D1** — метрика глубины знаний: отчёт по среднему размеру файлов/теме
  (сначала только отчёт, не гейт) → baseline → гейт. Тонкие темы:
  javascript, seo, security, markdown. Был создан `docs/knowledge-depth-metrics.md`
  (средний размер .md-файлов по темам, median/max/sum, перечень thin-тем при пороге
  1000 байт). Factually thin-темы в репозитории: `CONTEXT-ENGINE-V2.md` (980 байт) и
  `foundation` (avg 581 байт, 20 файлов). Порог гейта и целевые темы зададим позже при
  переходе к гейту (D1 = только отчёт). Скрипт генерации: `scripts/knowledge-depth-metrics.js`.
- [x] **D2** — сценарные тесты для `examples/` (crud, authentication): добавлен executable scenario слой с CRUD-01/02 и AUTH-01/02/03; сценарии покрывают пользовательский
  поток, mutation boundary, query invalidation, auth session, single-flight refresh и `401 ≠ 403`; во время сценария выявлено и исправлено фактическое расхождение
  CRUD-примера: схема требовала `authorId`, а форма не рендерила поле автора. Документация сценариев: `examples/scenarios/README.md`.

## Архитектурный аудит

- [x] **Architecture & Runtime Audit v3** — выполнен диагностический аудит ядра,
  runtime, advisory/research слоя, coverage, examples и complexity. Отчёт:
  [ARCHITECTURE-AUDIT-V3.md](ARCHITECTURE-AUDIT-V3.md). Вывод: массовый рефакторинг
  не нужен; следующий приоритет — executable examples, benchmark baseline vs FAIF
  и отделение research/evaluation plane от минимального runtime path. Отдельно
  зафиксирован documentation drift по Node: `package.json` требует `>=22.13.0`,
  часть старого контекста всё ещё описывает Node 18.

## Порядок исполнения

A1 → A2 → A3 → B2 → B1 → C2 → **C1** → D1 → D2 → P1 benchmark

## Фаза P1 — измеримость runtime

- [x] **P1.1** — benchmark harness: добавлены `scripts/benchmark.js`, `benchmarks/tasks.json` и `docs/BENCHMARKING.md`. Harness изолирует baseline/FAIF runs, сохраняет
  raw report и измеряет verification, self-review, attempts, changed files, risk/impact, context metrics и runtime duration.
- [ ] **P1.2** — выполнить реальные baseline-vs-FAIF прогоны через подключённые coding-agent commands. До предоставления/подключения этих команд benchmark намеренно не
  делает никаких заявлений о превосходстве FAIF.

#

## P0 — runtime hardening

- [x] **P0 failure-injection matrix** — runtime failure injection now covers `routing`, `context`, `implementation`, `impact-risk`, `verification`, `verifying`, and
  `reworking`; each checkpoint persists deterministic failure evidence and releases the runtime lock. Added a full matrix regression plus a rework-path fixture.

## P1.2 — benchmark execution readiness

- [x] **P1.2a** — added `scripts/benchmark-matrix.js` and
  `benchmarks/agents.example.json` for repeated, isolated baseline-vs-FAIF
  runs. The matrix preserves raw outputs and reports independent metrics
  (verification pass rate, attempts, changed files, context tokens) without
  converting them into a subjective quality score.
- [ ] **P1.2b** — execute the matrix with real coding-agent commands and retain
  the resulting raw evidence. The matrix runner now copies each benchmark project
  into isolated run directories, reads the configured runtime state path, and has a
  preflight gate for real agent command configuration. This step requires an externally available
  coding-agent command; the framework intentionally does not fabricate agent
  executions.
