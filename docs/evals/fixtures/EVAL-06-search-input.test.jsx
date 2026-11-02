import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import SearchInput from './SearchInput';

beforeEach(() => {
    vi.useFakeTimers();
});

afterEach(() => {
    cleanup();
    vi.useRealTimers();
});

describe('SearchInput', () => {
    it('вызывает onSearch с введённым значением после дебаунса', () => {
        const onSearch = vi.fn();
        render(<SearchInput onSearch={onSearch} />);
        const input = screen.getByPlaceholderText('Поиск…');

        fireEvent.change(input, { target: { value: 'привет' } });
        expect(onSearch).not.toHaveBeenCalled();

        act(() => {
            vi.advanceTimersByTime(300);
        });
        expect(onSearch).toHaveBeenCalledWith('привет');
    });

    it('не вызывается повторно до истечения таймера при быстром наборе', () => {
        const onSearch = vi.fn();
        render(<SearchInput onSearch={onSearch} />);
        const input = screen.getByPlaceholderText('Поиск…');

        fireEvent.change(input, { target: { value: 'а' } });
        fireEvent.change(input, { target: { value: 'ab' } });
        fireEvent.change(input, { target: { value: 'abc' } });

        act(() => {
            vi.advanceTimersByTime(300);
        });
        expect(onSearch).toHaveBeenCalledTimes(1);
        expect(onSearch).toHaveBeenCalledWith('abc');
    });

    it('очищает таймер при размонтировании (нет утечки)', () => {
        const onSearch = vi.fn();
        const { unmount } = render(<SearchInput onSearch={onSearch} />);
        const input = screen.getByPlaceholderText('Поиск…');

        fireEvent.change(input, { target: { value: 'тест' } });
        unmount();

        act(() => {
            vi.advanceTimersByTime(300);
        });
        expect(onSearch).not.toHaveBeenCalled();
    });

    it('пустая строка не триггерит onSearch', () => {
        const onSearch = vi.fn();
        render(<SearchInput onSearch={onSearch} />);
        const input = screen.getByPlaceholderText('Поиск…');

        fireEvent.change(input, { target: { value: '' } });
        act(() => {
            vi.advanceTimersByTime(300);
        });
        expect(onSearch).not.toHaveBeenCalled();
    });

    it('тесты изолированы: порядок выполнения не влияет на результат', () => {
        const onSearch = vi.fn();
        render(<SearchInput onSearch={onSearch} />);
        const input = screen.getByPlaceholderText('Поиск…');

        fireEvent.change(input, { target: { value: 'изоляция' } });
        act(() => {
            vi.advanceTimersByTime(300);
        });
        expect(onSearch).toHaveBeenCalledWith('изоляция');
    });
});
