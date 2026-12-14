import { stripVTControlCharacters } from 'node:util';
import { format } from 'prettier';
import { expect, test } from 'vitest';

import plugin from '../index.js';

const code = `import b from './b';
import a from 'a' with { type: 'json' };
`;

const formatWith = (importOrderImportAttributesKeyword: string) =>
    format(code, {
        parser: 'babel',
        plugins: [plugin],
        importOrder: ['^[./]'],
        importOrderImportAttributesKeyword,
    } as Parameters<typeof format>[1]);

test('importOrderImportAttributesKeyword accepts with and assert', async () => {
    expect(await formatWith('with')).toContain(
        `from "a" with { type: "json" }`,
    );
    expect(await formatWith('assert')).toContain(
        `from "a" assert { type: "json" }`,
    );
});

// Prettier colours the option name in its error when the terminal supports
// colour (as in CI), so compare the message without colour codes.
const errorMessage = (promise: Promise<unknown>) =>
    promise.then(
        () => 'no error',
        (error: Error) => stripVTControlCharacters(error.message),
    );

test('importOrderImportAttributesKeyword rejects other values', async () => {
    // a typo used to be silently treated as `with`
    expect(await errorMessage(formatWith('wiht'))).toMatch(
        /^Invalid importOrderImportAttributesKeyword value\. Expected "assert" or "with", but received "wiht"\./,
    );
    // `with type: "json"` cannot be parsed by any Prettier parser, so this
    // value made formatting fail on every file with import attributes
    expect(await errorMessage(formatWith('with-legacy'))).toMatch(
        /^Invalid importOrderImportAttributesKeyword value\./,
    );
});

test('pattern options are strings, not paths', () => {
    const types = Object.fromEntries(
        Object.entries(plugin.options ?? {}).map(([name, option]) => [
            name,
            option.type,
        ]),
    );
    expect(types).toMatchObject({
        importOrder: 'string',
        importOrderExclude: 'string',
        importOrderParserPlugins: 'string',
        importOrderImportAttributesKeyword: 'choice',
    });
});
