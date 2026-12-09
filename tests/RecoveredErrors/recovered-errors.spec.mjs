import { format } from 'prettier';
import { expect, test } from 'vitest';

import plugin from '../../src';

const formatWith = (code, options) =>
    format(code, {
        plugins: [plugin],
        importOrder: ['^[./]'],
        tabWidth: 4,
        ...options,
    });

// The parser reports an error for each of these and recovers. Prettier formats
// all of them, so their imports are sorted like any other file's.

test('it sorts a file that uses the assert keyword for import attributes', async () => {
    const code = `import b from "./b.json" assert { type: "json" };
import a from "a";
`;
    expect(
        await formatWith(code, {
            parser: 'babel',
            importOrderImportAttributesKeyword: 'assert',
        }),
    ).toEqual(`import a from "a";
import b from "./b.json" assert { type: "json" };
`);
});

test('it sorts a file with Flow component syntax', async () => {
    const code = `// @flow
import b from "./b";
import a from "a";

component Greeting(name: string) {
    return name;
}
`;
    expect(
        await formatWith(code, {
            parser: 'flow',
            importOrderParserPlugins: ['flow', 'jsx'],
        }),
    ).toEqual(`// @flow
import a from "a";
import b from "./b";

component Greeting(name: string) {
    return name;
}
`);
});

test('it sorts a file with parameter decorators and the decorators plugin', async () => {
    const code = `import b from "./b";
import a from "a";

export class Service {
    constructor(@a() dependency: b) {}
}
`;
    expect(
        await formatWith(code, {
            parser: 'typescript',
            importOrderParserPlugins: ['typescript', 'decorators'],
        }),
    ).toEqual(`import a from "a";
import b from "./b";

export class Service {
    constructor(@a() dependency: b) {}
}
`);
});

test('it sorts a file that declares a function twice', async () => {
    const code = `import b from "./b";
import a from "a";

function run() {}
function run() {}
`;
    expect(await formatWith(code, { parser: 'babel' }))
        .toEqual(`import a from "a";
import b from "./b";

function run() {}
function run() {}
`);
});

// Only top-level imports are sorted: the others belong where they are.

test('it leaves imports inside a TypeScript module declaration', async () => {
    const code = `import b from "./b";
import a from "a";

declare module "m" {
    import { z } from "z";
    import { y } from "y";
    export const value: z | y;
}
`;
    expect(await formatWith(code, { parser: 'typescript' }))
        .toEqual(`import a from "a";
import b from "./b";

declare module "m" {
    import { z } from "z";
    import { y } from "y";
    export const value: z | y;
}
`);
});

test('it leaves imports inside a Flow module declaration', async () => {
    const code = `// @flow
import b from "./b";
import a from "a";

declare module "m" {
    import type { Z } from "z";
    import type { Y } from "y";
    declare module.exports: Z | Y;
}
`;
    expect(
        await formatWith(code, {
            parser: 'flow',
            importOrderParserPlugins: ['flow'],
        }),
    ).toEqual(`// @flow
import a from "a";
import b from "./b";

declare module "m" {
    import type { Z } from "z";
    import type { Y } from "y";
    declare module.exports: Z | Y;
}
`);
});
