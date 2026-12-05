import { ParserOptions, parse as babelParser } from '@babel/parser';

import { extractASTNodes } from '../../extract-ast-nodes.js';

/** Parses the code and returns its import declarations, as the plugin collects them. */
export const getImportNodes = (code: string, options?: ParserOptions) =>
    extractASTNodes(babelParser(code, { ...options, sourceType: 'module' }))
        .importNodes;
