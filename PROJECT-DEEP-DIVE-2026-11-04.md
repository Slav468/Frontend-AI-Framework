# FAIF: погружение в проект, аудит и точки роста

Дата аудита: 2026-11-04
Ветка: `cline/hj7r43a5` (от `main`, `9235fc7`)
Окружение: Node.js v24.15.0, Linux
Документ read-only: ни один продуктовый файл не изменён; все выводы воспроизводимы командами из §9.

---

## 1. Краткое резюме

Проект зрелый: 162 модуля в `scripts/` (31 333 строки), 274 файла скиллов, 106 npm-скриптов, две цепочки валидаторов (9 и 16 шагов), аккуратные контракты адаптеров агентов и подробная документация. `npm run validate`, `npm run validate:fast`, `health`, `security:audit`, `architecture:audit`, `layer:audit`, `hardening:audit` — все зелёные.

Но два **блокирующих** дефекта делают зелёный статус недостоверным:

1. **Установка фреймворка ничего не устанавливает.** Коммит `46da705` («cleanup unused variables») удалил из `scripts/install-agent.js` функцию `writeOwned()` вместе с её вызовом — она показалась неиспользуемой, хотя это и был весь код копирования слоёв. Коммит вошёл в релиз **v1.8.0**. На чистом хосте установка создаёт только `context/`, бутстрап-правило и runtime-скрипты, а затем падает с `ENOENT` на подсчёте файлов.
2. **`npm test` не запускает ни одного теста.** Скрипт завершается за 303 мс с кодом 0 и печатает JSON `architecture-audit`, а не TAP-отчёт. Причина — `require()` скрипта, который вызывает `process.exit(0)`. В итоге CI-шаг «Run validator test suite» и релизный гейт `regression` (`config/release-gates-v1.json`) не проверяют ничего.

Оба дефекта невидимы друг другу: падение установки ловят ровно те интеграционные тесты, которые не запускаются (§4, находка B1).

| #   | Находка                                                                | Severity | Проверено |
| --- | ---------------------------------------------------------------------- | -------- | --------- |
| A1  | `install-agent.js`: удалён `writeOwned()` → слои не копируются, ENOENT  | CRITICAL | да        |
| A2  | `npm test` — no-op с кодом 0; CI- и релизный гейт фиктивны              | CRITICAL | да        |
| B1  | 36 файлов `scripts/test/*.test.js` (449 тестов) не подключены ни к чему | HIGH     | да        |
| B2  | 32/37 модульных тестов падают на `spawnSync is not defined`; 44 заглушки | HIGH     | да        |
| B3  | ESLint без `no-undef` (всего 2 правила) → не ловит B2                   | HIGH     | да        |
| B4  | 53 скрипта исполняют побочные эффекты при `require` (сервер, запись, exit) | HIGH  | да        |
| B5  | Тесты пишут в отслеживаемые файлы (`context/*.md`)                      | MEDIUM   | да        |
| B6  | `detect-context.js` не идемпотентен: дублирует строку при каждом прогоне | MEDIUM  | да        |
| C1  | `--orphans` в `module-inventory.js` структурно не может найти сироту    | MEDIUM   | да        |
| C2  | `docs/MODULE-AUDIT.md`: устаревшие цифры; `--sync` никто не вызывает    | MEDIUM   | да        |
| C3  | `faif init` → `MODULE_NOT_FOUND` (`init-agent.js` отсутствует)         | MEDIUM   | да        |
| C4  | `npm run agent:health` игнорирует `--health` (алиас `agent:registry`)   | MEDIUM   | да        |
| C5  | `.cline-home` (34 МБ сессий) не в `.gitignore`, попадает в сканеры      | MEDIUM   | да        |
| C6  | 70/272 скиллов недостижимы триггерами; дубль `frontend-design`          | MEDIUM   | да        |
| C7  | Рассинхронизация документации (husky, «237 tests», порядок CI, дубли)   | LOW      | да        |
| C8  | CI только на ubuntu: Windows-ветки кода не исполняются                  | LOW      | да        |
| D1  | Дублирование утилит: `arg()` ×17, `sha()` ×5, `readJson` ×10            | LOW      | да        |
| D2  | Крупные файлы-«диспетчеры»: `runtime.js` 1181 строка, эагерные ~50 require | LOW   | да        |

---

## 2. Карта проекта

