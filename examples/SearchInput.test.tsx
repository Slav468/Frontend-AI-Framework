import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { SearchInput } from './SearchInput';

// Test the component through user behavior (render -> type -> assert onSearch),
// using fake timers for the debounce (fireEvent.change to avoid userEvent's
// real-timer interactions with vi.useFakeTimers), and verifying the timer is
// cleared on unmount.

function type(input: HTMLInputElement, value: string) {
    fireEvent.change(input, { target: { value } });
}

describe('SearchInput', () => {
    afterEach(() => {
        cleanup();
        vi.useRealTimers();
    });

    it('calls onSearch with the typed value after the debounce pause', () => {
        vi.useFakeTimers();
        const onSearch = vi.fn();
        render(<SearchInput onSearch={onSearch} />);

        const input = screen.getByRole('searchbox') as HTMLInputElement;
        type(input, 'abcd');

        // debounce not yet fired after 200ms
        vi.advanceTimersByTime(200);
        expect(onSearch).not.toHaveBeenCalled();

        vi.advanceTimersByTime(150); // total > 300ms
        expect(onSearch).toHaveBeenCalledTimes(1);
        expect(onSearch).toHaveBeenLastCalledWith('abcd');
    });

    it('does NOT call onSearch for an empty value after the pause', () => {
        vi.useFakeTimers();
        const onSearch = vi.fn();
        render(<SearchInput onSearch={onSearch} />);

        type(screen.getByRole('searchbox') as HTMLInputElement, '   ');
        vi.advanceTimersByTime(400);
        expect(onSearch).not.toHaveBeenCalled();
    });

    it('debounces rapid typing: only the last value fires', () => {
        vi.useFakeTimers();
        const onSearch = vi.fn();
        render(<SearchInput onSearch={onSearch} />);

        const input = screen.getByRole('searchbox') as HTMLInputElement;
        // Emulate typing character-by-character so the input value accumulates.
        for (const ch of 'abcde') fireEvent.change(input, { target: { value: input.value + ch } });
        vi.advanceTimersByTime(50);
        for (const ch of 'fghi') fireEvent.change(input, { target: { value: input.value + ch } });
        vi.advanceTimersByTime(400); // now it may fire once, with the final value
        expect(onSearch).toHaveBeenCalledTimes(1);
        expect(onSearch).toHaveBeenLastCalledWith('abcdefghi');
    });

    it('clears the pending timer on unmount (no onSearch after cleanup)', () => {
        vi.useFakeTimers();
        const onSearch = vi.fn();
        render(<SearchInput onSearch={onSearch} />);

        type(screen.getByRole('searchbox'), 'abc');
        cleanup(); // unmount before debounce elapses

        vi.advanceTimersByTime(1000);
        expect(onSearch).not.toHaveBeenCalled();
    });
});
