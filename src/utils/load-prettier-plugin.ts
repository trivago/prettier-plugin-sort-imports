import type { Plugin } from 'prettier';

/**
 * Loads an optional Prettier plugin, or returns undefined when it is not
 * installed. The plugins' own type definitions don't declare their parsers
 * (or don't exist), so they are typed as Prettier plugins here.
 * @param name the plugin's package name
 */
export const loadPrettierPlugin = async (
    name: string,
): Promise<Plugin | undefined> => {
    try {
        const plugin = await import(name);
        return (plugin.default ?? plugin) as Plugin;
    } catch {
        return undefined;
    }
};
