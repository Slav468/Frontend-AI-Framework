import { useEffect, useRef, type ReactNode } from 'react';

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    titleId: string;
    title: string;
    children: ReactNode;
}

export function Modal({ isOpen, onClose, titleId, title, children }: ModalProps) {
    const dialogRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!isOpen) return;

        function handleKeyDown(e: KeyboardEvent) {
            if (e.key === 'Escape') onClose();
        }
        document.addEventListener('keydown', handleKeyDown);
        document.body.style.overflow = 'hidden';

        dialogRef.current?.focus();

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = '';
        };
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return (
        <div
            className='modal-backdrop'
            onClick={onClose}
        >
            <div
                ref={dialogRef}
                role='dialog'
                aria-modal='true'
                aria-labelledby={titleId}
                tabIndex={-1}
                onClick={(e) => e.stopPropagation()}
                className='modal'
            >
                <h2 id={titleId}>{title}</h2>
                {children}
                <button
                    onClick={onClose}
                    aria-label='Close dialog'
                >
                    Close
                </button>
            </div>
        </div>
    );
}
