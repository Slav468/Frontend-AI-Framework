import { createContext, useContext, type ReactNode } from 'react';

interface ThemeContextValue {
    theme: 'light' | 'dark';
    setTheme: (theme: 'light' | 'dark') => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function useThemeContext(): ThemeContextValue {
    const ctx = useContext(ThemeContext);
    if (!ctx) {
        throw new Error('useThemeContext must be used within a ThemeProvider');
    }
    return ctx;
}

export { ThemeContext };
export type { ThemeContextValue };