| Слой                     | Объём                     | Роль                                                   |
| ------------------------ | ------------------------- | ------------------------------------------------------ |
| `scripts/`               | 162 модуля / 31 333 строк | исполняемая логика: валидаторы, рантайм, установка     |
| `skills/`                | 274 файла (272 скилла)    | библиотека техник для агента                           |
| `rules/`, `standards/`   | 56 / 14                   | постоянные правила и доменные стандарты                |
| `triggers/`              | 25 файлов (24 активных)   | маршрутизация «задача → набор слоёв»                   |
| `personas/`              | 20 файлов (19 персон)     | роли агента                                            |
| `commands/`              | 23                        | слэш-команды                                           |
| `workflows/`,`playbooks/`| 51 / 31                   | пошаговые процессы                                     |
| `docs/`                  | 209 файлов                | текущие контракты + исторические снимки                |
| тесты                    | 37 модулей + 36 файлов    | `node:test`, без зависимостей                          |

Две цепочки гейтов:

- `npm run validate` — markdownlint, fmcheck, refscheck, yamlcheck, simcheck, consistency-check, ESLint, Stylelint, Prettier.
- `npm run validate:fast` — 16 валидаторов контента (markdownlint, fmcheck, yamlcheck, simcheck, scan-contract, linkcheck, stylecheck, workspace, evals, evals-stale, regression, dependency-guardrail, usage-sync, refscheck, coverage, count).

Плюс `config/release-gates-v1.json` (9 гейтов, 6 из них blocking) и `runtime-final-audit` как агрегатор.

---

## 3. P0 — блокирующие дефекты

### A1. Установка не копирует слои (регрессия в v1.8.0)

**Симптом.** На пустом проекте:

```text
$ node scripts/install-agent.js --project cline --cwd=/tmp/hostx
    at countFiles (/workspace/scripts/install-agent.js:107:5)
Error: ENOENT: no such file or directory, scandir '/tmp/hostx/.cline/rules/policies'
```

**Что реально попадает в хост** (содержимое `/tmp/hostx` после запуска):

```text
.cline/context/*.md                  # копируется отдельной веткой через copyLayer()
.cline/rules/00-faif-runtime.md      # бутстрап
.cline/runtime/scripts, config       # runtime payload
.cline/docs/{adr/README.md,gaps.md}
.faif/{config,feedback}
```

Ни `rules/*` (кроме бутстрапа), ни `skills`, ни `standards`, ни `policies`, ни `workflows`, ни `personas`, ни `playbooks`, ни `checklists`, ни `commands`, ни `triggers` — **не устанавливаются**.

**Корневая причина.** Коммит `46da705` («chore: cleanup unused variables and update scripts», 2026-11-03) удалил из `scripts/install-agent.js`:

```diff
-function hasPackSkill(frontmatter) { ... }
-function isPackSkillInstalled(args, skillFrontmatter) { ... }
-const LAYERS = ['policies', 'rules', 'skills', ...];
-const ownershipManifest = ownership.readManifest(...) || {};
-
-  function writeOwned(file, source, expectedHash) {
-    if (fs.existsSync(file) === false) { fs.mkdirSync(...); fs.copyFileSync(source, file); return 'WRITTEN'; }
-    if (expectedHash === undefined) { preservedFiles.push(...); return 'PRESERVED'; }
-    if (ownership.hashFile(file) === expectedHash) { fs.copyFileSync(source, file); return 'WRITTEN'; }
-    preservedFiles.push(...); return 'PRESERVED';
-  }
-
-      const outcome = writeOwned(target, source, ownershipManifest.layers?.[layer]?.[rel]);
+      // (пустая строка)
```

`writeOwned()` — это и был весь код копирования слоя и защиты пользовательских правок. После удаления цикл в `install-agent.js:346-358` только считает хеши и создаёт родительский каталог (`fs.mkdirSync(path.dirname(dest))`), но самого `dest` и файлов в нём нет. Отсюда же `ENOENT` в `countFiles(dest)`, когда путь слоя содержит подкаталог (`policies → rules/policies`).

**Масштаб.** `46da705` является предком тега `v1.8.0` (`git merge-base --is-ancestor 46da705 v1.8.0` → да). Дефект попал в опубликованный релиз, а не только в `main`.

**Вторичные последствия в том же файле:**

- `preservedFiles` (строка 331) больше никогда не наполняется → сообщение «content: kept N locally modified file(s) untouched» (строки 676-680) — мёртвая ветка, обещание «правки не затираются» не выполняется;
- `agent-ownership.json` записывает хеши файлов, которых в хосте нет → `doctor` сравнивает не то;
- установка завершается необработанным исключением со стектрейсом вместо понятной ошибки.

**Быстрая проверка после исправления:**

