// Snippet from skills/forms/validation.md — async email check with AbortController.
// Type-check target: useEffect, fetch, AbortSignal, encodeURIComponent.
import { useEffect } from 'react';

export const emailField = 'test@example.com';

const validateEmail = async (email: string, signal: AbortSignal) => {
    const res = await fetch(`/api/check-email?email=${encodeURIComponent(email)}`, { signal });
    return res.json();
};

// In component
useEffect(() => {
    const ctrl = new AbortController();
    const timeout = setTimeout(() => {
        validateEmail(emailField, ctrl.signal).then((result) => {
            void result;
        });
    }, 300);
    return () => {
        clearTimeout(timeout);
        ctrl.abort();
    };
}, [emailField]);
