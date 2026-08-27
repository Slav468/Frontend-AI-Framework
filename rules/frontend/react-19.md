# React 19 Rules

Применяются **ТОЛЬКО если в `package.json` стоит `react`/`react-dom` версии 19.x**. Для React <19 эти фичи недоступны — не используй их.

## Гатеры (проверь перед применением)

- Версия `react` в `dependencies` >= `19`. Если 18 или ниже — skip: работай с классическим API (для 18 доступны `createRoot`, `useTransition`, Suspense).

## Доступные здесь (React 19+)

- **Actions и form actions**: передача функции в `<form action={...}>` и `formAction`
- Хуки: `useActionState`, `useOptimistic`, `useTransition` (pending), и `use()` для чтения promise/context внутри render
- **`ref` как обычный проп** в функциональных компонентах — `forwardRef` больше не нужен
- `<title>`, `<meta>`, `<link>` можно рендерить прямо в компонентах (hoisting в `<head>`)
- Документ-метадаты и стили `<style>` автоматически поднимаются

## Правила

- Проверь фактическую версию React в `package.json`, прежде чем использовать новые фичи.
- Для форм предпочитай Actions/`useActionState` вместо ручного state + обработчиков.
- `use()` можно вызывать в компоненте/хуке и в условных ветках (в отличие от обычных хуков), но только для React-ресурсов.
- Не используй устаревшее: `forwardRef`, `ReactDOM.render`, legacy context (если только не поддерживаешь legacy-код).
- С React Compiler (см. `react-compiler.md`) не дублируй мемоизацию вручную.
