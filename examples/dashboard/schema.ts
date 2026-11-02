// Dashboard example — derived-state dashboard with client-side filtering and
// keyed metric cards. Demonstrates: derived values (not duplicated state),
// finite filter state, skeleton loading (no spinners), and the UI facing the
// user's language. Targets React 19 + TanStack Query + zod 4 (see rules/frontend/react-19.md).

import { z } from 'zod';

const orderRow = z.object({
    id: z.string().min(1),
    customer: z.string().min(1),
    status: z.enum(['open', 'shipped', 'cancelled']),
    total: z.number().nonnegative(),
    placedAt: z.iso.datetime(),
});

export const ordersResponse = z.object({ items: z.array(orderRow) });
export type OrderRow = z.infer<typeof orderRow>;
export type OrderStatus = OrderRow['status'];
