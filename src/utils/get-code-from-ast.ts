import generateModule from '@babel/generator';
import { Statement, file } from '@babel/types';

import {
    PRETTIER_PLUGIN_SORT_IMPORTS_NEW_LINE,
    newLineCharacters,
} from '../constants.js';
import { PrettierOptions } from '../types.js';
import { assembleUpdatedCode } from './assemble-updated-code.js';
import { getAllCommentsFromNodes } from './get-all-comments-from-nodes.js';
import { interopDefault } from './interop-default.js';

const generate = interopDefault(generateModule);

// how @babel/generator prints the newLineNode placeholder statement
const newLinePlaceholder = new RegExp(
    `"${PRETTIER_PLUGIN_SORT_IMPORTS_NEW_LINE}";`,
    'gi',
);

type Options = Pick<PrettierOptions, 'importOrderImportAttributesKeyword'>;

/**
 * Prints one statement with its leading comments. Its trailing comments are
 * copied from the original code onto the statement's last line.
 *
 * Each statement is printed on its own because the printer places a statement
 * after a trailing comment by their distance in lines in the original code,
 * which says nothing once the statements are sorted.
 */
const printNode = (
    node: Statement,
    originalCode: string,
    options?: Options,
) => {
    const { code } = generate(
        file({
            type: 'Program',
            body: [{ ...node, trailingComments: null }],
            directives: [],
            sourceType: 'module',
            leadingComments: [],
            innerComments: [],
            trailingComments: [],
            start: 0,
            end: 0,
            loc: {
                filename: '',
                identifierName: '',
                start: { line: 0, column: 0, index: 0 },
                end: { line: 0, column: 0, index: 0 },
            },
        }),
        {
            importAttributesKeyword:
                options?.importOrderImportAttributesKeyword,
        },
    );
    const trailingComments = (node.trailingComments ?? []).map(
        (comment) => ` ${originalCode.slice(comment.start!, comment.end!)}`,
    );
    return code + trailingComments.join('');
};

/**
 * This function generate a code string from the passed nodes.
 * @param nodes all imports
 * @param originalCode
 */
export const getCodeFromAst = (
    nodes: Statement[],
    originalCode: string,
    injectIdx: number = 0,
    options?: Options,
) => {
    const nodesToRemoveFromCode = [...nodes, ...getAllCommentsFromNodes(nodes)];

    const code = nodes
        .map((node) => printNode(node, originalCode, options))
        .join('\n');

    return assembleUpdatedCode(
        originalCode,
        nodesToRemoveFromCode,
        code.replace(newLinePlaceholder, newLineCharacters),
        injectIdx,
    );
};
