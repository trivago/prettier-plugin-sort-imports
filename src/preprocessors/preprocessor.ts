import { parse as babelParser } from '@babel/parser';
import { ImportDeclaration } from '@babel/types';

import { PrettierOptions } from '../types.js';
import { extractASTNodes } from '../utils/extract-ast-nodes.js';
import { getAllCommentsFromNodes } from '../utils/get-all-comments-from-nodes.js';
import { getCodeFromAst } from '../utils/get-code-from-ast.js';
import { getExperimentalParserPlugins } from '../utils/get-experimental-parser-plugins.js';
import { getSortedNodes } from '../utils/get-sorted-nodes.js';
import { isSortImportsIgnored } from '../utils/is-sort-imports-ignored.js';
import { shouldSkipFile } from '../utils/should-skip-file.js';
import { sortExports } from '../utils/sort-exports.js';

/**
 * The parser plugin lists to try, in order. A value the user set is the only
 * one. The default (typescript and jsx) alone cannot parse three kinds of code
 * that Prettier formats, so when the option is left at its default:
 * - the decorators and decoratorAutoAccessors plugins are added, for
 *   decorators and `accessor` fields;
 * - a list without jsx follows, for a type assertion written as `<T>value`,
 *   which the jsx plugin reads as an element;
 * - a list with flow instead of typescript comes last, for Flow syntax such
 *   as `?string` or `{| a: string |}`. `all` makes it read `f<T, U>(x)` as a
 *   generic call in a file without an `@flow` pragma, as Prettier does.
 *
 * typescript stays first for Flow files too: it parses newer Flow syntax that
 * the flow plugin does not, such as `value as T`.
 *
 * Prettier fills in the default before the plugin sees the options, so "left
 * at its default" can only mean "equal to the default".
 * @param plugins the importOrderParserPlugins option
 */
const getParserPluginLists = (plugins: string[]): string[][] => {
    const isDefault =
        plugins.length === 2 &&
        plugins[0] === 'typescript' &&
        plugins[1] === 'jsx';
    if (!isDefault) return [plugins];
    const decorators = ['decorators', 'decoratorAutoAccessors'];
    return [
        ['typescript', 'jsx', ...decorators],
        ['typescript', ...decorators],
        ['["flow", { "all": true }]', 'jsx', ...decorators],
    ];
};

/**
 * Parses the code with the first plugin list that can parse it. When none
 * can, throws the first list's error, which is the one for the user's or the
 * default plugins.
 * @param code the code to parse
 * @param pluginLists from getParserPluginLists
 */
const parse = (code: string, pluginLists: string[][]) => {
    let firstError: unknown;
    for (const plugins of pluginLists) {
        try {
            return babelParser(code, {
                sourceType: 'module',
                plugins: getExperimentalParserPlugins(plugins),
                errorRecovery: true,
            });
        } catch (error) {
            firstError ??= error;
        }
    }
    throw firstError;
};

/**
 * Matches where an import declaration can start: the keyword followed by a
 * string, `{`, `*`, a comment, or whitespace and a binding. `import(...)`,
 * `import.meta` and identifiers such as `important` do not match. It can
 * match inside a comment or a string; such code is parsed like any other.
 */
const IMPORT_DECLARATION_START = /\bimport(?:\s*["'{*/]|\s+[^\s(.])/;

/** Matches where `export { a }` or `export * from 'a'` can start. */
const EXPORT_LIST_START = /\bexport(?:\s+type)?\s*[{*]/;

const sortImports = (code: string, options: PrettierOptions) => {
    const {
        importOrderParserPlugins,
        importOrder,
        importOrderCaseInsensitive,
        importOrderSeparation,
        importOrderGroupNamespaceSpecifiers,
        importOrderSortSpecifiers,
        importOrderSortByLength,
        importOrderSideEffects,
        importOrderImportAttributesKeyword,
    } = options;

    // Without an import declaration there is nothing to sort and no reason to
    // parse the code.
    if (!IMPORT_DECLARATION_START.test(code)) return code;

    const ast = parse(code, getParserPluginLists(importOrderParserPlugins));

    if (isSortImportsIgnored(ast.program.body[0]?.leadingComments ?? []))
        return code;

    const {
        importNodes,
        injectIdx,
    }: { importNodes: ImportDeclaration[]; injectIdx: number } =
        extractASTNodes(ast);

    // short-circuit if there are no import declaration
    if (importNodes.length === 0) return code;
    if (isSortImportsIgnored(getAllCommentsFromNodes(importNodes))) return code;

    const allImports = getSortedNodes(importNodes, {
        importOrder,
        importOrderCaseInsensitive,
        importOrderSeparation,
        importOrderGroupNamespaceSpecifiers,
        importOrderSortSpecifiers,
        importOrderSortByLength,
        importOrderSideEffects,
    });

    return getCodeFromAst(allImports, code, injectIdx, {
        importOrderImportAttributesKeyword,
    });
};

export function preprocessor(code: string, options: PrettierOptions) {
    const {
        importOrderExclude,
        importOrderParserPlugins,
        importOrderSortExports,
        filepath,
    } = options;

    // Check if the file should be skipped
    if (filepath && shouldSkipFile(filepath, importOrderExclude || [])) {
        return code;
    }

    const sorted = sortImports(code, options);
    if (!importOrderSortExports || !EXPORT_LIST_START.test(sorted))
        return sorted;

    // the positions in the first AST are wrong once the imports have moved
    const ast = parse(sorted, getParserPluginLists(importOrderParserPlugins));
    return sortExports(sorted, ast, options);
}
