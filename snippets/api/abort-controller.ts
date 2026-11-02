const controller = new AbortController();

fetch('/api/resource', {
    signal: controller.signal,
});

// controller.abort();
