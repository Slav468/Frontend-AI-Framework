import { useState } from 'react';

// Валидатор вынесен из view-слоя
export interface ValidationErrors {
    name?: string;
    email?: string;
    message?: string;
}

export function validateForm(name: string, email: string, message: string): ValidationErrors {
    const errors: ValidationErrors = {};
    if (!name.trim()) errors.name = 'Имя не может быть пустым';
    if (!email.trim()) errors.email = 'Email не может быть пустым';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Неверный формат email';
    if (!message.trim()) errors.message = 'Сообщение не может быть пустым';
    else if (message.length > 500) errors.message = 'Сообщение не более 500 символов';
    return errors;

    return Object.keys(errors).length ? errors : {};
}

export type FormStatus = 'idle' | 'submitting' | 'success' | 'error';

export interface MessageFormProps {
    onSubmit?: (data: { name: string; email: string; message: string }) => Promise<void>;
}

export function MessageForm({ onSubmit }: MessageFormProps) {
    const [form, setForm] = useState({ name: '', email: '', message: '' });
    const [status, setStatus] = useState<FormStatus>('idle');
    const [errors, setErrors] = useState<ValidationErrors>({});
    const [serverError, setServerError] = useState<string | null>(null);

    const handleChange =
        (field: keyof typeof form) =>
        (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
            setForm((prev) => ({ ...prev, [field]: e.target.value }));
            // Очищаем ошибку поля при вводе
            if (errors[field])
                setErrors((prev) => {
                    const next = { ...prev };
                    delete next[field];
                    return next;
                });
        };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const validationErrors = validateForm(form.name, form.email, form.message);
        if (Object.keys(validationErrors).length > 0) {
            setErrors(validationErrors);
            return;
        }

        // Эмуляция серверной ошибки для email, содержащего "fail"
        if (form.email.includes('fail')) {
            setStatus('error');
            setServerError('Серверная ошибка: попробуйте другой email');
            return;
        }

        setStatus('submitting');
        setServerError(null);
        try {
            await onSubmit?.({ name: form.name, email: form.email, message: form.message });
            setStatus('success');
            setForm({ name: '', email: '', message: '' });
            setErrors({});
        } catch {
            setStatus('error');
            setServerError('Ошибка отправки');
        }
    };

    return (
        <form
            onSubmit={handleSubmit}
            noValidate
        >
            <div>
                <label htmlFor='name-field'>Имя</label>
                <input
                    id='name-field'
                    name='name'
                    value={form.name}
                    onChange={handleChange('name')}
                    aria-describedby={errors.name ? 'name-error' : undefined}
                />
                {errors.name && (
                    <span
                        id='name-error'
                        role='alert'
                        className='error-text'
                    >
                        {errors.name}
                    </span>
                )}
            </div>

            <div>
                <label htmlFor='email-field'>Email</label>
                <input
                    id='email-field'
                    name='email'
                    type='email'
                    value={form.email}
                    onChange={handleChange('email')}
                    aria-describedby={errors.email ? 'email-error' : undefined}
                />
                {errors.email && (
                    <span
                        id='email-error'
                        role='alert'
                        className='error-text'
                    >
                        {errors.email}
                    </span>
                )}
                {serverError && (
                    <span
                        role='alert'
                        className='server-error'
                    >
                        {serverError}
                    </span>
                )}
            </div>

            <div>
                <label htmlFor='message-field'>Сообщение</label>
                <textarea
                    id='message-field'
                    name='message'
                    value={form.message}
                    onChange={handleChange('message')}
                    aria-describedby={errors.message ? 'message-error' : undefined}
                />
                {errors.message && (
                    <span
                        id='message-error'
                        role='alert'
                        className='error-text'
                    >
                        {errors.message}
                    </span>
                )}
            </div>

            <button
                type='submit'
                disabled={status === 'submitting' || status === 'success'}
            >
                {status === 'submitting'
                    ? 'Отправка…'
                    : status === 'success'
                      ? 'Отправлено ✓'
                      : 'Отправить'}
            </button>

            {status === 'success' && <p role='status'>Сообщение отправлено успешно</p>}
        </form>
    );
}
