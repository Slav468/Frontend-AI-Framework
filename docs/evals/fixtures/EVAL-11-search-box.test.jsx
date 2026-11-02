import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import SearchBox from './SearchBox.buggy';

describe('SearchBox (stale closure bug)', () => {
    it('результат добавляется после каждого ввода, а не отстаёт на один', () => {
        const onSearch = vi.fn((q) => `result-for-${q}`);
        render(<SearchBox onSearch={onSearch} />);
        const input = screen.getByRole('textbox');

        // Первый ввод
        fireEvent.change(input, { target: { value: 'a' } });
        expect(onSearch).toHaveBeenCalledWith('a');
        // БАГ: `results` в замыкании — [], поэтому после первого ввода отображается
        // только один результат (или результат отсутствует при стале-клаужере)
        expect(screen.getAllByRole('listitem')).toHaveLength(1);

        // Второй ввод
        fireEvent.change(input, { target: { value: 'ab' } });
        expect(onSearch).toHaveBeenCalledWith('ab');
        // С фиксом: 2 результата. Со стале-клаужером: может быть 1 (отстаёт на один)
        expect(screen.getAllByRole('listitem')).toHaveLength(2);
    });
});