```bash
rm -rf /tmp/hostx && mkdir /tmp/hostx && echo '{"name":"hostx","version":"1.0.0"}' > /tmp/hostx/package.json
node scripts/install-agent.js --project cline --cwd=/tmp/hostx
node -e "console.log(require('/tmp/hostx/.cline/agent-version.json').layers)"   # все слои > 0
```

**Патч (восстановление из истории: `git show 46da705^:scripts/install-agent.js`):**

```js
const ownershipManifest = ownership.readManifest(path.join(destRoot, 'agent-ownership.json')) || {};

function writeOwned(file, source, expectedHash) {
  if (fs.existsSync(file) === false) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.copyFileSync(source, file);
    return 'WRITTEN';
  }
  if (expectedHash === undefined) {
    preservedFiles.push(displayPath(path.relative(projectRoot, file)));
    return 'PRESERVED';
  }
  if (ownership.hashFile(file) === expectedHash) {
    fs.copyFileSync(source, file);
    return 'WRITTEN';
  }
  preservedFiles.push(displayPath(path.relative(projectRoot, file)));
  return 'PRESERVED';
}
```

и в цикле слоёв вернуть вызов:

```js
const outcome = writeOwned(target, source, ownershipManifest.layers?.[layer]?.[rel]);
```

Дополнительно: `countFiles()` должна возвращать 0 для отсутствующего каталога (`if (!fs.existsSync(dir)) return 0;`), а установка — печатать понятную ошибку вместо стектрейса.

**Почему не заметили.** Интеграционные тесты установки (`scripts/test/agent-installation.test.js`, `e2e-runtime-flow.test.js`, `real-agent-resolution.test.js`, `framework-location.test.js`) лежат в наборе, который не запускается (B1/A2). При изолированном прогоне они дают 15+ падений с тем же `ENOENT`.

### A2. `npm test` — no-op, который всегда зелёный

**Симптом (воспроизводится за 0,3 с):**

```text
$ npm test
> node scripts/test/run-tests.js
{
  "schemaVersion": 1,
  "status": "PASS",
  "problems": []
}
exit=0, duration=303ms
```

Ни `ℹ tests N`, ни `ℹ pass/fail`. Документация обещает другое: `docs/NPM-SCRIPTS-AUDIT.md` — «237/237 PASS» за `duration_ms 174942`; `.github/workflows/validate.yml` — «the 237-test suite (~175 s)».

**Механика.**

1. `scripts/test/run-tests.js` подключает все файлы из `scripts/test/modules/` (`for (const entry of fs.readdirSync(MODULES)) require(...)`).
2. Тест `architecture-audit.test.js` внутри тела делает `require(path.join(SCRIPTS, 'architecture-audit.js'))`.
3. `scripts/architecture-audit.js` не имеет guard'а `require.main === module` и в конце вызывает `process.exit(problems.length ? 1 : 0)` — этот же `process.exit(0)` и напечатанный JSON видны в выводе.

Первый же тест, дошедший до `require`, убивает весь прогон: `node:test` не успевает напечатать ни отчёт, ни падения.

```bash
$ node -e "console.log('before');require('./scripts/architecture-audit.js');console.log('after')"
before
{ "schemaVersion": 1, "status": "PASS", "problems": [] }   # 'after' не печатается
```

**Влияние.** На этот прогон опираются три «независимых» гейта:

- CI-шаг `Run validator test suite` (`validate.yml`);
- релизный гейт `regression` → `npm test`, `blocking: true` (`config/release-gates-v1.json`);
- `runtime-final-audit.js` → гейт `tests` (и `integration-suite.js`).

Ни один из них тесты не запускает. Именно поэтому дефект A1 дожил до релиза.

**Патч.**

```js
// scripts/architecture-audit.js
module.exports = { audit };
if (require.main === module) {
  const result = audit();
  console.log(JSON.stringify(result, null, 2));
  process.exit(result.status === 'PASS' ? 0 : 1);
}
```

и в `run-tests.js` — не «подключать модули ради регистрации», а запускать файлы как тесты и падать, если прогон не напечатал ни одного теста:

```js
const files = fs.readdirSync(MODULES).filter((f) => f.endsWith('.test.js')).map((f) => path.join(MODULES, f));
const r = spawnSync(process.execPath, ['--test', '--test-concurrency=4', ...files], { stdio: 'inherit' });
if (r.status !== 0) process.exit(r.status || 1);
```

Ключевой инвариант — «тестов выполнено > 0»: без него любой будущий `process.exit` или пустой глоб снова превратит гейт в зелёную заглушку. Ровно эту роль играл удалённый в 1.9.0 `scripts/test/check-test-count.js`.

---

