import { format } from 'prettier';
import { expect, test } from 'vitest';

import plugin from '../../src';

const options = { plugins: [plugin], parser: 'typescript', tabWidth: 4 };

// The plugin parses with Babel's typescript and jsx plugins by default, which
// cannot parse a type assertion written with angle brackets. Without imports
// there is nothing to sort, so the code is never parsed by the plugin.
test('it does not parse code without imports', async () => {
    const code = `export const value = <unknown>input;
`;
    expect(await format(code, options)).toEqual(code);
});

test('it leaves code that mentions import without importing', async () => {
    const code = `// import is only a word here
export const value = 1;
`;
    expect(await format(code, options)).toEqual(code);
});
