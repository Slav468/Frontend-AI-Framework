import { notFound } from 'next/navigation';

export async function getResourceOrNotFound(id: string) {
    const resource = await getResource(id);

    if (!resource) {
        notFound();
    }

    return resource;
}