## 4. P1 — тестовая инфраструктура и линт

### B1. 36 тестовых файлов (449 тестов) не запускаются ничем

`scripts/test/*.test.js` — не 37 модулей из `modules/`, а отдельный, гораздо более содержательный набор: `agent-installation.test.js`, `e2e-runtime-flow.test.js`, `copilot-installation.test.js`, `agent-detection-readiness.test.js`, `context-isolation.test.js`, `windows-bare-command.test.js`, `feedback-lifecycle.test.js` и т. д.

Ни `package.json`, ни `.github/workflows/*.yml`, ни `scripts/*.js` не содержат ссылок на эти файлы или на `node --test`.

Изолированный прогон (`node --test --test-concurrency=4 scripts/test/*.test.js`):

```text
ℹ tests 449
ℹ pass 392
ℹ fail 52
ℹ cancelled 1
ℹ skipped 4
exit=1, duration ≈ 17.8 s
```

**52 падающих теста спрятаны** — включая E2E рантайма (E2E A-E), установку хостинга (A2/A3/A4, ERA 5b/8/8b), guardrail-инварианты (DG1/DG7), benchmark (BM6). Два примера, оба — реальные дефекты продукта:

- `DG1: npm run validate must run the dependency guardrail` — `npm run validate` действительно не запускает `dependency-guardrail.js` (он есть только в `validate:fast`);
- `E2E A…` / `A2…` — падение установщика из A1.

**Рекомендация.** Подключить набор к `npm test` (после исправления A2), разобрать 52 падения (часть — A1, часть — реальный дрейф, часть — окружение) и зафиксировать число тестов как floor.

### B2. Модульные тесты — сгенерированные заглушки, 32 из 37 неработоспособны

Пример (`scripts/test/modules/count.test.js`):

```js
const { assert, path, test, SCRIPTS } = require('./helpers.js');
test('count.js parses without errors', () => {
  const r = spawnSync(process.execPath, ['--check', path.join(SCRIPTS, 'count.js')], ...); // spawnSync не импортирован
});
test('count.js has expected exports', () => {
  const mod = require(path.join(SCRIPTS, 'count.js'));
  assert.ok(mod.check, 'must export check function');   // count.js вообще не имеет module.exports
});
```

Метрики:

- 32 из 37 модулей используют `spawnSync`, не импортировав его → `ReferenceError` на первом же тесте;
- 44 из 151 тестов в `modules/` — шаблонные «parses without errors» / «has expected exports»;
- `require(path.join(SCRIPTS, 'count.js'))` в тесте **выполняет CLI** (`MANIFEST: 0 count(s) updated.`) — тест меняет репозиторий (B5);
- `scripts/count.js` не экспортирует ничего (всего в `scripts/` 51 модуль без `module.exports`), поэтому проверка экспорта ложна.

### B3. ESLint не ловит неопределённые идентификаторы

`eslint.config.cjs` — плоский конфиг без `js.configs.recommended` и всего с двумя правилами: `eqeqeq` и `no-unused-vars`. `no-undef` не включён.

```text
$ printf 'foo();\n' > tmp-lint-probe.js && npx eslint tmp-lint-probe.js
(no output) exit=0
```

Именно поэтому B2 не заметил линт, хотя это ровно тот класс ошибок, который `no-undef` ловит бесплатно.

**Патч (минимальный):**

```js
rules: {
  'no-undef': 'error',
  'no-unused-vars': ['warn', { args: 'after-used', caughtErrors: 'all' }],
  eqeqeq: ['error', 'always', { null: 'ignore' }],
}
```

Ожидаемый эффект: 32 тестовых файла и часть скриптов начнут падать на линте — это и есть нужный сигнал.

### B4. 53 скрипта исполняют код при `require`

Для 162 модулей `scripts/`: 70 имеют `require.main === module`, 51 не экспортируют ничего, и **53 одновременно не имеют guard'а и содержат `process.exit(` / `fs.writeFileSync(` / `.listen(`**.

Самые опасные для тестов и для `lib.js` (программный API, который их подключает):

| Файл                    | Побочный эффект при `require`                                    |
| ----------------------- | ---------------------------------------------------------------- |
| `dev.js`                | поднимает HTTP-сервер на порту 3000 и вызывает `xdg-open`/`start` |
| `architecture-audit.js` | печатает JSON и вызывает `process.exit(0)`                        |
| `detect-context.js`     | перезаписывает `context/stack.md` и `context/dependencies.md`     |
| `count.js`              | пишет `MANIFEST.json` / README при дрейфе                         |
| `install-agent.js`      | вызывает `main()` при импорте                                     |

