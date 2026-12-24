import generateModule from '@babel/generator';
import { ImportDeclaration } from '@babel/types';

import { getNaturalSort } from '../natural-sort/index.js';
import { PrettierOptions } from '../types.js';
import { interopDefault } from './interop-default.js';

const generate = interopDefault(generateModule);

/**
 * Returns the length of the import on one line. The length in the source also
 * depends on semicolons, spaces and line breaks. Prettier changes those after
 * the sort, so the next run could sort the same imports differently.
 * @param node Import declaration node
 */
const getImportLength = (node: ImportDeclaration) =>
    generate(node, { comments: false }).code.length;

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
    const lengths = new Map(
        options.importOrderSortByLength
            ? imports.map((node) => [node, getImportLength(node)])
            : [],
    );
    return imports.sort((a, b) => {
        const aLength = lengths.get(a) ?? 0;
        const bLength = lengths.get(b) ?? 0;

        if (options.importOrderGroupNamespaceSpecifiers) {
            const diff = namespaceSpecifierSort(a, b);
            if (diff !== 0) return diff;
        }

        if (options.importOrderSortByLength === 'asc')
            return (
                aLength - bLength || naturalSort(a.source.value, b.source.value)
            );

        if (options.importOrderSortByLength === 'desc')
            return (
                bLength - aLength || naturalSort(a.source.value, b.source.value)
            );

        return naturalSort(a.source.value, b.source.value);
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
