import { format } from 'prettier';
import { describe, expect, test } from 'vitest';

import plugin from '../index.js';

const formatWith = (code: string, options: Record<string, unknown> = {}) =>
    format(code, {
        parser: 'typescript',
        plugins: [plugin],
        importOrder: ['^@core/', '^[./]'],
        importOrderSortExports: true,
        ...options,
    } as Parameters<typeof format>[1]);

/** Checks the output, and that formatting it again changes nothing. */
const expectSorted = async (
    code: string,
    expected: string,
    options?: Record<string, unknown>,
) => {
    expect(await formatWith(code, options)).toBe(expected);
    expect(await formatWith(expected, options)).toBe(expected);
};

test('exports are not sorted by default', async () => {
    const code = `export { c, a } from "foo";\nexport { x } from "bar";\n`;
    await expectSorted(code, code, {
        importOrderSortExports: undefined,
        importOrderSortSpecifiers: true,
    });
});

test('sorts re-exports and the names in them', async () => {
    await expectSorted(
        `export { c, a, b, A } from 'foo';
export { x } from 'bar';
`,
        `export { x } from "bar";
export { A, a, b, c } from "foo";
`,
        { importOrderSortSpecifiers: true },
    );
});

test('keeps the order of the names without importOrderSortSpecifiers', async () => {
    await expectSorted(
        `export { c, a } from 'foo';
export { x } from 'bar';
`,
        `export { x } from "bar";
export { c, a } from "foo";
`,
    );
});

test('follows importOrder, for every kind of re-export', async () => {
    await expectSorted(
        `export * from './b';
export * as ns from './a';
export type * from './types';
export { default } from './Button';
export type { ButtonProps } from './Button';
export { z } from 'z';
export { core } from '@core/x';
export { default as y } from 'y' with { type: 'json' };
`,
        `export { default as y } from "y" with { type: "json" };
export { z } from "z";
export { core } from "@core/x";
export { default } from "./Button";
export type { ButtonProps } from "./Button";
export * as ns from "./a";
export * from "./b";
export type * from "./types";
`,
        { importOrderSeparation: true },
    );
});

test('follows <TS_TYPES> and importOrderCaseInsensitive', async () => {
    await expectSorted(
        `export * from './b';
export * from './C';
export * from './a';
export type { T } from './t';
`,
        `export type { T } from "./t";
export * from "./a";
export * from "./b";
export * from "./C";
`,
        {
            importOrder: ['<TS_TYPES>^[./]', '^[./]'],
            importOrderCaseInsensitive: true,
        },
    );
});

test('sorts names by the name that is exported', async () => {
    await expectSorted(
        `const a = 1, b = 2, c = 3;
export { c, a as z, b as "a b", type T };
export { default as D, type B, a as C } from './x';
`,
        `const a = 1,
    b = 2,
    c = 3;
export { type T, b as "a b", c, a as z };
export { type B, a as C, default as D } from "./x";
`,
        { importOrderSortSpecifiers: true, tabWidth: 4 },
    );
});

test('leaves the names alone when there is a comment between them', async () => {
    const code = `export {
  b, // about b
  a,
} from "./x";
`;
    await expectSorted(code, code, { importOrderSortSpecifiers: true });
});

describe('blocks', () => {
    test('an empty line keeps exports apart', async () => {
        await expectSorted(
            `// Components
export * from './Card';
export * from './Button';

// Hooks
export * from './useB';
export * from './useA';

export * from './a';
`,
            `// Components
export * from "./Button";
export * from "./Card";

// Hooks
export * from "./useA";
export * from "./useB";

export * from "./a";
`,
        );
    });

    test('other code and comments for a range of lines keep exports apart', async () => {
        const code = `export * from "./f";
export const a = 1;
export * from "./e";
/* eslint-disable import/export */
export * from "./d";
/* eslint-enable import/export */
export * from "./c";
// #region b
export * from "./b";
// #endregion
export * from "./a";
`;
        await expectSorted(code, code);
    });

    test('an import between exports keeps them apart', async () => {
        await expectSorted(
            `export * from './d';
export * from './c';
import b from './b';
export * from './b';
export * from './a';
import a from './a';
`,
            `import a from "./a";
import b from "./b";

export * from "./c";
export * from "./d";

export * from "./a";
export * from "./b";
`,
        );
    });
});

describe('comments', () => {
    test('move with their export', async () => {
        await expectSorted(
            `export * from './d'; // about d
export * from './c'; /* about c */
// about b
/* also about b */
export * from './b';
/* about a */ export * from './a';
`,
            `/* about a */ export * from "./a";
// about b
/* also about b */
export * from "./b";
export * from "./c"; /* about c */
export * from "./d"; // about d
`,
        );
    });

    test('for one export move with the first export too', async () => {
        await expectSorted(
            `// Everything that is public
// eslint-disable-next-line import/export
export * from './b';
// @ts-expect-error no types
export * from './a';
`,
            `// Everything that is public
// @ts-expect-error no types
export * from "./a";
// eslint-disable-next-line import/export
export * from "./b";
`,
        );
    });

    test('about a deprecated export move with it', async () => {
        await expectSorted(
            `/** @deprecated use a */
export * from './b';
export * from './a';
`,
            `export * from "./a";
/** @deprecated use a */
export * from "./b";
`,
        );
    });

    test('do not end up in front of other code', async () => {
        await expectSorted(
            `export * from './b' // about b
export * from './a'; export const c = 1;
`,
            `export * from "./a";
export * from "./b"; // about b
export const c = 1;
`,
        );
    });
});

test('sort-imports-ignore and importOrderExclude leave exports alone', async () => {
    const code = `export * from "./b";\nexport * from "./a";\n`;
    const ignored = `// sort-imports-ignore\n${code}`;
    await expectSorted(ignored, ignored);
    const withDirective = `// sort-imports-ignore\n"use client";\n${code}`;
    await expectSorted(withDirective, withDirective);
    await expectSorted(code, code, {
        filepath: 'src/index.ts',
        importOrderExclude: ['index.ts'],
    });
});

test.each(['babel', 'babel-ts', 'babel-flow', 'flow', 'acorn', 'meriyah'])(
    'works with the %s parser',
    async (parser) => {
        await expectSorted(
            `export * from './b';\nexport { d, c } from './a';\n`,
            `export { c, d } from "./a";\nexport * from "./b";\n`,
            { parser, importOrderSortSpecifiers: true },
        );
    },
);

test('works in Vue files', async () => {
    await expectSorted(
        `<script lang="ts">
export * from './b';
export * from './a';
</script>
`,
        `<script lang="ts">
export * from "./a";
export * from "./b";
</script>
`,
        { parser: 'vue' },
    );
});
