import { format } from 'prettier';
import { expect, test } from 'vitest';

import plugin from '../index.js';

const imports = `import z from "z";
import a from "a";
`;

const sortedImports = `import a from "a";
import z from "z";
`;

const formatCode = (code: string) =>
    format(code, { parser: 'typescript', plugins: [plugin] });

test.each([
    ['above a directive', `// sort-imports-ignore\n"use client";\n`],
    ['below a directive', `"use client";\n// sort-imports-ignore\n`],
    [
        'between two directives',
        `"use strict";\n// sort-imports-ignore\n"use client";\n`,
    ],
    [
        'below another comment above a directive',
        `// header\n// sort-imports-ignore\n"use client";\n`,
    ],
])('sort-imports-ignore %s is respected', async (_, top) => {
    expect(await formatCode(top + imports)).toBe(top + imports);
});

test('another comment above a directive does not stop the sorting', async () => {
    const top = `// header\n"use client";\n`;
    expect(await formatCode(top + imports)).toBe(top + sortedImports);
});
