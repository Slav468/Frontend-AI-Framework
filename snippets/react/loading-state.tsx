type Props = {
    isLoading: boolean;
    children: React.ReactNode;
};

export function LoadingState({ isLoading, children }: Props) {
    if (isLoading) {
        return (
            <p
                role='status'
                aria-live='polite'
            >
                Loading...
            </p>
        );
    }

    return <>{children}</>;
}
