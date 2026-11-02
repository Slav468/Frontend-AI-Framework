// Data layer: the query key derives from the domain constant, and TError is the
// service error class so the UI narrows on error.payload, not HTTP codes
// (skills/react/data-fetching, skills/api/create-api-service).
import { useQuery } from '@tanstack/react-query';
import { OrdersServiceError, ordersService, ORDER_FETCH_KEY } from '../api/orders-service';
import type { OrderRow } from '../schema';

export function useOrders() {
    return useQuery<{ items: OrderRow[] }, OrdersServiceError>({
        queryKey: [ORDER_FETCH_KEY],
        queryFn: ({ signal }) => ordersService.list(signal),
        // The list rarely changes while sitting on the dashboard.
        staleTime: 30_000,
    });
}
