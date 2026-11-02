export type AsyncState<T> =
    | { status: 'idle' }
    | { status: 'loading' }
    | { status: 'success'; data: T }
    | { status: 'error'; message: string };

export function AsyncStateView<T>({
    state,
    render,
}: {
    state: AsyncState<T>;
    render: (data: T) => React.ReactNode;
}) {
    if (state.status === 'loading') return <p role='status'>Loading...</p>;
    if (state.status === 'error') return <p role='alert'>{state.message}</p>;
    if (state.status === 'success') return <>{render(state.data)}</>;
    return null;
}
