import { ImportDeclaration } from '@babel/types';

import {
    BUILTIN_MODULES_SPECIAL_WORD,
    SEPARATOR_SPECIAL_WORD,
    THIRD_PARTY_MODULES_SPECIAL_WORD,
    THIRD_PARTY_TYPES_SPECIAL_WORD,
    TYPES_SPECIAL_WORD,
} from '../constants.js';
import { isBuiltinModule } from './is-builtin-module.js';

/** The `importOrder` entries, with each pattern compiled once. */
export interface ImportOrderMatchers {
    importOrder: string[];
    groups: { group: string; regExp: RegExp }[];
}

const SPECIAL_WORDS = new Set([
    BUILTIN_MODULES_SPECIAL_WORD,
    SEPARATOR_SPECIAL_WORD,
    THIRD_PARTY_MODULES_SPECIAL_WORD,
    THIRD_PARTY_TYPES_SPECIAL_WORD,
]);

/**
 * Compiles the `importOrder` patterns. Special words are positions, not
 * patterns, so they are skipped; `<TS_TYPES>` prefixes a pattern.
 * @param importOrder
 */
export const compileImportOrder = (
    importOrder: string[],
): ImportOrderMatchers => ({
    importOrder,
    groups: importOrder
        .filter((group) => !SPECIAL_WORDS.has(group))
        .map((group) => {
            const pattern = group.startsWith(TYPES_SPECIAL_WORD)
                ? group.slice(TYPES_SPECIAL_WORD.length)
                : group;
            try {
                return { group, regExp: new RegExp(pattern) };
            } catch (error) {
                throw new Error(
                    `Invalid regular expression in importOrder: "${group}". ${(error as Error).message}`,
                    { cause: error },
                );
            }
        }),
});

/**
 * Get the regexp group to keep the import nodes.
 * @param node
 * @param matchers the compiled importOrder, from compileImportOrder
 */
export const getImportNodesMatchedGroup = (
    node: ImportDeclaration,
    { importOrder, groups }: ImportOrderMatchers,
) => {
    const moduleName = node.source.value;

    // Check if this is a builtin module and <BUILTIN_MODULES> is in the importOrder
    if (
        importOrder.includes(BUILTIN_MODULES_SPECIAL_WORD) &&
        isBuiltinModule(moduleName)
    ) {
        return BUILTIN_MODULES_SPECIAL_WORD;
    }

    // finding the group for non-type imports is easy: it's the first group that matches.
    // however, for type imports, we need to make sure that we don't match a non-type group
    // that's earlier in the list than a type-specific group that would otherwise match.
    // so we need to get all matching groups, look for the first matching _type-specific_ group,
    // and if it exists, return it. otherwise, return the first matching group if there is one.
    const matchingGroups = groups.filter(({ group, regExp }) => {
        if (
            group.startsWith(TYPES_SPECIAL_WORD) &&
            node.importKind !== 'type'
        ) {
            return false;
        } else {
            return regExp.test(moduleName);
        }
    });

    if (matchingGroups.length === 0) {
        return node.importKind === 'type' &&
            importOrder.includes(THIRD_PARTY_TYPES_SPECIAL_WORD)
            ? THIRD_PARTY_TYPES_SPECIAL_WORD
            : THIRD_PARTY_MODULES_SPECIAL_WORD;
    } else if (node.importKind !== 'type') {
        return matchingGroups[0].group;
    } else {
        for (const { group } of matchingGroups) {
            if (group.startsWith(TYPES_SPECIAL_WORD)) return group;
        }
        return matchingGroups[0].group;
    }
};
