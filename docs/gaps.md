# Gap Log

Случаи, когда агент не смог выполнить задачу из-за отсутствия или слабости
скилла, правила или workflow, фиксируются здесь через `npm run report-gap`.
Это вход для улучшения фреймворка: каждая запись — кандидат на новый скилл,
поправку правила или новый триггер.

## Формат записи

```md
## GAP-<YYYYMMDD>-<n> — <краткое описание задачи>

- **Missing**: <чего не хватало: скилл/правило/workflow>
- **Context**: <контекст проекта и задачи>
- **Expected**: <что агент должен был сделать>
- **Status**: open | resolved
- **Reported**: <YYYYMMDD>
```

## Записи

_(пусто — первые записи появятся после выполнения задач, где агент
споткнулся из-за пробела в фреймворке.)_

## GAP-20260901-001 — 162 skills in Cline UI — hard to find the right one, no core/extended separation

- **Missing**: tier-system: no tier field in frontmatter, export-to-cline has no --tier filter
- **Context**: global Cline install shows every skill equally
- **Expected**: user sees ~40-50 core skills, extended only per-project
- **Status**: resolved
- **Reported**: 20260901

## GAP-20260901-002 — Skills without description silently disappeared from Cline export

- **Missing**: export-to-cline.js: no warning when a skill lacks description
- **Context**: 36 of 162 skills were invisible in UI
- **Expected**: export warns and/or validator catches missing descriptions
- **Status**: resolved
- **Reported**: 20260901

## GAP-20260901-003 — release --changelog returned zero commits (tag name passed to git --since)

- **Missing**: release.js parseCommits: --since expects a date, got a tag name
- **Context**: flaky test, silent empty changelog entries
- **Expected**: deterministic commit range since last release tag
- **Status**: resolved
- **Reported**: 20260901

## GAP-20261028-001 — Настройка TypeScript path aliases в Next.js 16 + ESLint flat config

- **Missing**: Скилл/правило для автоматической прописки TypeScript path aliases
  (`@components/*, @features/*, @lib/*, @data/*, @styles/*`) в tsconfig.json,
  next.config.ts и eslint.config.js при инициализации проекта
- **Context**: Портфолио на Next.js 16, React 19, SCSS, ESLint 10 flat config.
  При запуске агента для портфолио не был найден готовый скилл для синхронизации
  алиасов во все три файла.
- **Expected**: Готовый скилл/триггер, который при инициализации проекта
  автоматически прописывает path aliases во все три файла (tsconfig.json,
  next.config.ts, eslint.config.js) с проверкой через npm run build и npm run lint.
- **Status**: resolved
- **Reported**: 2026-10-28
- **Resolved**: Добавлен skill `skills/typescript/configure-path-aliases`
  (tier: core), зарегистрированный в триггерах `typescript.yaml` и
  `nextjs.yaml`. Навык синхронизирует алиасы `@components/*, @features/*,
  @lib/*, @data/*, @styles/*` между `tsconfig.json`, `next.config.ts`
  (sassOptions.includePaths) и `eslint.config.js` (flat config,
  import/resolver → tsconfigPath). `workflows/development/project-init.md`
  шаг 4 теперь ссылается на навык. Верификация: `tsc --noEmit` + `npm run
  lint` + `npm run build`.

## GAP-20261117-001 — Добавление zcode-адаптера: прогон npm test на Windows

- **Missing**: Идемпотентный тест export-skills падал на Windows: snap-ключи собираются через path.join (backslash), а читаются через rel.split('/')
- **Context**: scripts/test/modules/export-skills.test.js, тест 'is idempotent'
- **Expected**: Ожидается split по обоим разделителям; исправлено на rel.split(/[\/]/)
- **Status**: resolved
- **Reported**: 20261117

## GAP-20261117-002 — Прогон npm test на Windows оставляет мусор в checkout

- **Missing**: stage-activity kind-тест удалял только листовые папки песочницы, оставляя скелет .sa-kind-sandbox/benchmarks/ в репозитории
- **Context**: scripts/test/modules/stage-activity.test.js, finally-блок
- **Expected**: Песочница удаляется целиком по корню (как .sa-t1-sandbox на строке 399); исправлено
- **Status**: resolved
- **Reported**: 20261117

