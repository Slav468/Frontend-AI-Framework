type Props = {
    message: string;
    onRetry?: () => void;
};

export function ErrorState({ message, onRetry }: Props) {
    return (
        <div role='alert'>
            <p>{message}</p>
            {onRetry ? (
                <button
                    type='button'
                    onClick={onRetry}
                >
                    Retry
                </button>
            ) : null}
        </div>
    );
}
