import { ImportDeclaration } from '@babel/types';

import { getNaturalSort } from '../natural-sort/index.js';
import { PrettierOptions } from '../types.js';

export const getSortedNodesGroup = (
    imports: ImportDeclaration[],
    options: Pick<
        PrettierOptions,
        | 'importOrderCaseInsensitive'
        | 'importOrderGroupNamespaceSpecifiers'
        | 'importOrderSortByLength'
    >,
) => {
    const naturalSort = getNaturalSort(options.importOrderCaseInsensitive);
    return imports.sort((a, b) => {
        const aLength = (a.end || 0) - (a.start || 0);
        const bLength = (b.end || 0) - (b.start || 0);

        if (options.importOrderGroupNamespaceSpecifiers) {
            const diff = namespaceSpecifierSort(a, b);
            if (diff !== 0) return diff;
        }

        // A module can be imported both as a type and as a value. `type`, `typeof`
        // (Flow) and `value` sort alphabetically, so type imports come first.
        const sourceDiff =
            naturalSort(a.source.value, b.source.value) ||
            naturalSort(a.importKind ?? 'value', b.importKind ?? 'value');

        if (options.importOrderSortByLength === 'asc')
            return aLength - bLength || sourceDiff;

        if (options.importOrderSortByLength === 'desc')
            return bLength - aLength || sourceDiff;

        return sourceDiff;
    });
};

function namespaceSpecifierSort(a: ImportDeclaration, b: ImportDeclaration) {
    const aFirstSpecifier = a.specifiers.find(
        (s) => s.type === 'ImportNamespaceSpecifier',
    )
        ? 1
        : 0;
    const bFirstSpecifier = b.specifiers.find(
        (s) => s.type === 'ImportNamespaceSpecifier',
    )
        ? 1
        : 0;
    return bFirstSpecifier - aFirstSpecifier;
}
