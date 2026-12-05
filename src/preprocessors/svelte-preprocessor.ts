import { PrettierOptions } from '../types';
import { lazyOptionalDependency } from '../utils/load-optional-dependency.js';
import { preprocessor } from './preprocessor.js';

let prettierPluginSvelte: typeof import('prettier-plugin-svelte') | undefined;

try {
    prettierPluginSvelte = await import('prettier-plugin-svelte');
} catch {
    // Do not error because the dependency is optional.
}

// loaded on the first .svelte file, so other files don't pay for it
const getSvelteCompiler =
    lazyOptionalDependency<typeof import('svelte/compiler')>('svelte/compiler');

const booleanGuard = <T>(value: T | undefined): value is T => Boolean(value);

const sortImports = (code: string, options: PrettierOptions) => {
    const svelteCompiler = getSvelteCompiler();
    if (!svelteCompiler) {
        throw new Error(
            "Missing peer dependency 'svelte/compiler'. Please install it to use the svelte parser.",
        );
    }

    const { parse } = svelteCompiler;
    const { instance, module } = parse(code);
    // Splice each script's content by its offsets, last block first, so the
    // offsets of the blocks still to be replaced stay valid.
    const sources = [instance, module]
        .filter(booleanGuard)
        .sort((a, b) => b.content.start - a.content.start);
    if (!sources.length) return code;

    return sources.reduce((code, source) => {
        const { start, end } = source.content;
        const preprocessed = preprocessor(code.slice(start, end), options);
        return `${code.slice(0, start)}\n${preprocessed}\n${code.slice(end)}`;
    }, code);
};

export function sveltePreprocessor(code: string, options: PrettierOptions) {
    const sorted = sortImports(code, options);

    if (!prettierPluginSvelte) {
        throw new Error(
            "Missing peer dependency 'prettier-plugin-svelte'. Please install it to use the svelte parser.",
        );
    }
    // @ts-expect-error TODO: Fix this type error
    return prettierPluginSvelte.parsers.svelte.preprocess(sorted, options);
}
