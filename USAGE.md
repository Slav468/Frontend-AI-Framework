# Frontend AI Framework — инструкция по использованию

*Язык: Русский*

> Версия фреймворка: **v1.8.0**. Этот документ — единая точка входа: он объясняет
> проект и человеку, и ИИ-агенту. Краткий обзор и «что нового» — в
> [README.md](README.md); история изменений — в [CHANGELOG.md](CHANGELOG.md).
> English version: [USAGE.en.md](USAGE.en.md).

## Содержание

- [Frontend AI Framework — инструкция по использованию](#frontend-ai-framework--инструкция-по-использованию)
  - [Содержание](#содержание)
  - [Что это такое](#что-это-такое)
  - [Требования](#требования)
  - [Быстрый старт](#быстрый-старт)
  - [Установка в ИИ-агента](#установка-в-ии-агента)
    - [Поддерживаемые агенты](#поддерживаемые-агенты)
    - [Режимы: per-project и global](#режимы-per-project-и-global)
    - [Экспорт скиллов в UI Cline](#экспорт-скиллов-в-ui-cline)
    - [Что именно копируется](#что-именно-копируется)
    - [Обновление и проверка](#обновление-и-проверка)
  - [Как работает во время задачи](#как-работает-во-время-задачи)
  - [Слои фреймворка](#слои-фреймворка)
  - [Триггеры: маршрутизация задачи](#триггеры-маршрутизация-задачи)
  - [Команды](#команды)
  - [Контекст проекта](#контекст-проекта)
    - [Версии технологий](#версии-технологий)
    - [Разрешение версий](#разрешение-версий)
  - [Скиллы, стандарты, workflows, playbooks](#скиллы-стандарты-workflows-playbooks)
  - [Поведение агента](#поведение-агента)
    - [Выбор модели по типу задачи](#выбор-модели-по-типу-задачи)
  - [Справочник npm-скриптов](#справочник-npm-скриптов)
  - [Валидаторы и гарантии качества](#валидаторы-и-гарантии-качества)
  - [Programmatic API](#programmatic-api)
  - [Добавление контента](#добавление-контента)
  - [Устранение неполадок](#устранение-неполадок)
  - [Статус real-agent проверки](#статус-real-agent-проверки)
  - [Платформы](#платформы)
  - [Переменные окружения](#переменные-окружения)
  - [Краткий контракт для ИИ-агента](#краткий-контракт-для-ии-агента)
  - [Куда смотреть дальше](#куда-смотреть-дальше)
  - [FAIF v2 routing and project intelligence](#faif-v2-routing-and-project-intelligence)
  - [FAIF v2.1 routing improvements](#faif-v21-routing-improvements)
  - [Verification Engine v2](#verification-engine-v2)
  - [v2.5 agent runtime bootstrap](#v25-agent-runtime-bootstrap)
  - [v2.6 agent execution contract](#v26-agent-execution-contract)
  - [v2.7 impact and risk engine](#v27-impact-and-risk-engine)
  - [v2.8 Convention and dependency intelligence](#v28-convention-and-dependency-intelligence)
  - [v2.9 constraints and self-review](#v29-constraints-and-self-review)
  - [v2.10 decision and regression learning](#v210-decision-and-regression-learning)
  - [v2.11 regression registry and decision reconciliation](#v211-regression-registry-and-decision-reconciliation)
  - [v2.12 adaptive validation and evidence quality](#v212-adaptive-validation-and-evidence-quality)
    - [v2.13 Validation Policy Learning](#v213-validation-policy-learning)
  - [v2.14 Regression Dispatcher and validation outcome attribution](#v214-regression-dispatcher-and-validation-outcome-attribution)
  - [v2.15 causal evidence graph and validation portfolio](#v215-causal-evidence-graph-and-validation-portfolio)
  - [v2.17 experiment design and provenance reconciliation](#v217-experiment-design-and-provenance-reconciliation)
  - [v2.18 experiment execution evidence and statistical outcomes](#v218-experiment-execution-evidence-and-statistical-outcomes)
  - [v2.19 experiment reproducibility and evidence quality gates](#v219-experiment-reproducibility-and-evidence-quality-gates)
  - [v2.20 replication scheduling and evidence lifecycle](#v220-replication-scheduling-and-evidence-lifecycle)
  - [v2.21 replication queue and evidence retention](#v221-replication-queue-and-evidence-retention)
  - [v2.22 replication worker contract and evidence archive index](#v222-replication-worker-contract-and-evidence-archive-index)
  - [v2.23 — Worker Result Reconciliation + Archive Integrity](#v223--worker-result-reconciliation--archive-integrity)

## Что это такое

**Frontend AI Framework** — это не код-библиотека и не приложение. Это
агент-агностичная база знаний для ИИ-агентов, пишущих фронтенд: правила,
стандарты, скиллы, workflow'ы, плейбуки, шаблоны и сниппеты, которые агент
подгружает «ломтиками» (по теме задачи), а не целиком.

Фреймворк подключается к Cline, Claude Code, Cursor, Codex CLI и Gemini CLI
через адаптеры (`adapters/*/README.md`). Ключевая идея: **агент грузит только
релевантный срез**, ограниченный токен-бюджетом (по умолчанию ≤ 35k токенов),
а не всю библиотеку.

Что это **не**:

- не runtime-зависимость вашего приложения — ничего не попадает в `node_modules`;
- не генератор кода — это правила и процессы, по которым агент пишет код;
- не замена lint/CI — напротив, фреймворк **требует** от агента запускать
  проверки проекта (build/lint/typecheck/test) и отчитываться по фактам.

## Требования

- Node.js **≥ 22.13** (поле `engines` в `package.json`; нижняя граница задана
  тулчейном примеров — vitest 4 / jsdom 30);
- npm — все операции идут через `npm run ...`;
- один из поддерживаемых агентов: Cline, Claude Code, Cursor, Codex CLI,
  Gemini CLI.

## Быстрый старт

```bash
# 1. получить репозиторий (клонировать можно куда угодно — это «дистрибутив»)
git clone https://github.com/Slav468/Frontend-AI-Framework.git
cd Frontend-AI-Framework

# 2. убедиться, что репозиторий цел (все валидаторы зелёные)
npm run validate

# 3. установить в свой проект под нужного агента
npm run install:agent -- cline /путь/к/вашему/проекту

# 4. проверить установку
npm run doctor /путь/к/вашему/проекту/.cline
```

Дальше откройте свой проект в агенте и работайте как обычно: политики и правила
подхватятся автоматически, файлы из `commands/` станут слэш-командами
(например `/create-component`, `/review-code`, `/debug`).

## Установка в ИИ-агента

Установщик: `node scripts/install-agent.js <adapter> [targetDir]`
(обёртка — `npm run install:agent -- <adapter> [targetDir]`); `targetDir`
по умолчанию — текущая директория.

### Поддерживаемые агенты

| Адаптер   | Куда ставится                       | Особенности раскладки                                                                                                                                                        |
| --------- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cline`   | `<проект>/.cline/`                  | `policies` → `rules/policies`, `commands` → `commands`; скиллы только глобально                                                                                              |
| `claude`  | `<проект>/.claude/`                 | `policies` → `rules/policies`                                                                                                                                                |
| `cursor`  | `<проект>/.cursor/`                 | `policies` → `rules/policies`                                                                                                                                                |
| `codex`   | `<проект>/.agents/framework/`       | `policies` → `rules/policies`                                                                                                                                                |
| `gemini`  | `<проект>/.gemini/framework/`       | `policies` → `rules/policies`                                                                                                                                                |
| `copilot` | `<проект>/.github/` + `~/.copilot/` | **native-config-only**: слои `policies/rules/skills/…` не копируются; ставятся только инструкции и агент, которые Copilot загружает сам (см. `docs/COPILOT-INSTALLATION.md`) |

> Адаптер — это идентификатор в FAIF (`cline`, `copilot`, …), а не имя
> исполняемого файла. Например, для Cursor адаптер — `cursor`, а CLI — `cursor-agent`
> (см. §Переменные окружения и `docs/AGENT-DETECTION-READINESS.md`). Установленный
> CLI у вас может отсутствовать: FAIF настраивает агента, но не устанавливает его.

### Режимы: per-project и global

```bash
npm run install:cline                  # слои → <проект>/.cline/ (изолированно)
npm run install:cline -- --global      # слои → ~/.cline/ (одна копия на все проекты)
npm run install:cursor                 # слои → <проект>/.cursor/ + скиллы → <проект>/.cursor/skills/
npm run install:cursor -- --global     # слои → $CURSOR_HOME, скиллы → ~/.cursor/skills/ (core)
```

- **per-project** — правила и workflows изолированы в проекте; подходит, когда
  разные проекты требуют разных правил.
- **global** — одна копия для всех проектов; проще поддерживать. Для Cline
  глобально ставятся только слои, которые он потребляет нативно:
  `rules/` (вместе с `policies` → `rules/policies`), `workflows/` и скиллы
  в UI-формате. Остальные слои (`context`, `personas`, `standards` и т.д.)
  ставятся per-project или берутся из репозитория.
- **Cursor** — per-project установка дополнительно экспортирует все скиллы в
  нативный формат Agent Skills в `<проект>/.cursor/skills/`; глобальная —
  core-тир в `~/.cursor/skills/` (каталог, который Cursor сканирует на всех
  платформах; `CURSOR_HOME` для скиллов не используется — это каталог
  user-data, на Windows по умолчанию `%APPDATA%/Cursor`).

Путь установки резолвится по приоритету: CLI-флаг → ENV-переменная →
платформенный default. ENV-переменные: `CLINE_HOME`, `CLAUDE_HOME`,
`CURSOR_HOME`, `CODEX_HOME`, `GEMINI_HOME`.

### Экспорт скиллов в UI Cline

Интерфейс Cline читает скиллы только из `~/.cline/skills/<имя>/SKILL.md`,
поэтому `install:cline` после копирования слоёв автоматически запускает
`export-to-cline.js --global --prune` (всегда в глобальный home — и при
`--global`, и при per-project установке; устаревшие каталоги скиллов
вычищаются). 161 скилл фреймворка конвертируется в формат Cline UI.
Ручной запуск и опции:

```bash
npm run export:cline-skills              # экспорт в глобальный home Cline
npm run export:cline-skills -- --dry-run # предпросмотр без записи
npm run export:cline-skills -- --stats   # разбивка по категориям и тирам
```

**Тиры (tier).** У скилла есть необязательное поле frontmatter `tier:`
(`core` | `extended`, по умолчанию `extended`). Экспорт в глобальный home по
умолчанию берёт только core-тир, чтобы UI оставался обозримым; полный набор —
флагом `--tier all` (или `FAIF_EXPORT_TIER=all` при установке). Актуальное
число core/extended — через `--stats`, а не из этого текста:

```bash
npm run export:cline-skills -- --stats            # разбивка по категориям и тирам
npm run export:cline-skills -- --global           # только core
npm run export:cline-skills -- --global --tier all  # все
npm run export:cline-skills -- --tier extended    # только extended
```

### Экспорт скиллов в Cursor

Cursor читает скиллы в открытом формате Agent Skills (`agentskills.io`) из
`<проект>/.cursor/skills/<категория>/<имя>/SKILL.md` и `~/.cursor/skills/`,
проходя каталог рекурсивно — категории-папки поддержаны. `install:cursor`
запускает конвертацию автоматически: per-project — все тиры в
`<проект>/.cursor/skills/`, global — core-тир в `~/.cursor/skills/`.
Ручной запуск и опции:

```bash
npm run export:cursor-skills               # все скиллы → ~/.cursor/skills/
npm run export:cursor-skills -- --dry-run  # предпросмотр без записи
npm run export:cursor-skills -- --global   # только core
npm run export:cursor-skills -- --prune    # убрать устаревшие экспорты FAIF
```

`--prune` удаляет только каталоги с FAIF-маркером экспорта — собственные
скиллы пользователя в этом же каталоге не затрагиваются.

### Что именно копируется

В адаптер копируются только слои, которые потребляет агент: `policies`,
`rules`, `skills`, `standards`, `personas`, `workflows`, `playbooks`,
`checklists`, `commands`, `triggers`, `context`. **Не** копируются: `docs/`,
`templates/`, `examples/`, `scripts/` — это содержимое репозитория-дистрибутива,
а не рабочие файлы агента.

Свойства установки:

- перезаписываются только фреймворк-владельческие пути — ваши собственные
  правила в проекте при обновлении не удаляются;
- пишется штамп `<adapter-root>/agent-version.json` (версия фреймворка,
  git SHA, число файлов по слоям) — по нему работает `doctor`.

### Обновление и проверка

```bash
npm run install:agent -- cline   # переустановить поверх (это же — обновление)
npm run doctor                   # авто-детект .cline/.claude/.cursor/.gemini/.agents
```

`doctor` сравнивает число файлов на диске со штампом и, для раскладки Cline,
проверяет, что все include-ссылки триггеров резолвятся. Код выхода 1 = установка
устарела или сломана → переустановите той же командой `install:agent`.

## Как работает во время задачи

```txt
Задача
→ Понять / уточнить   (/clarify-task: цель, объём, критерии приёмки — спросить, если неясно)
→ Триггер             (triggers/*.yaml: тема задачи → срез файлов)
→ Контекст            (context/*.md: факты проекта)
→ Персона             (personas/*.md: «линза» + свой набор skills/rules/adjacent в frontmatter)
→ Правила             (rules/*.md: актуальный бар качества)
→ Скилл               (skills/*.md: дельта над skills/CONTRACT.md)
→ Workflow            (workflows/*.md: 7-шаговый контракт)
→ Валидация           (checklists/ + standards/)
```

Триггер резолвит **токен-бюджетированный набор include-файлов** (правила + скиллы

- стандарты + персоны, ≤ 35k по умолчанию) — агент загружает релевантный срез,
  а не всю библиотеку. Достижимость (каждый скилл доступен хотя бы одному
  триггеру) и бюджет механически проверяет `npm run validate`.

```mermaid
flowchart LR
    T[Task] --> U["Understand / Clarify<br>/clarify-task"]
    U --> TR{Trigger<br>triggers/*.yaml}
    TR --> C[Context<br>project facts]
    TR --> P[Persona<br>review lens]
    TR --> R[Rules<br>version-aware]
    TR --> S[Skill<br>delta over CONTRACT]
    S --> W[Workflow<br>7-step CONTRACT]
    P --> V[Validation<br>checklists + standards]
    R --> V
    W --> V
    V --> D[Done]
```

## Слои фреймворка

| Слой          | Назначение                                                  | Файлов |
| ------------- | ----------------------------------------------------------- | ------ |
| `policies/`   | всегда-включённые, ненарушаемые ограничения                 | 27     |
| `triggers/`   | маршрутизация по путям/ключевым словам + INDEX              | 25     |
| `context/`    | факты проекта (шаблоны для заполнения + маркеры источников) | 13     |
| `commands/`   | слэш-команды — точки входа в задачи                         | 23     |
| `rules/`      | правила кодинга и процессов (обогащённая библиотека)        | 56     |
| `standards/`  | проверяемые стандарты качества                              | 14     |
| `personas/`   | перспективы «эксперта-ревьюера»                             | 20     |
| `skills/`     | сфокусированные гиды-навыки (дельта над CONTRACT)           | 274    |
| `workflows/`  | повторяемые процессы                                        | 51     |
| `playbooks/`  | сквозные сценарные плейбуки                                 | 31     |
| `templates/`  | шаблоны для скаффолдинга нового контента                    | 43     |
| `snippets/`   | готовые фрагменты кода                                      | 54     |
| `checklists/` | гейты проверки (кодинг / коммит / PR / релиз)               | 11     |
| `examples/`   | примеры-темы (`crud` закодирован полностью)                 | 46     |
| `prompts/`    | утилитарные промпты                                         | 9      |
| `docs/`       | гиды по написанию + фундаментальные документы               | 210    |
| `adapters/`   | мосты к платформам (cline, cursor, codex, claude, gemini)   | 5      |

Числа генерирует `npm run manifest` (`scripts/count.js`) — расхождение с
`MANIFEST.json` означает, что репозиторий рассинхронизирован.

## Триггеры: маршрутизация задачи

`triggers/*.yaml` сопоставляет тему задачи (пути + ключевые слова) набору
файлов для загрузки. Полный указатель тем — [triggers/INDEX.md](triggers/INDEX.md).

Правила маршрутизации для агента:

1. Сопоставьте задачу **одному-двум** триггерам: сначала по путям файлов,
   затем по ключевым словам.
2. Прочитайте `include`-набор триггера и загрузите эти файлы.
3. Задача на несколько тем (например форма + a11y + React) — объедините
   include-наборы и дедуплицируйте.
4. Больше ~3 триггеров на задачу не грузить; если ничего не подошло — общие
   правила + `personas/senior-frontend-engineer.md`.

## Команды

`commands/*.md` — точки входа в задачи. У каждой команды есть `## Behavior`
(шаги + какие слои грузить) и `## Done-when` (проверяемое условие завершения).
Поддерживаемый агент видит их как слэш-команды.

| Команда              | Что делает                                                                    |
| -------------------- | ----------------------------------------------------------------------------- |
| `/analyze-project`   | анализ структуры и конвенций проекта                                          |
| `/clarify-task`      | уточнить цель/объём/критерии приёмки до начала работы                         |
| `/init-context`      | инициализировать `context/` для нового (greenfield) проекта                   |
| `/sync-context`      | извлечь факты из существующего репозитория в `context/`                       |
| `/create-component`  | создать компонент по конвенциям проекта                                       |
| `/create-feature`    | спланировать и создать фичу                                                   |
| `/create-form`       | создать форму (валидация, состояния, a11y)                                    |
| `/create-page`       | создать страницу (layout, SEO, состояния)                                     |
| `/implement-figma`   | вёрстка по макету Figma                                                       |
| `/refactor`          | рефакторинг без изменения поведения                                           |
| `/debug`             | систематический дебаг: воспроизвести → изолировать → исправить                |
| `/review-code`       | ревью кода                                                                    |
| `/a11y-audit`        | аудит доступности                                                             |
| `/performance-audit` | аудит производительности                                                      |
| `/security-audit`    | аудит безопасности                                                            |
| `/doctor`            | проверить установленную копию фреймворка                                      |
| `/prepare-release`   | подготовить релиз                                                             |
| `/write-docs`        | документация из подтверждённого контекста, не из догадок                      |
| `/write-markdown`    | markdown по конвенциям проекта (с обязательной валидацией)                    |
| `/onboard`           | интервью по стеку: заполнить `context/stack.md` тегами `confirmed from: user` |
| `/report-gap`        | зафиксировать пробел скилла/правила в `docs/gaps.md`                          |

## Контекст проекта

`context/` — проверяемые факты проекта, а не место для догадок. Два маркера
достоверности: `confirmed from:` (подтверждено источником) и `needs human`
(нужно уточнить у человека).

- **Новый проект** — `/init-context`: агент задаёт короткий набор вопросов
  высокой важности и записывает ответы; что не сказано — остаётся `needs human`.
- **Существующий репозиторий** — `/sync-context`: агент извлекает факты из кода
  и конфигов (`package.json`, конфиги, структура, сервисы), каждый — с пометкой
  `confirmed from:`.
- **Перед задачей** — `/clarify-task`: только неясные вопросы высокой важности
  (≤ 5, одним батчем, не допрос) — цель / объём / критерии приёмки; ответы
  могут обновлять `context/`.

Честность контекста держат две политики: `policies/context/context-truthfulness.md`
(никогда не выдумывать факты) и `policies/context/clarify-policy.md`
(спрашивать только важное).

### Версии технологий

Обязательная и всегда загружаемая политика — `policies/dependencies/version-policy.md`
(подключена через `alwaysOn` в `config/routing-v2.json`, поэтому действует в каждом
task-контексте). Правило: **существующие версии зависимостей сохраняются**, агент
сам не повышает и не понижает React/Next.js/TypeScript/Vitest/ESLint/Sass, не меняет
мажор «ради современности» и не подменяет пакет альтернативным без требования задачи.
Изменение версии допустимо только когда его требует задача, пользователь явно
одобрил апгрейд, либо оно нужно для конкретной ошибки совместимости/сборки, и это
зафиксировано. Для нового проекта версии не выбираются в голове: официальный
скаффолд/пакетный менеджер → совместимый набор → повторное чтение фактически
установленных версий.

Детализация (иерархия источников версий) — `rules/general/tech-versions.md`:
(1) явное указание пользователя → (2) установленные версии из `package.json` и
lockfile → (3) зафиксированные решения в `context/stack.md` → (4) последняя
стабильная — только для зелёного поля. Агент обязан проверить установленную версию
перед использованием API этой версии и не смешивать мажоры (для дельт React 18/19
есть отдельные rule-файлы). Политика фиксируется строкой `Versions policy` в
`context/stack.md` — вопрос №7 в `/onboard`.

Переменные SCSS разведены однозначно в `rules/styling/scss.md`: runtime/design-токены
— CSS custom properties (`var(--color-primary)`), Sass-переменные — только
compile-time (медиа-запросы, грид-математика, аргументы миксинов), breakpoints —
Sass-переменные (в media query нельзя использовать custom properties), а локальные
компонентные константы допустимы. Дублировать значения существующих токенов в
компоненте запрещено.

### Разрешение версий

Канонический реестр поддерживаемых технологий — `config/technology-baseline.json`
(мажоры, способ детекции, rule-семейства, группы совместимости, известные конфликты).
Версии в нём **не запинены**: проект диктует свои.

```bash
npm run resolve:versions      # declared/resolved/major/source + выбранное rule-семейство
faif versions --json          # то же через CLI
npm run verify:dependencies   # гейт: менялись ли зависимости и было ли это разрешено
```

Приоритет: **resolved** (lockfile) → **declared** (манифест) → **unknown**.
Неизвестная версия остаётся неизвестной и получает generic-правила — мажор не
угадывается. Версионные rule-семейства выбираются по resolved-мажору, а не по
тому, что новее существует. Гейт зависимостей сравнивает манифест с
`.faif/dependency-baseline.json` (или с закоммиченным манифестом) и падает при
несанкционированном изменении; разрешение — `--allow` или
`FAIF_ALLOW_DEPENDENCY_CHANGE=1`. Никто ничего не устанавливает и не повышает:
резолвер только наблюдает и классифицирует.

## Скиллы, стандарты, workflows, playbooks

Всё это — **дельты** над контрактами, а не самодостаточные туториалы:

- `skills/CONTRACT.md` — канонический 8-шаговый процесс: Inspect → Conventions →
  Reuse → Define → Implement → Validate → Review → Report. Скилл добавляет
  только «когда применять / чекпоинты категории / done-when».
- `workflows/CONTRACT.md` — канонические 7 шагов: Understand → Inspect → Plan →
  Execute → Validate → Review → Report.
- `standards/` — проверяемые стандарты качества; `playbooks/` — сквозные
  сценарии (тела регенерируются `npm run scenarioify` из типизированных данных).

## Поведение агента

`policies/behavior/*` задают общий стиль поведения агента (активируются через
`triggers/behavior.yaml`):

- **anti-sycophancy** — не соглашаться «на автопилоте»; проверять и возражать
  с доказательствами;
- **complexity-minimalism** — минимальное поддерживаемое решение; без
  over-engineering;
- **verification-before-completion** — не заявлять «готово» без показанной
  проверки;
- **test-driven** — тесты раньше кода там, где тестовый сетап проекта это
  позволяет.

Отдельно: `/debug` идёт по циклу «воспроизвести → изолировать → исправить →
проверить», а отчёт обязан учить — root cause с доказательствами, почему фикс
работает, и защита от повтора.

### Выбор модели по типу задачи

Фреймворк агент-агностичен (адаптеры для Cline/Codex/Claude/Cursor/Gemini), но
не все задачи стоят одной и той же модели:

- **Сильная модель** — архитектура и крупный рефакторинг, безопасность и
  аудит доступности, сложный отлад на незнакомом коде. Здесь цена ошибки
  высока, а неверный ход дороже переплаты за токены.
- **Дешёвая/быстрая модель** — рутина с детерминированным контрактом: формат,
  перевод строк, простое CRUD по существующим паттернам, поиск по коду.
  Скиллы/триггеры работают одинаково; делегируйте им, что не требует
  рассуждений.
- **Не смешивайте в одной задаче**: резкое переключение модели посреди
  задачи (написал сильной, добил дешёвой) ломает консистентность правок —
  держите одну модель на задачу.
- Помните: **quality-гейты фреймворка** (`/review`, evals, `ai-verification`)
  дёшево ловят ошибки даже на дешёвой модели — они дешевле, чем большая
  модель на каждой задаче.

## Справочник npm-скриптов

| Скрипт                                     | Назначение                                                                                   |
| ------------------------------------------ | -------------------------------------------------------------------------------------------- |
| `npm run validate`                         | контент, формат и консистентность: markdownlint, fmcheck, refscheck, yamlcheck, simcheck, consistency, ESLint, Stylelint, Prettier |
| `npm run validate:fast`                    | релизный гейт: 16 валидаторов, включая linkcheck, stylecheck, coverage, evals, count (`scripts/validate-parallel.js`) |
| `npm run validate:cline`                   | refscheck для cline-раскладки                                                                |
| `npm run validate:cursor`                  | refscheck для cursor-раскладки                                                               |
| `npm run install:agent -- <adapter> [dir]` | установить фреймворк в проект агента                                                         |
| `npm run install:cline [-- --global]`      | установка для Cline (+ автоэкспорт core в глобальный home; `--global` — плюс слои в home)    |
| `npm run install:cursor [-- --global]`     | установка для Cursor (+ автоэкспорт скиллов в формате Agent Skills; global — core-тир)       |
| `npm run export:cline-skills`              | конвертация скиллов в формат Cline UI (`--dry-run`, `--stats`, `--tier core\|extended\|all`) |
| `npm run export:cursor-skills`             | конвертация скиллов в формат Agent Skills (`--dry-run`, `--stats`, `--tier`, `--prune`)      |
| `npm run context:detect`                   | авто-заполнение `context/stack.md` из `package.json` проекта                                 |
| `npm run context:engine -- "<task>"`       | минимальный срез контекста под задачу (`--path <file>`, `--json`)                            |
| `npm run report-gap`                       | интерактивно зафиксировать пробел скилла/правила в `docs/gaps.md`                            |
| `npm run onboard`                          | интервью по стеку нового проекта → `context/stack.md` (`detect-context --deep` после)        |
| `npm run health`                           | агрегированная проверка репо: скрипты, version/release drift, sync MANIFEST, артефакты       |
| `npm run evals:check`                      | валидация каталога эталонных задач `docs/evals/` (секции + ссылки на скиллы)                 |
| `npm run evals:run`                        | харнесс прогона evals: список, генерация файла результата, `--score` тренд                   |
| `npm run coverage`                         | отчёт о достижимости скиллов и токен-бюджетах триггеров                                      |
| `npm run coverage:check`                   | то же в режиме проверки (exit 1 при нарушениях)                                              |
| `npm run coverage:html`                    | HTML-дашборд покрытия → `docs/coverage-report.html` (`--open`, `--out`)                      |
| `npm run coverage:dev`                     | локальный сервер для просмотра дашборда (`localhost:3000`)                                   |
| `npm run adr "<Title>"`                    | создать новый ADR в `docs/adr/` с автонумерацией                                             |
| `npm run doctor [dir]`                     | проверить установленную копию по штампу `agent-version.json`                                 |
| `npm run runtime -- --project=<dir> --task="..."` | один прогон жизненного цикла: route → context → implement → verify → rework (`--implement-command`, `--rework-command`, `--rework-mode`, `--max-attempts`) |
| `npm run runtime:json`                     | тот же прогон с JSON-результатом                                                             |
| `npm run runtime:integrity -- --project=<dir> --check` | целостность артефактов прогона (события, хеши, финальное состояние)              |
| `npm run runtime:long-run -- --duration-ms=10000 --stale-ms=500` | харнесс долгого прогона: владение локом, конкурент получает `RUNTIME_BUSY` |
| `npm run agent:run`                        | прогон через `agent-executor.js --input=task.json` (шаги `prepare`/`verify`/`judge`/`rework` задаются в самом `task.json`) |
| `npm run agent:health`                     | здоровье записей реестра агентов (`agent-registry.js --health`)                              |
| `npm run risk:json`                        | риск-профиль задачи в JSON (текстовый вид — `npm run risk`)                                  |
| `npm run constraints -- --task="..."`      | движок ограничений проекта: risk/impact и нарушения (JSON-вид — `npm run constraints:json -- --task="..."`) |
| `npm run self-review`                      | самопроверка результата по ограничениям (JSON-вид — `npm run self-review:json`)              |
| `npm run release`                          | релиз: штампует `(unreleased)` секции, бампит версию, коммит и тег (`--dry-run` доступен)    |
| `npm run release -- --changelog <section>` | перенести conventional-коммиты в секцию CHANGELOG (`Added`/`Fixed`/`Breaking`)               |
| `npm run manifest`                         | пересобрать `MANIFEST.json` и счётчики в README                                              |
| `npm test`                                 | тесты валидаторов (`scripts/test/run-tests.js`)                                              |
| `npm run test:examples`                    | CI примеров (`examples/run-ci.js`)                                                           |
| `npm run type-check:examples`              | `tsc --noEmit` по примерам                                                                   |
| `npm run skillify`                         | свернуть скилл-копию generic workflow в дельту над CONTRACT (`--dry-run`)                    |
| `npm run scenarioify`                      | регенерация тел плейбуков из типизированных данных                                           |

## Валидаторы и гарантии качества

| Гейт            | Что проверяет                                                                                                         |
| --------------- | --------------------------------------------------------------------------------------------------------------------- |
| `fmcheck`       | обязательный frontmatter (`name:`, `description:`) там, где он требуется                                              |
| `refscheck`     | все include-ссылки триггеров резолвятся буквально по слоям                                                            |
| `yamlcheck`     | форма trigger-YAML                                                                                                    |
| `simcheck`      | честность контента: стабы, «ленивый» frontmatter, redistributed boilerplate, почти-дубликаты                          |
| `scan-contract` | CONTRACT-секции каждого скилла: When To Use, Checkpoints, Done-when                                                   |
| `linkcheck`     | внутренние ссылки и inline-ссылки на `.md` файлы резолвятся                                                           |
| `coverage`      | достижимость (каждый скилл доступен хотя бы одному триггеру) + токен-бюджет (35k)                                     |
| `count`         | `MANIFEST.json` совпадает с реальным числом файлов                                                                    |

Ворота: pre-commit (`.githooks/pre-commit` → `npm run validate:fast`) и CI
(`.github/workflows/validate.yml`: `npm run validate`, `npm run markdown`,
`npm test`, `npm run health`, аудиты безопасности и архитектуры, `evals:ci`,
гейт `examples/` и проверка свежести `MANIFEST.json`).
Стаб или дубль, попавший в `skills/`, `standards/` или `playbooks/`, валит
`npm run validate` — «fail fast».

## Programmatic API

Валидаторы и каталог доступны не только через CLI — как функции из
`scripts/lib.js` (для CI-джоб, редакторов и дашбордов):

```js
const lib = require('./scripts/lib.js');

// валидаторы → { ok, code, stdout, stderr }
lib.validate.markdownlint(); // markdownlint
lib.validate.count(); // сверка MANIFEST.json
lib.validate.staleness({ strict: true, maxAgeDays: 30 });
lib.validate.all(); // весь гейт, как npm run validate

// каталог (только чтение)
lib.catalog.summary(); // { name, version, counts }
lib.catalog.evals(); // { releaseDate, rows } — свежесть eval
lib.catalog.trendMarkdown(); // markdown-таблица тренда

// установка
lib.install.agents(); // ["cline", "claude", "cursor", ...]
lib.install.installAgent('cline'); // запись в целевой каталог!
```

CLI-поведение скриптов не меняется — `lib` запускает их же и возвращает
код выхода и вывод; единственный источник истины остаётся прежним.

## Добавление контента

Полное руководство — [docs/AUTHORING.md](docs/AUTHORING.md). Коротко:

1. **Скилл** (`skills/<domain>/<name>.md`) — начать с `templates/skill.md`,
   прочитать `skills/CONTRACT.md`, написать только дельту, обязательно
   подключить в триггер (иначе валидатор выдаст ORPHAN), не пробить бюджет.
2. **Правило** (`rules/**.md`) — с `templates/rule.md`; version-conditioned
   гайд, если тема зависит от версий стека (см. `rules/frontend/react.md`).
3. **Workflow** (`workflows/**.md`) — дельта над `workflows/CONTRACT.md`,
   без повторения общих шагов.
4. **Команда** (`commands/*.md`) — структура: `# /name`, `## Behavior`,
   `## Done-when`; ссылаться на слои по путям, не инлайнить их.

Финальные шаги (все типы контента):

```bash
npm run manifest
npm run validate
npm test
```

## Устранение неполадок

| Симптом                                   | Причина                                            | Что делать                                         |
| ----------------------------------------- | -------------------------------------------------- | -------------------------------------------------- |
| `doctor`: DRIFT DETECTED                  | файлы добавлены/удалены после установки            | `npm run install:agent -- <adapter>`               |
| валидатор: ORPHAN                         | скилл/стандарт не подключён ни к одному триггеру   | добавить include в подходящий `triggers/*.yaml`    |
| валидатор: budget exceeded                | include-набор триггера превысил токен-бюджет (35k) | сузить скилл или разбить домен                     |
| валидатор: stub / duplicate / boilerplate | тонкий файл или копия чужого текста                | написать реальную дельту; общий текст — в CONTRACT |
| валидатор: missing inline ref             | битая inline-ссылка на `.md`                       | исправить путь                                     |
| `count.js`: drift                         | файлы добавлены/удалены без обновления манифеста   | `npm run manifest`                                 |
| коммит отклонён pre-commit                | хотя бы один из гейтов не прошёл                   | исправить по выводу, повторить коммит              |

## Статус real-agent проверки

FAIF не заявляет, что полный жизненный цикл с настоящим внешним агентом
пройден. Фактическое состояние:

| Что                                                                  | Статус                                                                       |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Внутренний E2E (`npm test`, `scripts/test/e2e-runtime-flow.test.js`) | покрыт, зелёный                                                              |
| Симуляция агента в полном цикле (`npm test`, ERA 9/10)               | зелёная; `foreignModules = 0`                                                |
| E2E-обвязка реального агента (`npm run test:e2e:real-agent`)         | требует `FAIF_HOST_AGENT_COMMAND`; без него — `REAL_AGENT_UNAVAILABLE`        |
| Реальный процесс Copilot                                             | **достигнут**, но остановлен провайдером: `HTTP 402`, `code: quota_exceeded` |
| Полный проход `Task → … → PASS` с реальным агентом                   | **не доказан**                                                               |
| Cursor (`cursor-agent`)                                              | CLI не установлен, проверка недоступна                                       |

То есть: инфраструктура реального запуска существует и покрыта тестами на
симуляторе, но успешного завершения цикла с настоящим внешним агентом пока нет.
Блокер внешний (квота провайдера), а не дефект FAIF. См.
`docs/REAL-AGENT-READINESS.md`.

## Платформы

FAIF работает на Windows, macOS и Linux и имеет явную Windows-поддержку:
разрешение `.cmd`/`ComSpec`, запуск npm через `node <npm-cli.js>`, обработка
`APPDATA`. Команды в этом документе — обычные `npm run …`; POSIX-only утилиты
(`grep`, `awk`, `sed`) во внутренних скриптах не используются.

## Переменные окружения

FAIF работает без переменных окружения. Ниже — только те, которые меняют
поведение, если их задать явно.

| Переменная                   | Назначение                                                                  | Значение по умолчанию             |
| ---------------------------- | --------------------------------------------------------------------------- | --------------------------------- |
| `FAIF_ROOT`                  | путь к checkout'у фреймворка, если проект лежит рядом и не найден иначе     | автоопределение                   |
| `FAIF_LAYER_ROOT`            | корень слоёв FAIF, если проект устанавливал их не в свой каталог            | каталог адаптера рядом с проектом |
| `FAIF_COPILOT_HOME`          | каталог конфигурации Copilot; нужно, чтобы не трогать реальный `~/.copilot` | `~/.copilot`                      |
| `FAIF_HOST_AGENT_COMMAND`    | команда запуска агента-исполнителя вместо текущего агента                   | не задана — установленный агент   |
| `FAIF_HOST_AGENT_TIMEOUT_MS` | таймаут запуска агента в миллисекундах                                      | `1800000` (30 минут)              |
| `FAIF_JUDGE_MODEL`           | модель для LLM-судьи проверки; без неё судья работает детерминированно      | детерминированный режим           |
| `FAIF_RUNTIME_FORCE`         | `1` — перезаписать уже установленный runtime-файл при установке             | файл не перезаписывается          |
| `FAIF_EXPORT_TIER`           | `all` при установке — экспортировать все скиллы глобально, а не core-набор  | `core`                            |
| `OPENAI_API_KEY`             | ключ для LLM-судьи; без него используется детерминированная проверка        | не задан                          |

Служебные переменные (`FAIF_INJECT_FAILURE`, `FAIF_FEEDBACK_DIR`,
`FAIF_GAPS_FILE`) существуют для внутренних сценариев и тестов и не являются
частью пользовательского контракта.

## Краткий контракт для ИИ-агента

Если ты ИИ-агент, работающий в проекте с этим фреймворком (или в самом
репозитории фреймворка), соблюдай:

- [ ] Определи тему задачи и выбери ≤ 2 триггеров из [triggers/INDEX.md](triggers/INDEX.md); загрузи их include-набор.
- [ ] Никогда не выдумывай факты проекта; бери из `context/` или подтверди пометкой `confirmed from:`; неясное — `needs human` или вопрос пользователю.
- [ ] Работай по `workflows/CONTRACT.md` (7 шагов) или `skills/CONTRACT.md` (8 шагов); скилл и workflow — это дельта, общие шаги не повторяй.
- [ ] Применяй политики `policies/behavior/*`: не соглашайся бездумно, минимальная сложность, верификация до слова «готово».
- [ ] Отчитывайся по выходному контракту: изменения · решения · файлы · выполненная проверка · оставшиеся риски.
- [ ] В этом репозитории перед завершением задачи: `npm run manifest`, затем `npm run validate`, затем `npm test` — все три должны пройти.
- [ ] Markdown в этом репо: ровно один H1, заголовки без пропуска уровней, согласованные колонки таблиц, никаких пустых ссылок и битых чекбоксов.
- [ ] После добавления/удаления файлов — обязательно `npm run manifest`.

## Куда смотреть дальше

- [README.md](README.md) — обзор, «что нового», инвентарь слоёв.
- [docs/AUTHORING.md](docs/AUTHORING.md) — как добавлять контент, чтобы гейты оставались зелёными.
- [triggers/INDEX.md](triggers/INDEX.md) — полный указатель триггеров.
- [CONTRIBUTING.md](CONTRIBUTING.md) — правила контрибуции.
- [CONTRIBUTING.md](CONTRIBUTING.md#versioning--releases) и [CHANGELOG.md](CHANGELOG.md) — версии и история.
- [docs/markdown-basics.md](docs/markdown-basics.md) и [docs/markdown-style.md](docs/markdown-style.md) — конвенции markdown.
- `adapters/<agent>/README.md` — раскладка для конкретного агента.

## FAIF v2 routing and project intelligence

For v2 execution, inspect the project first and then route the task:

```bash
npm run repo-intel -- /path/to/project --json
npm run context:engine -- "your task" --path src/example.tsx --json
npm run route-task -- "your task" --path src/example.tsx --json
```

Use `repository-intelligence.json` as verified project facts, `route-task` for FAIF knowledge selection, and `context-engine` for the minimal context slice.

## FAIF v2.1 routing improvements

v2.1 adds task-oriented skill groups for React/UI/SCSS, tier-aware skill
loading, budget warnings at 80%, cross-layer similarity auditing, and RU/EN
usage heading synchronization.

Useful diagnostics:

```bash
npm run layer:audit
npm run usage-sync-check
```

`core` skills are preferred for normal tasks; `extended` skills are loaded when
the task is sufficiently specific or complex. Skills without an explicit tier
remain backward-compatible as `extended`.

## Verification Engine v2

After an agent changes a real project, run the deterministic verification gate against that project:

```bash
node scripts/verification.js /path/to/project --task "Fix the login form"
node scripts/verification.js /path/to/project --json
```

The engine checks available typecheck/lint/test/build scripts, changed files and task/path evidence. `FAIL` means a deterministic quality gate failed; `WARN` means
evidence is incomplete; `PASS` means no hard failure was found. See `docs/VERIFICATION-ENGINE-V2.md`.

## v2.5 agent runtime bootstrap

Install FAIF into a supported host and create the compact native runtime bootstrap:

```bash
npm run install:agent -- cursor /path/to/project
npm run install:agent -- claude /path/to/project
npm run install:agent -- codex /path/to/project
npm run install:agent -- gemini /path/to/project
npm run install:agent -- cline /path/to/project
```

The bootstrap makes the FAIF lifecycle explicit to the host agent:

```text
Task → Route → Context → Implement → Verify → Judge/Rework → Memory
```

Existing host instruction files are not overwritten by default. Set
`FAIF_RUNTIME_FORCE=1` only when an explicit replacement is intended.

## v2.6 agent execution contract

For host-agent integrations, use the stable execution façade instead of coupling an adapter directly to individual FAIF scripts:

```bash
node scripts/agent-executor.js --input=task.json
```

The contract supports `prepare`, `verify`, `judge`, `rework`, and `run`. Execution evidence is persisted under `.faif/execution/`. The host agent owns source-code edits;
FAIF owns routing, verification, judge evidence, bounded rework orchestration, and runtime state. See `docs/AGENT-EXECUTION-V2.md`.

## v2.7 impact and risk engine

Before completion, FAIF can estimate the changed-code blast radius and classify task risk. Impact uses a bounded local import graph; risk combines task/path signals with
impact evidence.

```bash
npm run impact:json
npm run risk -- --task="Fix authentication middleware" --files="src/auth/middleware.ts" --impact=HIGH --json
```

Runtime includes impact/risk in the host handoff and scales the default verification file budget for HIGH/CRITICAL work. See `docs/IMPACT-RISK-ENGINE-V2-7.md`.

## v2.8 Convention and dependency intelligence

FAIF can inspect a real project to extract observed coding conventions and dependency/version evidence:

```bash
npm run conventions -- /path/to/project --json
npm run dependencies:intel -- /path/to/project --json
```

Runtime and Context Engine consume these reports automatically. Treat mined conventions as evidence with confidence, not as unquestionable project rules. Dependency
compatibility signals indicate where the host agent should inspect versions and APIs before implementation.

## v2.9 constraints and self-review

The runtime converts verified repository evidence, dependency compatibility, risk and impact into bounded implementation constraints and deterministic self-review checks.
See `docs/CONSTRAINT-SELF-REVIEW-V2-9.md`.

## v2.10 decision and regression learning

Learning candidates can be generated from Verification + Self-Review evidence without silently changing project rules. Decision and constraint promotion remains
approval-gated.

```bash
npm run learning:analyze -- --task="Fix dropdown regression" --project=/path/to/project --save
npm run learning:capture -- --project=/path/to/project --approve .faif/learning/candidate.md
```

See `docs/DECISION-REGRESSION-LEARNING-V2-10.md`.

## v2.11 regression registry and decision reconciliation

The Regression Registry groups recurring findings, selects targeted validation profiles, detects conflicting decision/constraint evidence, and reconciles accepted project
decisions with ADRs only through an explicit apply action.

```bash
npm run regression -- regression:save          -- --project=/path/to/project
npm run regression -- regression:validate      -- --project=/path/to/project
npm run regression -- decision:reconcile       -- --project=/path/to/project
npm run regression -- decision:reconcile:apply -- --project=/path/to/project
```

> `regression` is a dispatcher: every `regression:*` / `decision:*` action is a
> **subcommand** of `npm run regression`, not its own script. Invoking one
> directly fails — no such script exists.

See `docs/REGRESSION-REGISTRY-DECISION-RECONCILIATION-V2-11.md`.

## v2.12 adaptive validation and evidence quality

FAIF now tracks whether targeted regression profiles correlate with caught failures and scores the quality of verification evidence. Adaptive recommendations are advisory
and never bypass required deterministic validation.

```bash
npm run validation-intel -- adaptive:record -- --project=/path/to/project --profiles=forms --outcome=CAUGHT
npm run validation-intel -- adaptive:validate -- --project=/path/to/project --profiles=forms,routing
npm run validation-intel -- adaptive:validate:check -- --project=/path/to/project
npm run evidence -- quality
```

See `docs/ADAPTIVE-VALIDATION-EVIDENCE-QUALITY-V2-12.md`.

### v2.13 Validation Policy Learning

Use `npm run validation-intel -- validation-policy:build -- --project=/path/to/project` to inspect explicit validation
policies derived from accepted decisions and recurring regressions. Use `npm run regression -- test-synthesis:build -- --project=/path/to/project`
to inspect evidence-only regression test candidates. Neither command changes source code.

## v2.14 Regression Dispatcher and validation outcome attribution

FAIF now records explicit validation outcomes against fingerprints and measures regression-test effectiveness only when test-added evidence and subsequent outcomes are
observed. No test is claimed to exist without explicit evidence.

```bash
npm run validation-intel -- attribution:build -- --project=/path/to/project
npm run validation-intel -- attribution:record -- --project=/path/to/project --fingerprint=regression:form-1 --profiles=forms --outcome=CAUGHT
npm run validation-intel -- attribution:validate -- --project=/path/to/project
npm run validation-intel -- test-effectiveness -- --project=/path/to/project
npm run validation-intel -- test-effectiveness:validate -- --project=/path/to/project
```

See `docs/VALIDATION-OUTCOME-ATTRIBUTION-TEST-EFFECTIVENESS-V2-14.md`.

## v2.15 causal evidence graph and validation portfolio

The Causal Evidence Graph connects task, change, validation, regression, test and prevention evidence. Labels describe observed or associated evidence and never prove
causality. The Validation Portfolio selects a bounded advisory set while preserving every required validation gate.

```bash
npm run validation-intel -- causal:save -- --project=/path/to/project
npm run validation-intel -- causal:validate -- --project=/path/to/project
npm run validation-intel -- portfolio:build -- --project=/path/to/project --required=typecheck,test,build
npm run validation-intel -- portfolio:validate -- --project=/path/to/project --required=typecheck,test,build
```

See `docs/CAUSAL-EVIDENCE-GRAPH-VALIDATION-PORTFOLIO-V2-15.md`.

## v2.17 experiment design and provenance reconciliation

FAIF can generate explicit control/treatment experiment designs from recurring regressions and the validation portfolio, while keeping execution in the host agent. It can
also reconcile evidence source references and flag orphaned derived evidence without inventing missing provenance.

```bash
npm run experiment -- design -- --project=/path/to/project --task="Validate dropdown regression"
npm run experiment -- design:save -- --project=/path/to/project --task="Validate dropdown regression"
npm run experiment -- design:validate -- --project=/path/to/project
npm run evidence -- reconcile -- --project=/path/to/project
npm run evidence -- reconcile:validate -- --project=/path/to/project
```

See `docs/FAIF-V2-CHANGES.md` for the migration contract.

## v2.18 experiment execution evidence and statistical outcomes

FAIF v2.18 records host-executed experiment observations with reproducibility evidence and computes bounded descriptive PASS/FAIL statistics. Differences are never
treated as causal effects.

```bash
npm run experiment -- execute -- --project=/path/to/project --experiment-id=e1 --task="Validate dropdown" --variant=A --outcome=PASS --run-id=run-1 --repo-state=abc123
npm run experiment -- execution:summary -- --project=/path/to/project
npm run experiment -- execution:validate -- --project=/path/to/project
npm run experiment -- stats -- --project=/path/to/project
npm run experiment -- stats:validate -- --project=/path/to/project
```

See `docs/EXPERIMENT-EXECUTION-STATISTICAL-OUTCOMES-V2-18.md`.

## v2.19 experiment reproducibility and evidence quality gates

FAIF v2.19 checks whether repeated experiment observations preserve the task, repository-state and command identity required by the replication contract. It also combines
provenance, reproducibility and sample sufficiency into an advisory evidence-quality status. No causal effect or policy promotion is inferred.

```bash
npm run experiment -- reproducibility -- --project=/path/to/project
npm run experiment -- reproducibility:validate -- --project=/path/to/project
npm run evidence -- gates -- --project=/path/to/project
npm run evidence -- gates:validate -- --project=/path/to/project
```

See `docs/EXPERIMENT-REPRODUCIBILITY-EVIDENCE-QUALITY-GATES-V2-19.md`.

## v2.20 replication scheduling and evidence lifecycle

FAIF now tracks experiment evidence freshness and produces an advisory replication schedule. Lifecycle status is derived from observation age: FRESH, STALE, EXPIRED, or
ARCHIVED. Expired evidence blocks automatic scheduling and requires human review; FAIF never executes the replication itself.

```bash
npm run experiment -- lifecycle -- --project=/path/to/project
npm run experiment -- lifecycle:save -- --project=/path/to/project
npm run experiment -- lifecycle:validate -- --project=/path/to/project
```

See `docs/REPLICATION-SCHEDULING-EVIDENCE-LIFECYCLE-V2-20.md`.

## v2.21 replication queue and evidence retention

FAIF v2.21 converts the v2.20 advisory schedule into a bounded replication queue and adds an explicit retention/archival policy. Queue execution remains host-owned.
Recent evidence is protected, and archival requires explicit approval; FAIF never deletes execution evidence automatically.

```bash
npm run replication -- queue -- --project=/path/to/project
npm run replication -- queue:save -- --project=/path/to/project
npm run replication -- queue:validate -- --project=/path/to/project
npm run evidence -- retention -- --project=/path/to/project
npm run evidence -- retention:validate -- --project=/path/to/project
npm run evidence -- retention:archive:approve -- --project=/path/to/project
```

See `docs/REPLICATION-QUEUE-EVIDENCE-RETENTION-V2-21.md`.

## v2.22 replication worker contract and evidence archive index

FAIF v2.22 converts eligible replication-queue entries into a bounded host-owned worker contract and provides a read-only index of explicitly approved archived execution
evidence. The worker contract requires fresh reproducibility evidence for the new run; the archive index never mutates execution records.

```bash
npm run replication -- worker -- --project=/path/to/project
npm run replication -- worker:validate -- --project=/path/to/project
npm run evidence -- archive:index -- --project=/path/to/project
npm run evidence -- archive:index:save -- --project=/path/to/project
npm run evidence -- archive:index:validate -- --project=/path/to/project
```

See `docs/REPLICATION-WORKER-ARCHIVE-INDEX-V2-22.md`.

## v2.23 — Worker Result Reconciliation + Archive Integrity

Use worker-result reconciliation after a host agent executes a replication contract. The result must match the issued experiment/task/variant identity and provide fresh
reproducibility evidence. Reusing the baseline repository, environment, command or input fingerprint is invalid.

```bash
npm run replication -- result:record \
  --contract-id=worker-... --experiment-id=... --task="..." --variant=A --run-id=... \
  --repo-state=... --environment-id=... --command-fingerprint=... --input-fingerprint=... \
  --outcome=PASS
npm run replication -- result:reconcile
npm run replication -- result:validate
```

Archive integrity is read-only. It checks that archive-index entries point to existing execution evidence and have matching explicit archival approval.

```bash
npm run evidence -- archive:integrity
npm run evidence -- archive:integrity:validate
```

Reconciliation and integrity checks do not infer causality, modify source code, delete evidence or promote results into project policy.

## v2.24 — Rework trigger modes и ручное восстановление

FAIF различает три режима автоматического перезапуска rework после провала
проверки. Режим влияет ровно на одно решение: **запускать ли готовый rework
автоматически или остановиться и ждать явного триггера.** Приём задачи, лимит
попыток и правило «resolved только через verification» от режима не зависят —
поэтому ни один режим не может ослабить гарантию.

| Режим       | Первый FAIL          | Повторный FAIL        | Агент вызывается автоматически? |
| ----------- | -------------------- | --------------------- | ------------------------------- |
| `AUTO`      | rework               | rework снова, до PASS | да                              |
| `AUTO_ONCE` | один rework          | `WAITING_FOR_REWORK`  | ровно один раз                  |
| `MANUAL`    | `WAITING_FOR_REWORK` | `WAITING_FOR_REWORK`  | никогда                         |

Режим по умолчанию — `AUTO`, поэтому поведение не меняется, пока режим не выбран
явно. Приоритет: **CLI `--rework-mode` → конфиг → `AUTO`**
(`config/runtime-v2.json` → `reworkMode`, `config/verification-v2.json` →
`rework.mode`). Нераспознанное имя режима деградирует до `MANUAL` (самый
строгий), а не наследует права `AUTO`.

```bash
npm run runtime -- --task="Fix login" --rework-command="..." --rework-mode=MANUAL
npm run verify:loop -- --task="Fix login" --rework-command="..." --rework-mode=AUTO_ONCE
```

`AUTO_ONCE` решает по записям проблем, а не по счётчику рядом: как только
хотя бы одна активная проблема получила событие `DISPATCHED` (или статус
`IN_PROGRESS`), единственная автоматическая попытка считается израсходованной.
Поэтому возобновлённый прогон не может молча получить её заново.

### WAITING_FOR_REWORK ≠ BLOCKED

Это намеренно разные состояния:

- **`WAITING_FOR_REWORK`** — работа продолжаема, но ничего не запускается без
  явного триггера. Проблемы остаются **активными**, то есть агенту есть что
  передать. Цикл лишь перестаёт вызывать агента.
- **`BLOCKED`** — ограничение безопасности запрещает дальнейший прогон и
  автоматический, и ручной. Лимит попыток исчерпан, поэтому никакой триггер
  его не снимет.

Только действительно завершившийся прогон помечает проблемы как `BLOCKED`.
Припаркованный — никогда, иначе FAIF ложно утверждал бы, что работа
невосстановима.

`runtime.js` и `rework-loop.js` сообщают `WAITING_FOR_REWORK` и завершаются с
кодом `0`: это парковка, а не провал, и ненулевой код заставил бы любого
вызывающего считать её терминальной.

### Ручное восстановление

Единственный поддерживаемый выход из `WAITING_FOR_REWORK` — повторный запуск с
`--manual-rework`:

```bash
npm run runtime -- --project=<root> --task "<task>" --rework-command "<cmd>" --manual-rework
npm run verify:loop -- --task "<task>" --rework-command "<cmd>" --manual-rework
```

Триггер — **не второй rework-движок**. Это тот же вызов `decide()` с одним
документированным дополнительным входом (`manualTrigger`), доступный через
`feedbackLifecycle.triggerRework()`. Поэтому он не может:

- обойти verification — триггер разрешает запуск, а не завершение; прогон без
  открытых проблем всё равно завершится `DONE` по собственным фактам;
- обойти лимит попыток — лимит важнее триггера, и отказ возвращается явно
  (`released: false`), а не скрывается;
- ничего не «resolve» — проблемы не трогаются, и в `RESOLVED` проблему может
  перевести только последующий прогон verification.

Решение возвращает `manualTrigger: true`, `released: true|false` и
`trigger: "manual_trigger"`, поэтому любой запущенный rework всегда
прослеживается.

### Проверка

```bash
node --test scripts/test/rework-modes.test.js
node --test scripts/test/rework-modes-parity.test.js
node --test scripts/test/feedback-lifecycle.test.js
node --test scripts/test/rework-loop-lifecycle.test.js
```

Подробнее: `docs/VERIFICATION-ENGINE-V2-1.md`.
