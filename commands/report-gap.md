# /report-gap

Зафиксировать пробел в фреймворке: случай, когда ни один скилл/правило/workflow не покрыл задачу. Это команда для **честного** самоанализа — не для жалоб на проект, а для
улучшения базы знаний.

Целевой лог зависит от окружения:

- **в установленном хосте** (спроектированный случай): запись уходит в локальный feedback-store `.faif/feedback/<type>/` и позже экспортируется в фреймворк;
- **в репозитории FAIF**: классический лог `docs/gaps.md`.

## Behavior

1. Спросите себя: задача была выполнена **без** подходящего скилла/правила? Если да — запишите пробел:

    ```bash
    npm run report-gap
    ```

    Неинтерактивно (в хосте или в репозитории FAIF):

    ```bash
    report-gap --add "<задача>" "<чего не хватало>" "<контекст>" "<ожидание>"
    ```

    Дополнительные флаги хост-режима: `--type=gap|lesson|incident`, `--component=..`, `--severity=low|medium|high|critical`, `--impact=..`, `--source=..`.

2. Поля записи (JSON-схема хост-сторы): **id** (`GAP-YYYYMMDD-NNN`), **createdAt**, **source**, **project**, **type**, **severity**, **component**, **problem** (задача),
   **evidence** (чего не хватало + контекст), **impact**, **proposedResolution** (ожидание), **status**.

3. Если пробел уже зафиксирован — не плодите дубликаты: найдите через `report-gap --list` и закройте `report-gap --resolve <id>`.

4. Периодически просматривайте локальные записи: `report-gap --list`. Открытые записи — кандидаты на новые скиллы/триггеры.

5. Экспорт в фреймворк (human-in-the-loop: автоматически фреймворк не меняется):

    ```bash
    faif feedback export
    # или: node <adapter>/runtime/scripts/feedback-command.js export
    ```

Экспорт идемпотентен по id. Цель (`feedback/inbox/`) берётся из `FAIF_HOME` или из `.faif/config/feedback.json` (записывает установщик). Без настроенной цели — статус
`DEFERRED`, записи остаются локально, повторный экспорт возможен позже.

## Resources

- Хост-стор: `.faif/feedback/{gaps,lessons,incidents}/` (JSON по одной записи на файл)
- Инбокс фреймворка: `feedback/inbox/` → human review → улучшение
- Обработка инбокса: `/triage-feedback`
- Скрипты: `scripts/report-gap.js` (`--add`, `--list`, `--resolve`), `scripts/feedback-store.js`, `scripts/feedback-command.js` (`list`, `triage`, `resolve`, `export`)
- Режимы: в репозитории FAIF `--add/--list/--resolve` пишут в `docs/gaps.md` (прежнее поведение)
- Политика: `policies/behavior/verification-before-completion.md`

## Done-when

- [ ] Пробел создан: хост — JSON во `.faif/feedback/gaps/` со всеми полями схемы; репо FAIF — секция в `docs/gaps.md`
- [ ] Дубликаты не созданы: похожие записи сначала просмотрены через `--list`
- [ ] Запись экспортирована в инбокс фреймворка: `node scripts/feedback-command.js export`
- [ ] Запись либо `open` (требует улучшения), либо `resolved` (пробел уже закрыт)
- [ ] Хост: при готовности выполнен `feedback export` (статус `DEFERRED` допустим — это не потеря данных)