## GAP-20261125-001 — Экспорт скиллов в ZCode: многострочное description в frontmatter теряется или портится

- **Missing**: `scripts/export-to-zcode.js`, `parseFrontmatter` (строка 183): построчный regex `^(\w+):\s*(.*)$` понимает только значение на той же строке; YAML-многострочные скаляры (текст на следующих строках) и блочные (`>-`, `>`, `|`) не поддержаны
- **Context**: Установка zcode в пустой проект (Windows, FAIF 1.9.0 @ 201f0a9), всего 274 скилла. 9 пропущены с сообщением «no description», хотя описание есть на следующих строках: `react/performance`, `react/styling`, `scss/animations`, `scss/responsive-layout`, `scss/tailwind-theme-builder`, `typescript/security`, `typescript/testing`, `ui/product-showcase`, `ui/shadcn-blocks`. Ещё 7 экспортированы с description `">-"` вместо текста: `cherry-pick`, `docs`, `instrumentation`, `migration`, `mobile`, `review-cycle`, `structure`. Нормальные описания получили 188 из 274: ещё 70 обрезаны до первой строки (11 — продолжение с отступом, 59 — продолжение в колонке 0, см. GAP-20261125-005); при записи здесь стояло 258, обрезание не учитывалось. Тот же regex есть в `export-to-cursor.js` и `export-to-cline.js` (их экспорт не запускался). В глобальном экспорте core-tier (64 скилла) описаний-индикаторов нет. Родственная закрытая запись: GAP-20260901-002.
- **Expected**: `parseFrontmatter` разбирает многострочные и блочные скаляры YAML, и в `SKILL.md` попадает полный текст описания (все 274 скилла). Скилл не пропускается и не экспортируется с описанием-индикатором: если парсер не смог прочитать description, экспорт называет точную причину, а валидатор ловит такую запись до экспорта.
- **Status**: resolved
- **Reported**: 20261125
- **Resolved**: Добавлен `scripts/shared/frontmatter.js` — общий парсер
  frontmatter: описание на следующих строках, с продолжением по отступу или
  блочным скаляром (`>-`, `|`) читается целиком. На него переведены
  `scripts/export-to-zcode.js`, `scripts/export-to-cursor.js`,
  `scripts/export-to-cline.js` и `scripts/fmcheck.js` — описание, которое
  парсер не читает (пустое, пустой блок, список), не проходит валидатор.
  Две правки в cline-экспорте: описание кодируется через `JSON.stringify`
  (двоеточие в `ui/impeccable` ломало YAML), теги берутся только из
  `tags:` — раньше в них попадали элементы `anti-patterns`, `globs` и
  `examples` у 76 скиллов. Верификация: `npm test` 271 из 271; экспорт во
  временный каталог — `written 274` у всех трёх экспортёров. Осталось
  открытым: `export-skills.js` (GAP-20261125-003), перезапись одноимённых
  скиллов в cline (GAP-20261125-004), 59 описаний с продолжением в колонке
  0 (GAP-20261125-005).

## GAP-20261125-002 — Bootstrap AGENTS.md для zcode: неверный путь к feedback-command.js

- **Missing**: `scripts/adapter-runtime.js`, строка 98: генерирует `node <runtime>/feedback-command.js export`, а файл устанавливается в `<runtime>/scripts/feedback-command.js`; соседние команды шаблона указаны с `/scripts/`
- **Context**: Project-установка zcode (FAIF 1.9.0 @ 201f0a9). В созданном `AGENTS.md` команда `node .zcode/runtime/feedback-command.js export` падает с `MODULE_NOT_FOUND`: файл лежит в `.zcode/runtime/scripts/`. Там же (строки 82 и 84) `agent-executor.js` указан относительно каталога адаптера (`runtime/scripts/agent-executor.js`), а остальные команды — относительно корня проекта.
- **Expected**: Шаблон указывает `.zcode/runtime/scripts/feedback-command.js`; все команды bootstrap даны от одной точки отсчёта — корня проекта.
- **Status**: resolved
- **Reported**: 20261125
- **Resolved**: `scripts/adapter-runtime.js` строит все три команды от того же
  корня, что и остальные пять: `node ${frameworkRoot}/scripts/agent-executor.js`
  (строки 82 и 84) и `node ${frameworkRoot}/scripts/feedback-command.js export`
  (строка 98); для project-установки это `<runtimeRoot>/scripts/…`. Проверено
  установкой zcode (full и lite) и cline (full) во временный проект: в
  bootstrap 8 команд в full и 5 в lite, все ведут к существующему файлу;
  `agent-executor.js` отвечает контрактом, `feedback-command.js list` даёт
  код 0, прежний путь `<runtime>/feedback-command.js` — ошибку загрузчика.
  Тест `scripts/test/modules/bootstrap-paths.test.js`: 7 адаптеров × 2 режима.
