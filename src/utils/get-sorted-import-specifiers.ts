import { ImportDeclaration } from '@babel/types';

import { getNaturalSort } from '../natural-sort/index.js';

/**
 * This function returns import nodes with alphabetically sorted module
 * specifiers
 * @param node Import declaration node
 * @param importOrderCaseInsensitive compare names case-insensitively
 */
export const getSortedImportSpecifiers = (
    node: ImportDeclaration,
    importOrderCaseInsensitive = false,
) => {
    const naturalSort = getNaturalSort(importOrderCaseInsensitive);
    node.specifiers.sort((a, b) => {
        if (a.type !== b.type) {
            return a.type === 'ImportDefaultSpecifier' ? -1 : 1;
        }

        return naturalSort(a.local.name, b.local.name);
    });
    return node;
};
