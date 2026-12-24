import { parseImportsExports } from 'parse-imports-exports';

import { PrettierOptions } from '../types.js';
import { isRangeFormat } from '../utils/is-range-format.js';
import { lazyOptionalDependency } from '../utils/load-optional-dependency.js';
import { replaceAt } from '../utils/replace-at.js';
import { preprocessor } from './preprocessor.js';

/** A `<template>` position: content-tag 4+ gives byte and character offsets,
 * older versions (used by the Ember plugin 2.0.x) give bytes as start/end. */
interface ContentTagRange {
    startByte?: number;
    endByte?: number;
    start?: number;
    end?: number;
}

interface ContentTag {
    Preprocessor: new () => {
        parse(code: string): { range: ContentTagRange }[];
    };
}

// content-tag is the Ember plugin's parser for `<template>` blocks, so it is
// installed whenever this preprocessor runs; load it from that plugin
const loadContentTag = lazyOptionalDependency<ContentTag>(
    'content-tag',
    'prettier-plugin-ember-template-tag',
);

/**
 * Character ranges of the `<template>` blocks in the code. Their contents are
 * Glimmer templates, not JavaScript, so text like `import x from 'y';` there
 * (for example in a code sample passed as an argument) is not an import.
 * Throws when content-tag cannot parse the code.
 */
const getTemplateRanges = (code: string) => {
    const contentTag = loadContentTag();
    if (!contentTag) return [];
    const bytes = Buffer.from(code, 'utf8');
    const toChar = (byte = 0) =>
        bytes.subarray(0, byte).toString('utf8').length;
    return new contentTag.Preprocessor().parse(code).map(({ range }) => ({
        start: toChar(range.startByte ?? range.start),
        end: toChar(range.endByte ?? range.end),
    }));
};

const sortImports = (code: string, options: PrettierOptions) => {
    let templates: { start: number; end: number }[];
    try {
        templates = getTemplateRanges(code);
    } catch {
        // invalid code: leave it to the Ember plugin, which reports the error
        return code;
    }
    const isInTemplate = (position: number) =>
        templates.some(({ start, end }) => position >= start && position < end);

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
                if (isInTemplate(pos.start)) continue;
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
    if (isRangeFormat(code, options)) return code;
    return sortImports(code, options);
}
