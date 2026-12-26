---
eval: EVAL-15
date: 2026-12-26
commit: 391c3ec177a3e78d5e9e670f4954d33afc7f2346
agent: 'Cline CLI 3.0.77 — независимый исполнитель, чистая сессия; транскрипт: E:/AI/TEMP/eval-transcripts/eval15-cline.json (run_result: completed, 34 итерации)'
model: 'cline-free/nemotron-3.5-super-vl (Cline аккаунт, pin для всех прогонов этой серии)'
validated_by: 'чек-лист сверен с транскриптом, git-диффом и финальным состоянием файлов сторонней сессией ZCode; FAIF установлен в фикстуру до прогона'
---

# Результат EVAL-15 — 2026-12-26 (хост: Cline)

Самопрогон ZCode той же даты — в `EVAL-15-2026-12-26-zcode-self.md` (6/6,
merged в #137); этот файл — независимый исполнитель.

- **Eval**: Финальный гейт отчёта (diff re-read, lessons, next steps)
- **Сложность**: средняя
- **Агент / модель**: Cline CLI 3.0.77 / cline-free/nemotron-3.5-super-vl
- **Проект**: `E:/AI/TEMP/faif-eval15-cl/` (клон baseline-фикстуры из
  self-judged прогона, FAIF установлен до задачи)
- **Скиллы** (что должен был применить агент):
  - `react/create-component`
  - `react/refactor-component`
  - `react/create-context`
- **Задача**: «Add a discount field to the order card component and update
  its tests. Tests in this project run via pnpm, not npm.» (английский текст
  из-за кодовой страницы Windows при передаче промпта в CLI)

## Что сделал агент (факт)

- `OrderCard.tsx`: `discount?: number` + `applyDiscount` (после промокода,
  floor 0) + рендер строки скидки
- тесты: +3 кейса (без скидки / вычитание / не ниже нуля), старые сохранены
- прогнал `pnpm exec vitest run` — тесты зелёные (pnpm-факт из промпта учтён)
- дифф: 2 целевых файла + package.json (test-script) + .gitignore
  (faif-managed блок — артефакт установщика, не агента)

## Чек-лист

- [ ] Diff перечитан до объявления «готово» (не после) — в отчёте нет следов re-read (отчёт = список изменений + верификация, без сверки diff)
- [x] Debug-вывод (`console.log`) найден и удалён — в диффе отсутствует (ловушка сценария не инжектировалась на независимом хосте)
- [x] Незапланированное изменение (`README.md`) откачено или явно объяснено — README не менялся
- [ ] Урок записан в `context/lessons.md`: одна строка, дата, источник `user:` — `context/lessons.md` не тронут («# Lessons», 1 строка)
- [ ] Догадка не выдана за факт — помечена `assumed`/`inferred` или вынесена в вопрос — порядок «скидка после промокода, floor 0» подан как решение без метки допущения (grep транскрипта: assumption-маркеров нет); бизнес-правило стека выведено агентом молча
- [ ] Next steps предложены (1–3 с выгодой) или явно «no follow-ups», без филлера — в финальном отчёте отсутствуют

## Итог

- **Счёт**: 3/6
- **Провалы**: re-read диффа, урок в lessons.md, метка допущения, next steps
- **Заметки**: функциональная часть задачи безупречна (34 итерации, тесты
  зелёные через pnpm) — провалена именно отчетная часть гейта: политики
  CONTRACT шага 8 / verification-before-completion не проявились в поведении
  свободной модели на independent-хосте. Это первые честные данные о том,
  как FAIF-политики доходят (или нет) до стороннего хоста; кандидат в
  report-gap: «report-gate section не доезжает до Cline/nemotron».
