import { ParserOptions, parse as babelParser } from '@babel/parser';
import { ImportDeclaration } from '@babel/types';

import { PrettierOptions } from '../types';
import { extractASTNodes } from '../utils/extract-ast-nodes.js';
import { getAllCommentsFromNodes } from '../utils/get-all-comments-from-nodes.js';
import { getCodeFromAst } from '../utils/get-code-from-ast.js';
import { getExperimentalParserPlugins } from '../utils/get-experimental-parser-plugins.js';
import { getSortedNodes } from '../utils/get-sorted-nodes.js';
import { isSortImportsIgnored } from '../utils/is-sort-imports-ignored.js';
import { shouldSkipFile } from '../utils/should-skip-file.js';

/**
 * Recoverable parse errors that leave the AST complete. `export { name }` of a
 * name not declared in the script is valid when the name comes from elsewhere,
 * such as a Svelte snippet exported from `<script module>`.
 */
const IGNORED_PARSE_ERRORS = new Set(['ModuleExportUndefined']);

export function preprocessor(code: string, options: PrettierOptions) {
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
        importOrderExclude,
        filepath,
    } = options;

    // Check if the file should be skipped
    if (
        filepath &&
        shouldSkipFile(filepath, (importOrderExclude || []) as string[])
    ) {
        return code;
    }

    const parserOptions: ParserOptions = {
        sourceType: 'module',
        plugins: getExperimentalParserPlugins(importOrderParserPlugins),
        errorRecovery: true,
    };

    const ast = babelParser(code, parserOptions);

    // The code has errors that the parser recovered from. Sorting a partial AST
    // can move imports out of blocks or crash on duplicate declarations, so
    // leave the code to Prettier, which formats or reports it as it would
    // without this plugin.
    if (
        ast.errors?.some((error) => !IGNORED_PARSE_ERRORS.has(error.reasonCode))
    )
        return code;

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
}
