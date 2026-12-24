import type { Parser, ParserOptions } from 'prettier';

import { PrettierOptions } from '../types.js';
import { isRangeFormat } from '../utils/is-range-format.js';
import { lazyOptionalDependency } from '../utils/load-optional-dependency.js';
import { preprocessor } from './preprocessor.js';

// loaded on the first .svelte file, so other files don't pay for it
const getSvelteCompiler =
    lazyOptionalDependency<typeof import('svelte/compiler')>('svelte/compiler');

const booleanGuard = <T>(value: T | undefined): value is T => Boolean(value);

const sortImports = (code: string, options: PrettierOptions) => {
    if (isRangeFormat(code, options)) return code;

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

/**
 * Returns the svelte parser's preprocess: sorts the imports in each script
 * block, then runs prettier-plugin-svelte's own preprocess.
 * @param svelteParser prettier-plugin-svelte's svelte parser
 */
export const createSveltePreprocessor =
    (svelteParser: Parser) =>
    (code: string, options: PrettierOptions & ParserOptions) => {
        const sorted = sortImports(code, options);
        return svelteParser.preprocess
            ? svelteParser.preprocess(sorted, options)
            : sorted;
    };
