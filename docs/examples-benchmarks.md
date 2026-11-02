# Examples benchmarks

Конвенции сбора raw-данных для примеров (инкрементальных задач) и для
сравнения `baseline` vs `FAIF` на примерах.

Этот документ описывает формат и логирование — он не утверждает результатов.
Результаты появляются только там, где их сгенерировал harness:

- `scripts/benchmark-matrix.js` — изолированные прогоны;
- `benchmarks/agents.example.json` — конфигурация агентов для матрицы;
- `docs/BENCHMARKING.md` — общая модель сравнения baseline/FAIF.

---

## 1. Что записывается (raw-sample)

Каждый прогон создаёт файл `docs/examples/benchmarks/results/<run-id>-<YYYY-MM-DD>.json`.
Полный raw-образец:

```json
{
    "runId": "EVAL-01-2026-10-12-001",
    "date": "2026-10-12",
    "agent": "<заполнить>",
    "model": "<заполнить>",
    "agentCommand": "<команда агента>",
    "projectDir": "/tmp/gf-<run-id>",
    "profile": "lite|full",
    "baseline": {
        "verification": "PASS|FAIL",
        "attempts": 1,
        "changedFiles": 3,
        "riskImpact": "LOW|MEDIUM|HIGH",
        "contextTokens": 1234,
        "durationMs": 45678
    },
    "faif": {
        "verification": "PASS|FAIL",
        "attempts": 2,
        "changedFiles": 3,
        "riskImpact": "LOW|MEDIUM|HIGH",
        "contextTokens": 1234,
        "durationMs": 40000
    },
    "comparison": {
        "verificationDelta": 0,
        "attemptsDelta": 1,
        "changedFilesDelta": 0,
        "contextTokensDelta": 0
    },
    "artifacts": ["src/button.ts", "docs/...", "..."]
}
```

Поля:

- `runId` — Уникальный идентификатор запуска.
- `agent` / `model` — Агент и модель — только заполненные значения, иначе отчёт не проверяется.
- `agentCommand` — Точная команда, которая выполнила задачу.
- `projectDir` — Изолированная копия проекта, в которой запускался прогон.
- `baseline` / `faif` — Измерения для базового режима и режима с FAIF.
- `comparison` — Разница faif − baseline по каждому измерению.
- `artifacts` — Файлы, которые агент изменил в этом прогоне.

---

## 2. Логирование

- **raw-sample** — `docs/examples/benchmarks/results/<run-id>-<date>.json`.
  Необходимо сохранять без фильтрации; это источник всех отчётов.
- **отчёт** — `docs/examples/benchmarks/report-<run-id>.md` — читаемый
  сводный отчёт, генерируется из raw-sample (не вручную).
- **обзор** — `docs/examples/benchmarks/README.md` (если требуется для
  пользователя): только итоговые цифры и ссылки на raw-образцы.

---

## 3. Прогон с реальным агентом (P1.2b)

Прогон на реальных командых — внешняя зависимость фреймворка. Он делается
только после предварительной проверки:

- **1. Подготовка окружения** — Задать переменные окружения: `AGENTS` (список доступных агентов), `FAIF_HOST_AGENT_COMMAND` (команда хоста),
  `CLINE_HOME`/аналоги для каждого агента.
- **2. Preflight** — Прогон `node scripts/agent-preflight.js` — гарантирует, что команда доступна и совместима.
- **3. Запуск матрицы** — `node scripts/benchmark-matrix.js` — каждый прогон в изолированной директории.
- **4. Сохранение raw-образцов** — Каждый запуск пишет `<run-id>-<date>.json` в `docs/examples/benchmarks/results/`.
- **5. Сбор отчётов** — `report-<run-id>.md` из raw-sample; близко к дате не истекший набор → `docs/examples/benchmarks/README.md`.

Требования к сырым данным:

- не компилировать в субъективную оценку качества;
- сравнивать только по измерениям (`verification`, `attempts`, `changedFiles`,
  `contextTokens`, `durationMs`);
- при провале любого шага прогон отмечается `FAIL` и не выставляется в
  `report-*.md` без пометки `[UNVERIFIED]`.

---

## 4. Что нельзя считать результатом

- сравнение по единственному числу (например, `durationMs`) без разборчивости
  по шагам;
- использование отчётов из разных машин/моделей без явной приписки;
- заявление о преимуществе FAIF до выполнения P1.2b — фреймворк ограничивается
  эталонными data-схемами и инструментарием.