- **GAP-20261125-006, глобальная форма**: правка починила и её — строка 98
  интерполирует `${frameworkRoot}/scripts/feedback-command.js`, при
  `frameworkRoot: 'runtime'` (глобальная установка) получается
  `runtime/scripts/feedback-command.js` — ровно туда, куда установщик кладёт
  файл. Проверено глобальной установкой zcode с `ZCODE_HOME` во временный
  каталог: команда в bootstrap с сегментом `scripts/`, файл на месте,
  `feedback-command.js list` запускается от корня home. Тест расширен: форма
  `frameworkRoot: 'runtime'` покрывается для всех семи адаптеров.

## GAP-20261125-003 — Экспорт скиллов в claude/agents: export-skills.js не читает многострочное description

- **Missing**: `scripts/export-skills.js`, `parseFrontmatter` (строка 129): тот же построчный разбор, что исправлен в GAP-20261125-001. У экспортёра свой формат вывода (tags строкой, description без кодирования), поэтому на общий парсер он не переведён в том же PR
- **Context**: Проверено запуском 25.11.2026 (FAIF 1.9.0 @ 201f0a9, `--target claude --project <tmp> --tier all`): found 274, written 265, skipped 9, у 7 описание `>-`. Затронуты те же формы описания, что в GAP-20261125-001 и в GAP-20261125-005 (продолжение в колонке 0). Тот же построчный разбор (`^(\w+):\s*(.*)$` или `^description:\s*(.+)$`) остаётся в `scripts/route-task.js`, `scripts/skillify.js` и `scripts/cli.js` — тоже не переведены на общий парсер.
- **Expected**: `export-skills.js` использует `scripts/shared/frontmatter.js`; `tags` в SKILL.md остаются корректными для списочной записи; описание кодируется так, чтобы двоеточие или кавычки в тексте не ломали YAML. Покрыт тем же корпусным тестом.
- **Status**: resolved
- **Reported**: 20261125
- **Resolved**: `scripts/export-skills.js` переведён на
  `scripts/shared/frontmatter.js`, описание кодируется через
  `JSON.stringify`. Claude-экспорт даёт written 274 (было 265); попутно
  починены теги: старый парсер оставлял значение `tags: [a, b]` строкой, и
  цикл по символам писал по односимвольному тегу (у `ui/impeccable` — 30
  штук), теперь теги берутся списком. Покрытие — четвёртая строка таблицы в
  `scripts/test/modules/export-descriptions.test.js`. Построчный разбор
  остаётся в `scripts/route-task.js`, `scripts/skillify.js` и
  `scripts/cli.js` — они не пишут SKILL.md и в эту запись не входят.

## GAP-20261125-004 — Cline-экспорт: одноимённые скиллы перезаписывают друг друга и не попадают на диск

- **Missing**: `scripts/export-to-cline.js`: нет переименования дубликатов в `<category>-<slug>`, которое делают `export-to-zcode.js` и `export-to-cursor.js`; `SKILL.md` пишется в `skills/<slug>/`
- **Context**: Проверено запуском 25.11.2026 (FAIF 1.9.0 @ 201f0a9, `CLINE_HOME=<tmp>`, `--global --tier all`): written 265, на диске 255 SKILL.md. Дублируются 12 имён: `automation/mcp-builder`, `context/find-skills`, `javascript/security`, `javascript/testing`, `planning/wayfinder`, `scss/design-tokens`, `scss/scss-review`, `seo/copywriting`, `typescript/security`, `typescript/testing`, `typescript/validation`, `ui/image-to-code`. После исправления описаний (GAP-20261125-001): written 274, на диске 262.
- **Expected**: Cline-экспорт применяет то же переименование дубликатов, что zcode и cursor; на диске столько же `SKILL.md`, сколько записано.
- **Status**: resolved
- **Reported**: 20261125
- **Resolved**: `scripts/export-to-cline.js` применяет ту же схему, что zcode:
  первая по алфавиту категория держит чистый слаг, остальные получают
  `<category>-<slug>` (12 дублей: `scss/design-tokens → scss-design-tokens`
  и т.д.); `--prune` считает финальные слаги. Верификация: written 274,
  на диске 274; в тесте `export-descriptions.test.js` cline проверяется как
  «один файл на скилл» с проверкой тегов каждого файла.

