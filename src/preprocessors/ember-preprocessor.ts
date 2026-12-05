import { parseImportsExports } from 'parse-imports-exports';

import { PrettierOptions } from '../types';
import { replaceAt } from '../utils/replace-at.js';
import { preprocessor } from './preprocessor.js';

const sortImports = (code: string, options: PrettierOptions) => {
    const importsExports = parseImportsExports(code, {
        ignoreDynamicImports: true,
        ignoreRegexpLiterals: true,
        ignoreRequires: true,
        ignoreCommonJsExports: true,
    });

    let justImports = '';
    // where the first import starts: anything before it, such as a header
    // comment or a directive, stays above the sorted imports
    let firstImportStart = code.length;

    function ingest(collection?: {
        [key: string]: readonly {
            readonly start: number;
            readonly end: number;
        }[];
    }) {
        if (!collection) return;

        for (const [, info] of Object.entries({ ...collection })) {
            for (const pos of info) {
                firstImportStart = Math.min(firstImportStart, pos.start);
                justImports += code.slice(pos.start, pos.end + 1);

                let spaces = '';
                for (let i = 0; i < pos.end - pos.start; i++) {
                    spaces += ' ';
                }

                code = replaceAt(code, pos.start, spaces);
            }
        }
    }

    ingest(importsExports.namedImports);
    ingest(importsExports.namespaceImports);
    ingest(importsExports.typeNamedImports);
    ingest(importsExports.typeNamespaceImports);

    if (!justImports) return code;

    const output = preprocessor(justImports, options);
    return (
        code.slice(0, firstImportStart) + output + code.slice(firstImportStart)
    );
};

export function emberPreprocessor(code: string, options: PrettierOptions) {
    return sortImports(code, options);
}
