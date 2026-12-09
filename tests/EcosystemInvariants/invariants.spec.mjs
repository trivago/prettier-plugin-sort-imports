import { expect, test } from 'vitest';

import { compareOutputs } from '../../scripts/ecosystem/invariants.mjs';

// The ecosystem test passes or fails on what compareOutputs reports, so these
// check the checker: reordered imports pass, anything else is a violation.
const invariants = (file, plain, sorted) =>
    compareOutputs(file, plain, sorted).map(({ invariant }) => invariant);

const vue = (script, template = '<p>a  b</p>') =>
    `<template>\n  ${template}\n</template>\n<script setup>\n${script}</script>\n`;
const svelte = (script, markup = '<p>a  b</p>') =>
    `<script>\n${script}</script>\n\n${markup}\n`;

test.each([
    [
        'imports and specifiers',
        'x.ts',
        `import b from "b";\nimport a, { type T, z, y } from "a";\nf();\n`,
        `import a, { type T, y, z } from "a";\nimport b from "b";\nf();\n`,
    ],
    [
        'imports below a directive',
        'x.ts',
        `"use client";\nimport b from "b";\nimport a from "a";\n`,
        `"use client";\nimport a from "a";\nimport b from "b";\n`,
    ],
    [
        'imports with attributes and comments',
        'x.js',
        `// b\nimport b from "b";\nimport a from "a" with { type: "json" };\n`,
        `import a from "a" with { type: "json" };\n// b\nimport b from "b";\n`,
    ],
    [
        'duplicate imports',
        'x.ts',
        `import "b";\nimport "a";\nimport "a";\n`,
        `import "a";\nimport "a";\nimport "b";\n`,
    ],
    [
        'Flow imports',
        'x.js',
        `// @flow\nimport { typeof B } from "b";\nimport type { A } from "a";\nconst x: ?A = null;\n`,
        `// @flow\nimport type { A } from "a";\nimport { typeof B } from "b";\nconst x: ?A = null;\n`,
    ],
    [
        'a Vue script',
        'x.vue',
        vue(`import b from "b";\nimport a from "a";\n`),
        vue(`import a from "a";\nimport b from "b";\n`),
    ],
    [
        'a Svelte script',
        'x.svelte',
        svelte(`import b from "b";\nimport a from "a";\n`),
        svelte(`import a from "a";\nimport b from "b";\n`),
    ],
])('it accepts reordered %s', (_, file, plain, sorted) => {
    expect(invariants(file, plain, sorted)).toEqual([]);
});

test.each([
    [
        'a lost import',
        'x.ts',
        `import a from "a";\nimport b from "b";\n`,
        `import a from "a";\n`,
        ['imports'],
    ],
    [
        'a changed duplicate',
        'x.ts',
        `import "a";\nimport "a";\nimport "b";\n`,
        `import "a";\nimport "b";\nimport "b";\n`,
        ['imports'],
    ],
    [
        'a renamed binding',
        'x.ts',
        `import { a as b } from "m";\n`,
        `import { a as c } from "m";\n`,
        ['imports'],
    ],
    [
        'a lost type keyword',
        'x.ts',
        `import { type A } from "m";\n`,
        `import { A } from "m";\n`,
        ['imports'],
    ],
    [
        'a lost typeof keyword',
        'x.js',
        `import { typeof A } from "m";\n`,
        `import { A } from "m";\n`,
        ['imports'],
    ],
    [
        'a namespace turned into a named import',
        'x.js',
        `import * as ns from "m";\n`,
        `import { "*" as ns } from "m";\n`,
        ['imports'],
    ],
    [
        'changed attributes',
        'x.js',
        `import a from "m" with { "a=b": "c" };\n`,
        `import a from "m" with { a: "b=c" };\n`,
        ['imports'],
    ],
    [
        'a number turned into a string',
        'x.ts',
        `import a from "a";\nconst x = 1;\n`,
        `import a from "a";\nconst x = "1";\n`,
        ['code'],
    ],
    [
        'a changed regular expression',
        'x.ts',
        `import a from "a";\nconst r = /a/g;\n`,
        `import a from "a";\nconst r = /b/g;\n`,
        ['code'],
    ],
    [
        'an import moved above a directive',
        'x.ts',
        `"use client";\nimport a from "a";\nf();\n`,
        `import a from "a";\n"use client";\nf();\n`,
        ['code'],
    ],
    [
        'changed Vue markup',
        'x.vue',
        vue(`import a from "a";\n`),
        vue(`import a from "a";\n`, '<p>a b</p>'),
        ['markup'],
    ],
    [
        'changed Svelte markup',
        'x.svelte',
        svelte(`import a from "a";\n`),
        svelte(`import a from "a";\n`, '<p>a b</p>'),
        ['markup'],
    ],
])('it reports %s', (_, file, plain, sorted, expected) => {
    expect(invariants(file, plain, sorted)).toEqual(expected);
});

test('it throws on output it cannot parse', () => {
    expect(() =>
        compareOutputs('x.ts', `import a from "a";\n`, `import a from\n`),
    ).toThrow();
});
