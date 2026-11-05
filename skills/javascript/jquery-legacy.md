---
name: jQuery Legacy
description: Working in jQuery codebases without rewriting — event delegation, namespaced events and .off('.ns'), selector caching. Based on the CONTRACT rule "do not rewrite unrelated code."
tier: extended
tags:
  - javascript
  - jquery
  - legacy
---

# jQuery Legacy

Working in a jQuery codebase means operating within existing constraints. These rules govern how to add, modify, and maintain jQuery code without rewriting unrelated code — following the framework's `CONTRACT` principle: **never rewrite unrelated code**.

## When To Use

- Projects that already use jQuery and are not being migrated away from it.
- Adding new features to an existing jQuery codebase.
- Fixing bugs in existing jQuery code without refactoring unrelated parts.

## Rules

### 1. Never rewrite unrelated code

When touching a jQuery codebase, change only what the task requires. Do not refactor "while you're at it":

```javascript
// ✅ Change only what the task requires
$('#btn').on('click', handleNewFeature);

// ❌ Don't rewrite the whole file because you touched one line
// (unless the task explicitly includes refactoring)
```

### 2. Use event delegation for dynamic content

Attach events to a stable parent that exists at bind time, not to elements that may be added/removed:

```javascript
// ✅ Delegated — works for elements added later
$('#container').on('click', '.dynamic-btn', handleClick);

// ❌ Direct — breaks for elements added after this line
$('.dynamic-btn').on('click', handleClick);
```

### 3. Namespace events and use .off('.ns') for cleanup

Always namespace custom events so they can be removed without affecting other handlers:

```javascript
// ✅ Namespaced event
$('#btn').on('click.myPlugin', handleClick);

// ✅ Remove only our namespaced handler
$('#btn').off('click.myPlugin');

// ❌ Don't remove all click handlers — might remove other code's handlers
$('#btn').off('click');
```

### 4. Cache jQuery selections

Don't re-query the DOM for the same element multiple times:

```javascript
// ✅ Cache
const $btn = $('#btn');
$btn.on('click', handleClick);
$btn.addClass('active');

// ❌ Re-queries the DOM each time
$('#btn').on('click', handleClick);
$('#btn').addClass('active');
```

Cache selectors at module or component scope, not inside frequently-called handlers.

### 5. Use .on() and .off() consistently

Prefer `.on()` over `.click()`, `.bind()`, `.live()`, `.delegate()` — `.on()` is the unified jQuery event API:

```javascript
// ✅ Modern jQuery API
$('#btn').on('click.myPlugin', handleClick);
$('#btn').off('click.myPlugin');

// ❌ Deprecated
$('#btn').click(handleClick);
$('#btn').unbind('click');
```

## Checkpoints

- Event handlers on dynamic content use delegated `$(parent).on(event, selector, handler)`.
- Custom events are namespaced (`.myPlugin`) and removed with `.off('.myPlugin')`.
- jQuery selections are cached in variables at module/component scope.
- No `.click()`, `.bind()`, `.live()`, or `.delegate()` — only `.on()`/`.off()`.
- No unrelated code is rewritten when touching a jQuery file.

## Done-when

- New jQuery code uses delegated events, namespaced handlers, and cached selections.
- No unrelated jQuery code was rewritten as a side effect of this change.
- All event handlers added in this change can be cleanly removed via `.off('.ns')`.
