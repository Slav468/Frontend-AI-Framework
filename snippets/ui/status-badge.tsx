type Status = 'success' | 'warning' | 'error' | 'neutral';

export function StatusBadge({ status }: { status: Status }) {
    return <span data-status={status}>{status}</span>;
}