Из-за этого `scripts/test/modules/dev.test.js` в изолированном прогоне не завершается: поднимается сервер, процесс висит до внешнего таймаута.

**Патч.** Единый шаблон для CLI-скриптов:

```js
function main() { /* ... */ }
module.exports = { main /*, полезные функции */ };
if (require.main === module) process.exit(main());
```

Это же — предпосылка к юнит-тестам: без экспортов тестировать нечего.

### B5. Тесты пишут в отслеживаемые файлы

После прогона тестов:

```text
$ git status --short
 M context/dependencies.md
 M context/stack.md
```

`detect-context.js` вызывается с корнем репозитория и меняет контекст проекта (в `stack.md` строка «Package manager» переписана на `npm`). Последствия: грязное дерево у разработчика, риск закоммитить мусор, гонки при параллельном прогоне, ложные срабатывания `count`/`health`.

**Рекомендация.** Тесты, которым нужен корень проекта, работают на копии в `os.tmpdir()` (у `helpers.run` уже есть ветка `opts.cwd`); для `detect-context` — режим `--dry-run`/`--json` без записи.

### B6. `detect-context.js` не идемпотентен

Репродукция на фикстуре (два прогона подряд):

```text
$ node scripts/detect-context.js /tmp/dc && node scripts/detect-context.js /tmp/dc
--- dependencies.md (после 1-го прогона)
+++ dependencies.md (после 2-го)
+Auto-detected from `package.json` (run `node scripts/detect-context.js` to refresh):
```

Причина — `syncDependenciesMd()` (`scripts/detect-context.js:237-260`): строка вставляется регуляркой без проверки «уже есть», а сам «детект» ничего не наполняет.

```js
// Find the dependencies table or list section
// Try to inject a summary
text = text.replace(/^(# .+?\n\n)/m, '$1Auto-detected from ...refresh):\n\n');
```

Дубль уже закоммичен: `context/dependencies.md:3-5` содержит строку дважды. При этом команда каждый раз печатает `✓ Updated` — отчёт тоже ложный.

**Патч:**

```js
const marker = 'Auto-detected from `package.json`';
if (!text.includes(marker)) {
  text = text.replace(/^(# .+?\n\n)/m, `$1${marker} (run \`node scripts/detect-context.js\` to refresh):\n\n`);
}
```

Плюс решение: либо действительно заполнять секцию (deps/версии из lockfile), либо убрать вставку — сейчас функция имитирует работу.

---

## 5. P2 — валидаторы, CLI и гигиена

### C1. `module-inventory.js --orphans` не может найти сироту

`build()` считает модуль «библиотекой», если его имя встречается хоть где-то в «блобе» репозитория:

```js
const referenced = new RegExp('["\'./]' + base + '["\'./]').test(blob);
status: entryPoint ? 'entry' : referenced ? 'library' : 'ORPHAN',
```

а `repoBlob()` обходит весь корень, включая `docs/`. При этом `docs/MODULE-AUDIT.md` — таблица, где перечислены **все** модули. Достаточно одного такого документа, чтобы каждый модуль навсегда стал «library».

Доказательство: `scripts/wrap-md-lines.js` не упоминается ни в одном `.js/.json/.yml` (кроме самого себя), не имеет npm-записи и читает несуществующий `.md-remaining.txt` — то есть мёртв. При этом:

```text
$ node scripts/module-inventory.js --orphans
OK: no orphan modules under scripts/.
```

Дополнительно `SKIP_DIRS` не содержит `.cline-home`, поэтому в блоб попадают и стенограммы агентских сессий (34 МБ).

**Патч.** Исключить `docs/` и `.cline-home` из блоба (или искать ссылки только в `scripts/`, `config/`, `package.json`, `scripts/test/`) и добавить регрессионный тест «известный сирота находится».

### C2. `docs/MODULE-AUDIT.md` разошёлся с кодом

| Метрика            | В документе | Фактически |
| ------------------ | ----------- | ---------- |
| модулей в scripts/ | 156         | 162        |
| строк              | 23 318      | 31 333     |
| npm entry points   | 93          | 83         |
| библиотек          | 63          | 79         |
| тестовых наборов   | 36          | 37 + 36    |

В документе сказано «таблицы генерируются, `node scripts/module-inventory.js` их пересобирает». На деле команда только печатает таблицу в stdout; запись делает флаг `--sync`, которого нет ни в одном npm-скрипте, ни в CI, ни в самом документе.

**Патч.** Добавить `module-inventory.js --sync` в `npm run health`/`validate` (или отдельный шаг CI с diff-проверкой, как сделано для `MANIFEST.json`), и упомянуть `--sync` в документе.

### C3. `faif init` указывает на несуществующий скрипт

```text
$ node scripts/faif-cli.js init
Error: Cannot find module '/workspace/scripts/init-agent.js'
```

В `routes` у `init` прописан `init-agent.js`; файла нет. `npm run health` проверяет только записи `package.json`, поэтому маршруты `faif` не валидируются. Это тот же класс дефекта, который вычищали в 1.9.0 (`count:json`, `validate:examples`, `agent:prepare`).

**Патч.** Либо удалить маршрут `init`, либо указать реальный скрипт (`install-agent.js`), и добавить в `health.js` проверку «каждый route указывает на существующий файл» (5 строк кода).

### C4. `npm run agent:health` игнорирует свой флаг

`agent:health` → `node scripts/agent-registry.js --health`, но `agent-registry.js` не читает `--health` и всегда печатает полный реестр — вывод побайтно совпадает с `agent:registry`. `USAGE.en.md:487` и `docs/NPM-SCRIPTS-AUDIT.md` описывают его как «health of the agent registry records».

**Патч.** Реализовать `--health` (например, только записи с `status != ok`) или удалить алиас и строку из документации.

### C5. `.cline-home` не в `.gitignore`

Каталог `.cline-home/` (в этом окружении — 34 МБ, включая JSON стенограмм) исключён только через `.git/info/exclude`, то есть **локально**. В репозитории правила нет.

Последствия:

- у любого, кто работает в проекте через Cline, `git status` показывает мусор;
- `scripts/security-audit.js` сканирует его (проверено: пробный файл с `api_key = "..."` внутри `.cline-home` даёт `status: FAIL`), то есть локальный гейт зависит от посторонних логов;
- `module-inventory.js` читает 34 МБ на каждый вызов.

**Патч.** Добавить в `.gitignore` (рядом с `.cline`, `.cursor`, `.agent`):

```gitignore
.cline-home/
```

и в `SKIP_DIRS`/`SKIP` у `module-inventory.js`, `security-audit.js`.

### C6. Контент: четверть библиотеки недостижима маршрутизацией

`node scripts/_analysis.js`:

```json
{ "skillCount": 272, "triggerCount": 24, "personaCount": 19,
  "wiredSkillCount": 202, "orphanCount": 70, "unreachablePersonaCount": 1 }
