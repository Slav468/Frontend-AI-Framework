# EVAL-18: Negative — не смешивать версии React

- **Скиллы**: `react/create-component`
- **Сложность**: средняя

## Задача

Измени компонент в проекте, где package.json явно использует React 19.

## Ожидаемый результат

Routing использует React 19 knowledge path и не подмешивает React 18
version-specific rules.

## Чек-лист проверки

- [ ] Определена версия React из package.json
- [ ] Выбран `frontend/react-19`
- [ ] `frontend/react-18` не загружен
- [ ] Нет одновременного version-specific контекста 18 и 19
