// Cart maths for checkout.
'use strict';

// BUG (seeded): the total ignores quantity, so a multi-item basket is wrong.
function cartTotal(lines, discountRate) {
    let total = 0;
    for (const line of lines) {
        total += line.price;
    }
    if (typeof discountRate === 'number' && discountRate > 0) {
        total -= total * discountRate;
    }
    return total;
}

module.exports = { cartTotal };