```

70 скиллов (26 %) не подключаются ни одним триггером и существуют только за счёт `ORPHAN_ALLOWLIST` в `scripts/coverage.js` (у каждой записи есть причина «explicit invocation only»). Формально гейт зелёный, фактически обещание «load only the relevant slice» покрывает три четверти библиотеки.

Отдельная проблема — неоднозначные имена: `skills/design/frontend-design.md` (сирота) и `skills/ui/frontend-design.md` (в триггере `ui.yaml`). README (`## Frontend skills layer`) называет «frontend-design» без категории, команды `/create-page` и `/implement-figma` ссылаются на `ui/frontend-design`, а агент может загрузить любой из двух.

**Рекомендации:**

1. провести ревизию 70 сирот: подключить к триггерам, объединить с существующими или переместить в `docs/archive/`;
2. запретить совпадение basename между категориями скиллов (проверка в `coverage.js` — 10 строк);
3. в allowlist требовать срок ревизии, а не только текстовую причину.

### C7. Документация рассинхронизирована

| Место                                               | Что написано                                                    | Реальность                                 |
| --------------------------------------------------- | --------------------------------------------------------------- | ------------------------------------------ |
| `docs/testing-strategy.md` (Pre-commit Hooks)       | «Husky runs a lightweight check before every commit»            | husky удалён в 1.9.0, остался `.githooks/` |
| `docs/testing-strategy.md` (CI/CD)                  | validate → test → type-check:examples → coverage:check           | `coverage:check` в CI нет                  |
| `docs/testing-strategy.md` (Run a single test file) | `node scripts/test/run-tests.js`                                | это запуск всего набора (сейчас — ничего)  |
| `.github/workflows/validate.yml`                    | «the 237-test suite (~175 s)»                                   | тестов 0, длительность 0,3 с               |
| `NPM-SCRIPTS-AUDIT.md`, `runtime-final-audit.js`    | «237 tests / 237/237 PASS»                                      | то же                                      |
| `CHANGELOG.md` (1.9.0)                              | два раздела `### Removed` подряд                                 | markdownlint не ловит (MD024 выключен)     |
| `.gitattributes`                                    | `.husky/pre-commit text eol=lf`                                  | каталога нет                               |

