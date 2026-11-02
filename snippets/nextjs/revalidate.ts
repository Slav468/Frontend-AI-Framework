import { revalidatePath } from 'next/cache';

export function refreshResource() {
    revalidatePath('/resource');
}
