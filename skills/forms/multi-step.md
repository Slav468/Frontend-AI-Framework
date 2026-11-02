---
name: Multi-Step Forms
description: Build wizards and steppers — progress, per-step validation, state persistence, back navigation, completion — without losing user data.
tier: extended
tags:
    - forms
    - ui
---

# Multi-Step Forms

A multi-step form is a state machine. Each step is a sub-form; the whole thing is one logical form. State persists, back preserves data, progress is visible.

## When To Use

- Form exceeds ~7 fields or has conditional branches.
- User must make a decision before seeing next fields.
- Legal/compliance requires step-by-step consent.

## State Model

```ts
type Step = 'account' | 'profile' | 'billing' | 'confirm';

interface FormState {
    currentStep: Step;
    completedSteps: Set<Step>;
    data: Partial<FormData>;
    errors: Record<string, string>;
    isSubmitting: boolean;
}

const steps: Step[] = ['account', 'profile', 'billing', 'confirm'];
```

## Rules

### 1. Progress is visible and interactive

- Show step index: "Step 2 of 4".
- Clicking a completed step navigates back to it.
- Current step highlighted; future steps disabled (or clickable if skip allowed).

### 2. Per-step validation

- **Validate before advancing** — run full validation for current step's fields.
- **Don't advance on invalid** — show errors, focus first invalid field.
- **Completed steps stay valid** — don't re-validate completed steps on back/next unless data changed.

### 3. Back preserves everything

- **Going back never clears data** — user never loses typed input.
- **State is a single object** — all steps read/write to one `FormData` object.
- **No "dirty" flags per step** — one `data` object, validate subset for current step.

### 3. Persist to survive refresh

- **Save to localStorage/IndexedDB on each change** (debounced 500ms).
- **Restore on mount** — hydrate `data` and `currentStep` from storage.
- **Clear on successful submit** — remove storage after server confirms.

```ts
const STORAGE_KEY = 'form:wizard:v1';

function save(state: FormState) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function load(): FormState | null {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    } catch {
        return null;
    }
}
```

### 4. Submit is the final step

- **Review step** — show all data read-only with "Edit" links back to steps.
- **Final submit** — validate all steps, then single API call.
- **On server error** — map field errors back to their steps, navigate to first error step.

### 5. Keyboard & accessibility

- **Tab order** flows through step fields, then navigation (Back/Next/Submit).
- **Progress announced** — `aria-live="polite"` on step change.
- **Skip link** to first field of current step.

## Patterns

### Step data schema

```ts
const schema = z.object({
    account: z.object({
        email: z.string().email(),
        password: z.string().min(8),
    }),
    profile: z.object({
        name: z.string().min(2),
        avatar: z.instanceof(File).optional(),
    }),
    billing: z.object({
        plan: z.enum(['free', 'pro', 'team']),
        cardToken: z.string().optional(),
    }),
    confirm: z.object({ agreed: z.literal(true) }),
});
```

### Stepper component

```tsx
<nav aria-label='Form progress'>
    <ol>
        {steps.map((step, i) => (
            <li key={step}>
                <button
                    disabled={i > currentIndex && !completedSteps.has(steps[i])}
                    onClick={() => i <= currentIndex && goToStep(i)}
                    className={
                        currentStep === step ? 'active' : completedSteps.has(step) ? 'done' : ''
                    }
                >
                    {stepLabels[step]}
                </button>
            </li>
        ))}
    </ol>
</nav>
```

## Checkpoints

- [ ] Progress visible; completed steps clickable; current highlighted.
- [ ] Per-step validation blocks advance; errors focus first invalid field.
- [ ] Back never loses data; state is single object.
- [ ] State persists to localStorage; restored on mount.
- [ ] Review step shows all data with edit links.
- [ ] Final submit validates all; server errors map to steps.
- [ ] Keyboard navigation works; progress announced.

## Done-when

- User can complete, go back, refresh, and resume without data loss; validation per step; final submit handles server errors per step.
