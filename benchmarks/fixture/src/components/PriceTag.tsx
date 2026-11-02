import type { FC } from 'react';

// Price shown on a product card.
// B3: this formats inline instead of using the shared helper.
export const PriceTag: FC<{ amount: number }> = ({ amount }) => {
    return <span className='price'>${amount}</span>;
};
