import { parseImportsExports } from 'parse-imports-exports';

import { PrettierOptions } from '../types.js';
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

/** The imports parse-imports-exports found, by module name. */
type ImportCollection = Record<
    string,
    readonly { readonly start: number; readonly end: number }[]
>;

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

    const {
        namedImports,
        namespaceImports,
        typeNamedImports,
        typeNamespaceImports,
    } = parseImportsExports(code, {
        ignoreDynamicImports: true,
        ignoreRegexpLiterals: true,
        ignoreRequires: true,
        ignoreCommonJsExports: true,
    });

    const collections: (ImportCollection | undefined)[] = [
        namedImports,
        namespaceImports,
        typeNamedImports,
        typeNamespaceImports,
    ];
    const imports = collections
        .flatMap((collection) => Object.values(collection ?? {}).flat())
        .filter(({ start }) => !isInTemplate(start))
        .sort((a, b) => a.start - b.start);

    if (imports.length === 0) return code;

    const importsEnd = imports[imports.length - 1].end + 1;
    if (!templates.some(({ start }) => start < importsEnd)) {
        return (
            preprocessor(code.slice(0, importsEnd), options) +
            code.slice(importsEnd)
        );
    }

    // Babel cannot parse a template that comes before the last import, so
    // sort the import declarations without the code around them
    const justImports = imports
        .map(({ start, end }) => code.slice(start, end + 1))
        .join('');
    for (const { start, end } of imports) {
        code = replaceAt(code, start, ' '.repeat(end - start));
    }

    // anything before the first import, such as a header comment or a
    // directive, stays above the sorted imports
    const firstImportStart = imports[0].start;
    return (
        code.slice(0, firstImportStart) +
        preprocessor(justImports, options) +
        code.slice(firstImportStart)
    );
};

export function emberPreprocessor(code: string, options: PrettierOptions) {
    return sortImports(code, options);
}
