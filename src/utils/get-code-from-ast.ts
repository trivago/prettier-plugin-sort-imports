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

/**
 * This function generate a code string from the passed nodes.
 * @param nodes all imports
 * @param originalCode
 */
export const getCodeFromAst = (
    nodes: Statement[],
    originalCode: string,
    injectIdx: number = 0,
    options?: Pick<PrettierOptions, 'importOrderImportAttributesKeyword'>,
) => {
    const allCommentsFromImports = getAllCommentsFromNodes(nodes);

    const nodesToRemoveFromCode = [...nodes, ...allCommentsFromImports];

    const newAST = file({
        type: 'Program',
        body: nodes,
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
    });

    const { code } = generate(newAST, {
        importAttributesKeyword: options?.importOrderImportAttributesKeyword,
    });

    return assembleUpdatedCode(
        originalCode,
        nodesToRemoveFromCode,
        code.replace(newLinePlaceholder, newLineCharacters),
        injectIdx,
    );
};
