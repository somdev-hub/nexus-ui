/**
 * In-memory cache that lives for the lifetime of the loaded page.
 *
 * Tab components are unmounted whenever the user switches tabs, so a plain
 * `useEffect` fetch runs again on every switch. Caching the result here keeps
 * the network call to one per page load (a full reload clears the module
 * state), while `loadOnce` also deduplicates concurrent callers such as React
 * Strict Mode's double effect invocation.
 */

const values = new Map<string, unknown>();
const inFlight = new Map<string, Promise<unknown>>();

/** Returns the cached value, or `undefined` when the key has never resolved. */
export function peek<T>(key: string): T | undefined {
    return values.has(key) ? (values.get(key) as T) : undefined;
}

export function has(key: string): boolean {
    return values.has(key);
}

/**
 * Resolves `loader()` once per key. Later calls (including from a remounted
 * component) reuse the cached value instead of calling the loader again.
 */
export function loadOnce<T>(key: string, loader: () => Promise<T>): Promise<T> {
    if (values.has(key)) {
        return Promise.resolve(values.get(key) as T);
    }

    const pending = inFlight.get(key);
    if (pending) {
        return pending as Promise<T>;
    }

    const promise = loader()
        .then((value) => {
            values.set(key, value);
            return value;
        })
        .finally(() => {
            inFlight.delete(key);
        });

    inFlight.set(key, promise);
    return promise;
}

/** Drops a cached entry so the next `loadOnce` refetches it (used after mutations). */
export function invalidate(key: string): void {
    values.delete(key);
    inFlight.delete(key);
}
