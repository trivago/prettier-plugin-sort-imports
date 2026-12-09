import fs from 'fs';
import { extname } from 'path';
import prettier from 'prettier';
import { expect } from 'vitest';

import plugin from '../src/';
import rawSerializer from './raw-serializer.mjs';

function run_spec(dirname, parsers, options) {
    options = Object.assign(
        {
            plugins: [plugin],
            tabWidth: 4,
        },
        options,
    );

    if (!parsers || !parsers.length) {
        throw new Error(`No parsers were specified for ${dirname}`);
    }

    fs.readdirSync(dirname).forEach((filename) => {
        const path = dirname + '/' + filename;
        if (
            extname(filename) !== '.snap' &&
            fs.lstatSync(path).isFile() &&
            filename[0] !== '.' &&
            filename !== 'ppsi.spec.js' &&
            filename !== 'ppsi.spec.mjs' &&
            filename !== 'ppsi.spec.cjs'
        ) {
            const source = read(path).replace(/\r\n/g, '\n');
            const [primaryParser, ...verifyParsers] = parsers;
            const primaryOutput = () =>
                prettyprint(source, path, {
                    ...options,
                    parser: primaryParser,
                });

            test(`${filename} - ${primaryParser}-verify`, async () => {
                let result;
                try {
                    result = await primaryOutput();
                } catch (e) {
                    throw new Error(
                        `Problem occurred in ${path} file: ${e.message}`,
                        { cause: e },
                    );
                }
                expect(
                    raw(source + '~'.repeat(80) + '\n' + result),
                ).toMatchSnapshot(filename);
            });

            // Every additional parser must produce the same output as the first.
            verifyParsers.forEach((parserName) => {
                test(`${filename} - ${parserName}-verify`, async () => {
                    const verifyOutput = await prettyprint(source, path, {
                        ...options,
                        parser: parserName,
                    });
                    expect(verifyOutput).toEqual(await primaryOutput());
                });
            });
        }
    });
}

// Add custom snapshot serializer for Vitest
expect.addSnapshotSerializer(rawSerializer);

global.run_spec = run_spec;

function prettyprint(src, filename, options) {
    return prettier.format(
        src,
        Object.assign(
            {
                filepath: filename,
            },
            options,
        ),
    );
}

function read(filename) {
    return fs.readFileSync(filename, 'utf8');
}

/**
 * Wraps a string in a marker object that is used by `./raw-serializer.js` to
 * directly print that string in a snapshot without escaping all double quotes.
 * Backticks will still be escaped.
 */
function raw(string) {
    if (typeof string !== 'string') {
        throw new Error('Raw snapshots have to be strings.');
    }
    return { [Symbol.for('raw')]: string };
}
