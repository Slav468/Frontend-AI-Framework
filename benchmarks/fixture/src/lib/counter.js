// Counter state for the storefront filter bar.
'use strict';

function createCounter(start) {
    let value = Number.isFinite(start) ? start : 0;
    return {
        increment() {
            value += 1;
            return value;
        },
        // BUG (seeded): this can walk past zero.
        decrement() {
            value -= 1;
            return value;
        },
        value() {
            return value;
        },
    };
}

module.exports = { createCounter };