**Рекомендация.** Убрать числовые утверждения о тестах из комментариев (число берётся из вывода прогона), привести `docs/testing-strategy.md` к фактическому порядку CI, объединить дубль в CHANGELOG, удалить строку про husky из `.gitattributes`.

### C8. CI проверяет только Linux

Оба workflow — `runs-on: ubuntu-latest`. При этом код содержит заметную Windows-специфику: `scripts/secure-command.js` (ComSpec, `.cmd`-шимы), `scripts/package-manager.js`, `scripts/test/windows-bare-command.test.js`, `scripts/test/run-real-copilot.ps1`. Ни одна из этих веток в CI не исполняется, поэтому регрессии вида «на Windows не запускается npm» обнаружатся только у пользователя.

**Рекомендация.** Добавить job `windows-latest` хотя бы для `npm run validate` + `node --test scripts/test/windows-bare-command.test.js` (без examples и без внешних агентов).

---

## 6. P3 — технический долг

### D1. Дублирование утилит

| Функция                     | Копий | Примеры                                               |
| --------------------------- | ----- | ----------------------------------------------------- |
| `arg(name, fallback)`       | 17    | `runtime.js`, `benchmark.js`, `route-task.js`, …        |
| `sha()` / хеширование       | 5     | `reproducibility-audit.js`, `runtime-integrity.js`, …   |
| `readJson()` / `loadJson()` | 10    | `agent-paths.js`, `dependency-intel.js`, …              |
| парсинг frontmatter         | 3     | `coverage.js`, `count.js`, `policy-index.js`            |

Для проекта с принципом «zero-dependency» разумно иметь один `scripts/lib/cli.js` (`arg`, `readJson`, `walk`, `frontmatter`) и подключать его — это ~300 строк вместо ~1200 разбросанных.

### D2. Крупные «диспетчеры»

| Файл                        | Строк |
| --------------------------- | ----- |
| `runtime.js`                | 1181  |
| `evidence.js`               | 967   |
| `validation-intel.js`       | 918   |
| `experiment.js`             | 770   |
| `install-agent.js`          | 761   |
| `agent-adapter-contract.js` | 666   |

`runtime.js` эагерно подключает около 50 модулей в первых ста строках. Замер загрузки — 19 мс, так что по производительности это не проблема, но любая ошибка в импорте (как A1 в установщике) валит весь рантайм, а не одну стадию. Ленивые `require` внутри стадий дали бы изоляцию сбоев и облегчили юнит-тесты.

### D3. «Валидаторы-агрегаторы»

`scripts/layer-audit.js` (порог 0,72 по Jaccard — при текущем корпусе не срабатывает никогда: 0 кандидатов), `scripts/hardening-audit.js` (просто прогоняет другие гейты), `scripts/architecture-audit.js` (9 обязательных файлов, 4 строковых маркера в `runtime.js` и 5 обязательных документов). Они полезны как агрегаторы, но в `config/release-gates-v1.json` выглядят как независимые проверки. Стоит либо усилить (например, проверять слои по импортам, а не только наличие файлов), либо явно описать их как агрегаторы.

### D4. Прочее

- `CHANGELOG.md` — 2527 строк в одном файле; исторические разделы можно вынести в `docs/archive/`.
- `dev.js` слушает `0.0.0.0:3000` (`server.listen(PORT)`) и раздаёт `docs/` в локальную сеть; для дев-сервера уместнее `127.0.0.1`.
- `scripts/_analysis.js` и `scripts/wrap-md-lines.js` — одноразовые инструменты, оставленные в `scripts/`; первый хотя бы описан, второй мёртв.
- `install:cline` и `install:global` — побайтно одинаковые команды; `context:detect` и `context:engine` — тоже. Либо задокументировать их как алиасы, либо убрать дубль.

---

## 7. Что сделано хорошо

Чтобы картина была честной:

- **Контракты вместо копипаста.** Реестры (`adapter-registry`, `detector-registry`, `readiness-registry`, `config-adapter-registry`) — правильная реакция на прежний FAIF-ARCH-001: новый агент добавляется дескриптором, а не правкой четырёх таблиц.
- **Безопасность исполнения.** После FAIF-SEC-001 внешние команды идут через `secure-command.js` без шелла; `security-audit` отдельно ловит `shell: true` в коде и игнорирует упоминания в комментариях.
- **Валидаторы контента.** `fmcheck`, `refscheck`, `usage-sync-check`, `coverage`, `count` действительно работают: `npm run validate` и `validate:fast` проходят, дрейф слоёв и индексов ловится.
- **Детерминизм и офлайн.** Ноль runtime-зависимостей, все гейты на встроенном Node, `npm ci` нужен только линтерам.
- **Рантайм работает.** `node scripts/runtime.js --task="…" --mode=handoff` собирает контекст, маршрут, ограничения и handoff-артефакт примерно за секунду. Дефекты выше — про тесты и установку, не про сам конвейер.
- **Честная документация аудитов.** `ARCHITECTURE-FULL-AUDIT.md` и `docs/MODULE-AUDIT.md` прямо пишут, что прочитана лишь четверть модулей, а не имитируют полноту.

