import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

/**
 * Returns a loader that requires an optional peer dependency the first time it
 * is called, so files that don't need it don't pay for loading it. Returns
 * undefined when the dependency is not installed.
 * @param name module to require; it must ship a CommonJS (`require`) build
 */
export const lazyOptionalDependency = <T>(name: string) => {
    let loaded = false;
    let module: T | undefined;
    return (): T | undefined => {
        if (!loaded) {
            loaded = true;
            try {
                module = require(name) as T;
            } catch {
                // Do not error because the dependency is optional.
            }
        }
        return module;
    };
};
