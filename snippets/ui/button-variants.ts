export const buttonVariants = {
    primary: 'button--primary',
    secondary: 'button--secondary',
    danger: 'button--danger',
} as const;

export type ButtonVariant = keyof typeof buttonVariants;
