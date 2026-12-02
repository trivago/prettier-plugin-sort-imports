import prettier from 'prettier';
import { describe, expect, test } from 'vitest';

import plugin from '../../src/index.js';

describe('Yuku parser integration', () => {
    const baseOptions = {
        importOrder: ['^@core/(.*)$', '^@server/(.*)', '^@ui/(.*)$', '^[./]'],
        importOrderSeparation: true,
        importOrderSortSpecifiers: true,
        tabWidth: 4,
    };

    test('sorts JS imports cleanly with yuku parser matching babel order', async () => {
        const source = [
            "import z from 'z';",
            "import local from './local';",
            "import { b, a } from 'third-party';",
            "import other from '@core/other';",
            "import abc from '@core/abc';",
            '',
            'export { z, local, a, b, other, abc };',
            '',
        ].join('\n');

        const yukuFormatted = await prettier.format(source, {
            ...baseOptions,
            filepath: 'test.js',
            parser: 'yuku',
            plugins: ['@prettier/plugin-yuku', plugin],
        });
        const babelFormatted = await prettier.format(source, {
            ...baseOptions,
            filepath: 'test.js',
            parser: 'babel',
            plugins: [plugin],
        });

        expect(yukuFormatted).toBe(babelFormatted);
        expect(yukuFormatted).toContain(
            'import { a, b } from "third-party";\nimport z from "z";\n\nimport abc from "@core/abc";',
        );
    });

    test('sorts TS imports cleanly with yuku-ts parser matching typescript order', async () => {
        const source = [
            "import z from 'z';",
            "import local from './local';",
            "import type { Bar } from '@ui/bar';",
            "import { b, a } from 'third-party';",
            "import other from '@core/other';",
            '',
            'export type { Bar };',
            'export { z, local, a, b, other };',
            '',
        ].join('\n');

        const yukuTsFormatted = await prettier.format(source, {
            ...baseOptions,
            filepath: 'test.ts',
            parser: 'yuku-ts',
            plugins: ['@prettier/plugin-yuku', plugin],
        });
        const tsFormatted = await prettier.format(source, {
            ...baseOptions,
            filepath: 'test.ts',
            parser: 'typescript',
            plugins: [plugin],
        });

        expect(yukuTsFormatted).toBe(tsFormatted);
        expect(yukuTsFormatted).toContain(
            'import { a, b } from "third-party";\nimport z from "z";\n\nimport other from "@core/other";\n\nimport type { Bar } from "@ui/bar";',
        );
    });
});