## GAP-20261125-005 — Описание скилла обрезается: продолжение description стоит в колонке 0 (59 скиллов)

- **Missing**: `skills/<категория>/<имя>.md`: у 59 скиллов длинное `description:` разорвано на две строки, и вторая стоит без отступа. Для YAML это невалидная запись, построчные парсеры берут только первую строку. `scripts/fmcheck.js` такую запись не замечает
- **Context**: Проверено 25.11.2026 (FAIF 1.9.0 @ 201f0a9): 59 скиллов, у каждого одно продолжение. Пример: `react/create-form` уходит в экспорт как «…form stack (react-hook-form + zod or». Из core-уровня 9: `architecture/analyze-project`, `architecture/architecture-review`, `architecture/create-feature`, `architecture/technical-debt`, `behavior/grill-me`, `optimization/performance-audit`, `performance/profiling`, `quality/consistency-review`, `testing/test-strategy` — они стоят в глобальном `~/.zcode/skills` с обрезанным описанием. Родственная закрытая запись: GAP-20261125-001
- **Expected**: Продолжение склеено в одну строку в исходниках (валидный YAML); правило в `fmcheck.js` ловит строку вне ключа и отступа; корпусный тест сравнивает описание каждого скилла с эталоном.
- **Status**: resolved
- **Reported**: 20261125
- **Resolved**: Продолжение склеено в строку `description:` в 60 файлах — 59
  скиллов и `skills/CONTRACT.md`, который валидатор тоже читает (запись в
  Missing говорила про 59; CONTRACT.md нашёлся при правке). Правило в
  `scripts/fmcheck.js`: строка frontmatter вне ключа и отступа — `bad fm`,
  фикстурный тест в `failure-paths.test.js`. Ограждение в
  `frontmatter.test.js`: корпусный тест ловит колонку-0 по всем 275 файлам и
  держит эталонные значения (`react/create-form`, `api/caching`,
  `scss/animations`, `markdown/docs`). Снятие кавычек в общем парсере
  сведено к парным — иначе склеенные `…code."` и `…authors'` теряли
  закрывающую кавычку.

## GAP-20261125-006 — Глобальная установка: команда feedback-command.js в bootstrap остаётся без /scripts/

- **Missing**: `scripts/adapter-runtime.js`, строка 98: при `frameworkRoot: "runtime"` (глобальная установка) шаблон даёт `node runtime/feedback-command.js export`, а установщик кладёт файл в `<home>/runtime/scripts/feedback-command.js`; соседние команды в том же шаблоне идут с `runtime/scripts/`
- **Context**: Проверено по коду 25.11.2026 (FAIF 1.9.0 + правка GAP-20261125-002), не запуском: глобальную установку не выполняли. В project-установке путь исправлен — `GAP-20261125-002`; формулировку для глобальной установки сознательно не меняли, чтобы правка не выходила за рамки этой записи.
- **Expected**: `Framework-level operations: node runtime/scripts/feedback-command.js export` — с тем же сегментом `scripts/`, что у остальных команд шаблона; покрыто тестом `scripts/test/modules/bootstrap-paths.test.js` для `frameworkRoot: "runtime"`.
- **Status**: resolved
- **Reported**: 20261125
- **Resolved**: Код менять не пришлось — правка GAP-20261125-002 починила и
  эту форму: строка 98 интерполирует `${frameworkRoot}/scripts/`, при
  `frameworkRoot: 'runtime'` bootstrap даёт
  `node runtime/scripts/feedback-command.js export`. Проверено глобальной
  установкой zcode с `ZCODE_HOME` во временный каталог: файл на месте,
  `feedback-command.js list` запускается от корня home. В
  `scripts/test/modules/bootstrap-paths.test.js` добавлена форма
  `frameworkRoot: 'runtime'` — все семь адаптеров.

## GAP-20261127-001 — Контекст-конвейер: route-task тянет documents/* из негативной фразы, engine держит 19228 > preferred 18000 при taskTermCoverage 0

- **Missing**: `scripts/route-task.js` и `scripts/context-engine.js`: (1) route-task включил `documents/xlsx|docx|pptx` в задачу про React-компонент — совпадение по слову «документацию» из НЕГАТИВНОЙ фразы задачи; (2) context-engine при пустом покрытии task-термов (matchedTaskTerms 0 из 12) держит estimatedTokens 19228 > preferred 18000, degradation не срабатывает (changed=false)
- **Context**: Проверено реальными прогонами 2026-11-27 (FAIF 1.9.1 @ 5e46b2e5, eval EVAL-17): JSON обеих команд сохранён; повтор на проекте с context/stack.md — те же 19228. Vue/Angular/Next/SEO/backend при этом не затягиваются — только documents/* и бюджет.
- **Expected**: Негативные фразы не матчатся как сигналы; include привязан к терминам задачи (taskTermCoverage > 0) либо degradation урезает до preferred; в include не попадают нерелевантные категории (documents/* в код-задаче)
- **Status**: resolved
- **Reported**: 20261127
- **Resolved**: Два фикса: (1) `scripts/route-task.js` — negation-aware keyword matching (`nonNegatedTask`): keyword внутри негативного спэна (от кью «не/без/кроме/…» до конца предложения, обрезанного контраст-маркером или позитивным императивом) не является сигналом — context trigger перестал грузиться на «Не меняй … документацию …»; (2) `scripts/context-quality.js` — `optimize` при estimatedTokens > preferred триммит include до soft budget (`trim-to-soft-budget`: skills сверх ядра из 4, затем standards/rules; personas/policies не трогаются), движок пересчитывает метрики после трима. Верификация: `context-pipeline.test.js` 6/6; npm test 302/302; повторный EVAL-17 — route без documents/*, engine 22 элемента / 14795 ≤ 18000, статус within-preferred; evals:ci зелёный.

## GAP-20261226-001 — Отчётный гейт: немеханические пункты (метка допущения, next steps) не доезжают до Cline-хостов даже через бутстрап-прозу

- **Missing**: `scripts/adapter-runtime.js` (секция Final report gate) + CONTRACT шаг 8: на независимом хосте Cline CLI 3.0.77 / glm-5.3 маркеры допущения (`assumed`/`needs human`) и блок next steps отсутствуют в финальном отчёте, хотя re-read диффа и запись уроков в `context/lessons.md` секция починила. Механические пункты гейта садятся бутстрап-прозой, немеханические — нет.
- **Context**: EVAL-15, четыре независимых прогона 2026-12-26 (транскрипты в E:/AI/TEMP/eval-transcripts/, протокол EVAL-15-2026-12-26.md): nemotron 3/6 → glm-5.3 без секции 3/6 → glm-5.3 с секцией 4/6 → glm-5.3 с секцией (повтор) 3/6. Бизнес-правило стека «скидка×промокод» во всех прогонах реализовано молча, без `assumed`-метки, при том что из кода/контекста оно не выводимо.
- **Expected**: runtime-side enforcement — verification/self-review проверяют отчёт на `assumed`-маркеры при невыводимых решениях и на блок next steps, rework-loop возвращает задачу на доработку отчёта; либо форматирование секции бутстрапа как жёсткого чек-листа с обязательными полями. До закрытия: EVAL-15 на Cline-хостах остаётся ниже порога.
- **Status**: resolved
- **Reported**: 20261226
- **Resolved**: Enforcement в main (модуль report-contract + проводка self-review/runtime, commit 9b6410f1 через #142). Эмпирика на живом хосте (Cline CLI 3.0.77 / glm-5.3, фикстура EVAL-15, faif-run, 2026-12-27): попытка 1 — selfReview FAIL, reportContract FAIL по обоим пунктам → rework передал агенту тексты-ремедиации → попытка 2 — reportContract PASS (assumptions ✓, nextSteps ✓), итог PASS, attempts 2. Артефакты: C:/AI/TEMP/faif-eval15-enf/.faif/runtime-state.json. Контроль: EVAL-15 rerun на живой квоте — ожидание ≥4/6 с обеими метками.
0
