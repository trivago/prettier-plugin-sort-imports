import { format } from 'prettier';
import { expect, test } from 'vitest';

import plugin from '../../src';

const options = { plugins: [plugin], parser: 'typescript', tabWidth: 4 };

// With these parser plugins the plugin cannot parse a type assertion written
// with angle brackets: jsx reads it as an element. Without imports there is
// nothing to sort, so the code is never parsed by the plugin.
test('it does not parse code without imports', async () => {
    const code = `export const value = <unknown>input;
`;
    const explicitPlugins = {
        ...options,
        importOrderParserPlugins: ['typescript', 'jsx', 'decorators'],
    };
    expect(await format(code, explicitPlugins)).toEqual(code);
});

test('it leaves code that mentions import without importing', async () => {
    const code = `// import is only a word here
export const value = 1;
`;
    expect(await format(code, options)).toEqual(code);
});

// These parser plugins cannot parse the type annotations below, so each case
// fails if the plugin parses it.
test.each([
    ['a dynamic import', `const loaded: Promise<unknown> = import("x");\n`],
    ['import.meta', `const url: string = import.meta.url;\n`],
    ['an identifier', `const important: number = 1;\n`],
])('it does not parse code with %s only', async (_, code) => {
    const withoutTypescript = { ...options, importOrderParserPlugins: [] };
    expect(await format(code, withoutTypescript)).toEqual(code);
});

test.each([
    ['no space after the keyword', `import{b}from"b";import{a}from"a";`],
    ['a line break after the keyword', `import\nb from "b";import\na from "a";`],
    ['a comment after the keyword', `import/* b */b from "b";import a from "a";`],
    ['a namespace', `import*as b from"b";import*as a from"a";`],
])('it sorts imports written with %s', async (_, code) => {
    const output = await format(code, { ...options, importOrder: [] });
    expect(output.indexOf('"a"')).toBeLessThan(output.indexOf('"b"'));
});