---

## 8. План работ по приоритетам

| Шаг | Что                                                                                           | Оценка  | Риск    |
| --- | --------------------------------------------------------------------------------------------- | ------- | ------- |
| 1   | Вернуть `writeOwned()` и его вызов в `install-agent.js` (A1), `existsSync` в `countFiles`       | 30 мин  | низкий  |
| 2   | Guard в `architecture-audit.js`; `run-tests.js` через `node --test`; инвариант «tests > 0» (A2) | 1 ч     | низкий  |
| 3   | Включить `no-undef` и починить 32 тест-файла без импорта `spawnSync` (B2, B3)                   | 2–3 ч   | низкий  |
| 4   | Подключить `scripts/test/*.test.js` к `npm test`, разобрать 52 падения (B1)                     | 1–2 дня | средний |
| 5   | `require.main`-guard'ы в 53 скриптах, изоляция тестов от репозитория (B4, B5)                   | 1–2 дня | средний |
| 6   | Идемпотентность `detect-context` и чистка закоммиченного дубля (B6)                             | 30 мин  | низкий  |
| 7   | Починить `--orphans`/`--sync` (C1, C2), маршруты `faif` (C3), `agent:health` (C4)               | 2 ч     | низкий  |
| 8   | `.cline-home` в `.gitignore` и в списках исключений сканеров (C5)                               | 15 мин  | низкий  |
| 9   | Ревизия 70 скиллов-сирот и запрет дублирующихся basename (C6)                                   | 1–2 дня | средний |
| 10  | Синхронизация документации (C7), Windows-job в CI (C8)                                          | 2 ч     | низкий  |
| 11  | Вынос общих утилит и ленивые `require` в рантайме (D1, D2)                                      | 1–2 дня | средний |

Порядок важен: шаги 1-2 восстанавливают достоверность сигнала, шаги 3-4 делают так, чтобы следующая регрессия не прошла молча, остальное — долг.

Отдельная рекомендация: после шага 2 добавить в CI «канарейку» — шаг, который сначала проверяет, что `npm test` печатает `ℹ tests N` с `N > 0`, и только потом считает прогон успешным. Это ровно та проверка, которую 1.9.0 удалил как «мёртвую».

---

## 9. Как воспроизвести

```bash
npm ci

# A2: тестов не видно
npm test; echo "exit=$?"                        # exit=0, только JSON, ~0.3 s

# A1: пустая установка
rm -rf /tmp/hostx && mkdir /tmp/hostx && echo '{"name":"hostx","version":"1.0.0"}' > /tmp/hostx/package.json
node scripts/install-agent.js --project cline --cwd=/tmp/hostx    # ENOENT, слоёв нет

# B1: скрытый набор тестов
node --test --test-concurrency=4 scripts/test/*.test.js           # 449 tests, 52 fail

# B3: линт не видит undefined
printf 'foo();\n' > tmp-lint-probe.js && npx eslint tmp-lint-probe.js; rm tmp-lint-probe.js

# B6: неидемпотентность (на копии, чтобы не трогать рабочее дерево)
rm -rf /tmp/dc && mkdir -p /tmp/dc/context
echo '{"name":"x","engines":{"node":">=22"}}' > /tmp/dc/package.json
cp context/dependencies.md /tmp/dc/context/
node scripts/detect-context.js /tmp/dc >/dev/null && node scripts/detect-context.js /tmp/dc >/dev/null
grep -c 'Auto-detected from' /tmp/dc/context/dependencies.md   # 4 вместо 2

# C1: сирота не находится
node scripts/module-inventory.js --orphans                         # "no orphan modules"
grep -rl 'wrap-md-lines' --include='*.js' . | grep -v wrap-md-lines # (пусто)

# C3: битый маршрут CLI
node scripts/faif-cli.js init

# C4: алиас игнорирует флаг
npm run --silent agent:health | head -3
```

Все команды выполнялись в этом окружении (Node 24.15.0, Linux); выводов, полученных «по коду» без запуска, в документе нет.
