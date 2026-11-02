import type { FC } from 'react';

// Status badge shown next to a product title.
// B1: this renders a bare span with no test hook and ignores its variant.
export const Badge: FC<{ label: string; variant: 'info' | 'success' | 'warning' }> = ({
    label,
}) => {
    return <span className='badge'>{label}</span>;
};
