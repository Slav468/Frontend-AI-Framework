import { type ReactNode } from 'react';

interface AppLayoutProps {
    children: ReactNode;
    nav: ReactNode;
    footer?: ReactNode;
}

export function AppLayout({ children, nav, footer }: AppLayoutProps) {
    return (
        <div className='app-layout'>
            <header>
                <nav aria-label='Main navigation'>{nav}</nav>
            </header>
            <main id='main-content'>{children}</main>
            {footer && <footer>{footer}</footer>}
        </div>
    );
}
