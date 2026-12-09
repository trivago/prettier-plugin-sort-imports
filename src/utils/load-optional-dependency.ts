import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

/**
 * Returns a loader that requires an optional peer dependency the first time it
 * is called, so files that don't need it don't pay for loading it. Returns
 * undefined when the dependency is not installed.
 * @param name module to require; it must ship a CommonJS (`require`) build
 * @param from optional package to resolve `name` from, for a module that is
 * that package's dependency rather than this plugin's
 */
export const lazyOptionalDependency = <T>(name: string, from?: string) => {
    let loaded = false;
    let module: T | undefined;
    return (): T | undefined => {
        if (!loaded) {
            loaded = true;
            try {
                const resolveFrom = from
                    ? createRequire(require.resolve(from))
                    : require;
                module = resolveFrom(name) as T;
            } catch {
                // Do not error because the dependency is optional.
            }
        }
        return module;
    };
};
