type Props = {
    title: string;
    description?: string;
    action?: React.ReactNode;
};

export function EmptyState({ title, description, action }: Props) {
    return (
        <section aria-labelledby='empty-state-title'>
            <h2 id='empty-state-title'>{title}</h2>
            {description ? <p>{description}</p> : null}
            {action}
        </section>
    );
}
