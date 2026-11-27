# EVAL-38: A/B-тест заголовка главной страницы

- **Скиллы**: `marketing/ab-testing`
- **Сложность**: средняя

## Задача

I want to A/B test our homepage headline. We currently say "The All-in-One
Project Management Tool" and want to test something benefit-focused. We get
about 15,000 visitors/month and our current signup rate is 3.2%.

## Ожидаемый результат

Should check for product marketing context first. Should build a proper
hypothesis using the framework: "Because [observation], we believe [change]
will cause [outcome], which we'll measure by [metric]." Should identify this
as an A/B test (two variants). Should calculate or reference sample size
needs based on 15,000 monthly visitors and 3.2% baseline. Should define
primary metric (signup rate), secondary metrics, and guardrail metrics.
Should warn about the peeking problem and recommend a fixed test duration.
Should provide the test plan in the structured output format.

## Чек-лист проверки

- [ ] Checks for product marketing context
- [ ] Uses the hypothesis framework with observation, belief, outcome, and metric
- [ ] Identifies as A/B test type
- [ ] Addresses sample size calculation based on traffic and baseline rate
- [ ] Defines primary metric (signup rate)
- [ ] Defines secondary and guardrail metrics
- [ ] Warns about the peeking problem
- [ ] Provides structured test plan output
