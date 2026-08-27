# Template: Accessible Modal

Baseline scaffold for an accessible modal/dialog (assumes a `useFocusTrap`-style helper or a headless UI library; adapt to what the project has).

## Template

```tsx
import { type ReactNode } from 'react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  titleId: string;
  title: string;
  children: ReactNode;
}

export function Modal({ isOpen, onClose, titleId, title, children }: ModalProps) {
  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className="modal"
      >
        <h2 id={titleId}>{title}</h2>
        {children}
        <button onClick={onClose} aria-label="Close">Close</button>
      </div>
    </div>
  );
}
```
