import { format } from 'prettier';
import { expect, test } from 'vitest';

import { claimTrailingComments } from '../claim-trailing-comments.js';
import { getCodeFromAst } from '../get-code-from-ast.js';
import { getSortedNodes } from '../get-sorted-nodes.js';
import { getImportNodes } from './helpers/get-import-nodes.js';

test('it sorts imports correctly', async () => {
    const code = `// first comment
// second comment
import z from 'z';
import c from 'c';
import g from 'g';
import t from 't';
import k from 'k';
import a from 'a';
`;
    const importNodes = getImportNodes(code);
    const sortedNodes = getSortedNodes(importNodes, {
        importOrder: [],
        importOrderCaseInsensitive: false,
        importOrderSeparation: false,
        importOrderGroupNamespaceSpecifiers: false,
        importOrderSortSpecifiers: false,
        importOrderSortByLength: null,
        importOrderSideEffects: true,
    });
    const formatted = getCodeFromAst(sortedNodes, code);
    expect(await format(formatted, { parser: 'babel' })).toEqual(
        `// first comment
// second comment
import a from "a";
import c from "c";
import g from "g";
import k from "k";
import t from "t";
import z from "z";
`,
    );
});

test('it prints trailing comments on the line of their import', async () => {
    const code = `import z from 'z'; // z
import c from 'c'; /* c1 */ /* c2 */
// before a
import a from 'a'; // a

const x = 1; // x
`;
    const importNodes = getImportNodes(code);
    claimTrailingComments(importNodes);
    const sortedNodes = getSortedNodes(importNodes, {
        importOrder: [],
        importOrderCaseInsensitive: false,
        importOrderSeparation: false,
        importOrderGroupNamespaceSpecifiers: false,
        importOrderSortSpecifiers: false,
        importOrderSortByLength: null,
        importOrderSideEffects: true,
    });
    const formatted = getCodeFromAst(sortedNodes, code);
    expect(await format(formatted, { parser: 'babel' })).toEqual(
        `// before a
import a from "a"; // a
import c from "c"; /* c1 */ /* c2 */
import z from "z"; // z

const x = 1; // x
`,
    );
});
