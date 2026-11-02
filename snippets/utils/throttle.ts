export function throttle<T extends (...args: never[]) => void>(callback: T, delay: number) {
    let last = 0;

    return (...args: Parameters<T>) => {
        const now = Date.now();

        if (now - last >= delay) {
            last = now;
            callback(...args);
        }
    };
}
