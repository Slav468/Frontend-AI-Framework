import { NextResponse } from 'next/server';

export function routeError(message = 'Internal server error') {
    return NextResponse.json({ message }, { status: 500 });
}
