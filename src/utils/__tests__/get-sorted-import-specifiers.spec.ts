import { expect, test } from 'vitest';

import { getSortedImportSpecifiers } from '../get-sorted-import-specifiers';
import { getImportNodes } from './helpers/get-import-nodes.js';
import { getSortedNodesModulesNames } from './helpers/get-sorted-nodes-modules-names.js';

test('should return correct sorted nodes', () => {
    const code = `import { filter, reduce, eventHandler } from '@server/z';`;
    const [importNode] = getImportNodes(code);
    const sortedImportSpecifiers = getSortedImportSpecifiers(importNode);
    const specifiersList = getSortedNodesModulesNames(
        sortedImportSpecifiers.specifiers,
    );

    expect(specifiersList).toEqual(['eventHandler', 'filter', 'reduce']);
});

test('should return correct sorted nodes with default import', () => {
    const code = `import Component, { filter, reduce, eventHandler } from '@server/z';`;
    const [importNode] = getImportNodes(code);
    const sortedImportSpecifiers = getSortedImportSpecifiers(importNode);
    const specifiersList = getSortedNodesModulesNames(
        sortedImportSpecifiers.specifiers,
    );

    expect(specifiersList).toEqual([
        'Component',
        'eventHandler',
        'filter',
        'reduce',
    ]);
});
