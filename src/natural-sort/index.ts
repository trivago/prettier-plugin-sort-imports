import naturalSort from 'javascript-natural-sort';

/**
 * Returns a natural-order comparator. The library's global `insensitive` flag
 * only lowercases both values before comparing, so lowercasing here gives the
 * same order without shared state between sorts.
 * @param insensitive compare case-insensitively (importOrderCaseInsensitive)
 */
export const getNaturalSort =
    (insensitive: boolean) =>
    (a: string, b: string): number =>
        insensitive
            ? naturalSort(a.toLowerCase(), b.toLowerCase())
            : naturalSort(a, b);
