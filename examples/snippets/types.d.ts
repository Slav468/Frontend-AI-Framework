// Placeholder types used by documentation snippets in rules/ and skills/.
// These mirror the shape of real domain types from examples/*/schema.ts so
// snippets can be type-checked in isolation via examples/tsconfig.json.

export type Item = {
    id: string;
    title: string;
    createdAt: string;
};

export type Theme = {
    mode: 'light' | 'dark';
    primary: string;
    accent: string;
};

export type User = {
    id: string;
    email: string;
    role: 'user' | 'admin';
};

export type InputProps = {
    className?: string;
    disabled?: boolean;
    onChange?: (value: string) => void;
};

export type ThemeContextValue = {
    theme: Theme;
    setTheme: (theme: Theme) => void;
};

export type LoginInput = {
    email: string;
    password: string;
};

export type Post = {
    id: string;
    title: string;
    body: string;
    status: 'draft' | 'published' | 'archived';
    authorId: string;
    createdAt: string;
};

export type FieldError = { field: string; message: string };

export type ServerError = {
    fieldErrors?: Record<string, string>;
    formError?: string;
    message: string;
};
