/**
 * @babel/generator and @babel/traverse are CommonJS modules that set
 * `exports.default`. Node's ESM loader returns the exports object for a
 * default import, while bundlers such as Vite return `default` itself.
 * @param module the default import
 */
export const interopDefault = <T>(module: T): T =>
    (module as { default?: T }).default ?? module;
