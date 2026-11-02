export function mockFetch(response: unknown, status = 200) {
    vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue(
            new Response(JSON.stringify(response), {
                status,
                headers: { 'Content-Type': 'application/json' },
            }),
        ),
    );
}
