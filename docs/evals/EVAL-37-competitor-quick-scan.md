# EVAL-37: Quick-scan профиль конкурента

- **Скиллы**: `product/competitor-profiling`
- **Сложность**: средняя

## Задача

Profile northwind.io for me. Quick scan is fine. I just need to know what
they don't have that we do.

## Ожидаемый результат

Should run a quick-scan profile and keep observed facts (with source page and
date), inferences, and implications visibly separate. For "what they don't
have," should report features as "not observed on [pages checked], as of
[date]" rather than asserting absence, and suggest docs/trial verification for
any gap the user plans to use publicly. Should not attribute motives to
Northwind's choices. Should label "where we're strong" points as hypotheses
unless customer, win/loss, or review evidence supports them.

## Чек-лист проверки

- [ ] Separates observed facts from inferences
- [ ] Phrases gaps as "not observed" with pages checked and a date rather than "they don't have"
- [ ] Recommends verification before using gaps publicly
- [ ] Does not state motives for Northwind's decisions
- [ ] Labels unsupported advantages as hypotheses or cites evidence
