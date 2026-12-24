import { type Options, format } from 'prettier';
import { expect, test } from 'vitest';

import plugin from '../index.js';

const code = `import z from 'z';
import a from 'a';

const x   =  1;
const y   =  2;
`;

/** Formats only the given part of the source, like an editor's selection. */
const formatPart = (source: string, part: string, options: Options = {}) => {
    const rangeStart = source.indexOf(part);
    return format(source, {
        parser: 'babel',
        plugins: [plugin],
        rangeStart,
        rangeEnd: rangeStart + part.length,
        ...options,
    });
};

test('a range after the imports leaves the imports alone', async () => {
    expect(await formatPart(code, 'const y   =  2;')).toBe(
        code.replace('const y   =  2;', 'const y = 2;'),
    );
});

test('a range after imports that are already sorted adds no blank lines', async () => {
    const sorted = `import a from 'a';
import z from 'z';

const x   =  1;
`;
    expect(await formatPart(sorted, 'const x   =  1;')).toBe(
        sorted.replace('const x   =  1;', 'const x = 1;'),
    );
});

test('a range that covers the imports sorts them', async () => {
    // Prettier drops the newline at the end of a range
    expect(await formatPart(code, code.trimEnd())).toBe(
        `import a from "a";
import z from "z";

const x = 1;
const y = 2;`,
    );
});

test('imports are sorted when insertPragma makes the code longer', async () => {
    const formatted = await format(code, {
        parser: 'babel',
        plugins: [plugin],
        insertPragma: true,
    });
    expect(formatted).toBe(`/** @format */
import a from "a";
import z from "z";

const x = 1;
const y = 2;
`);
});

test('a range in an Ember file leaves the imports alone', async () => {
    const source = `${code}\n<template>{{x}}</template>\n`;
    const options = { parser: 'ember-template-tag', filepath: 'a.gjs' };
    expect(
        await formatPart(source, 'const y   =  2;', {
            ...options,
            plugins: ['prettier-plugin-ember-template-tag', plugin],
        }),
    ).toBe(
        await formatPart(source, 'const y   =  2;', {
            ...options,
            plugins: ['prettier-plugin-ember-template-tag'],
        }),
    );
});

test('a range in a Svelte file gives the same result as without the plugin', async () => {
    const source = `<script>\n${code}</script>\n\n<p>{x  +1}</p>\n`;
    const options = { parser: 'svelte', filepath: 'a.svelte' };
    expect(
        await formatPart(source, '<p>{x  +1}</p>', {
            ...options,
            plugins: ['prettier-plugin-svelte', plugin],
        }),
    ).toBe(
        await formatPart(source, '<p>{x  +1}</p>', {
            ...options,
            plugins: ['prettier-plugin-svelte'],
        }),
    );
});
