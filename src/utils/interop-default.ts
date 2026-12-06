/**
 * @babel/generator is a CommonJS module that sets
 * `exports.default`. Node's ESM loader returns the exports object for a
 * default import (which is how TypeScript types it), while bundlers such as
 * Vite return `default` itself.
 * @param module the default import
 */
export const interopDefault = <T>(module: { default: T }): T =>
    module.default ?? (module as unknown as T);
