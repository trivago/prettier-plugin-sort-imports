/**
 * What must hold when a file is formatted with the plugin, compared with the
 * same file formatted by Prettier alone: the plugin may only reorder import
 * declarations (and their specifiers), so
 * - "imports": the set of imports is the same,
 * - "code": everything else in each script is the same,
 * - "markup": everything outside the scripts (template, styles) is the same.
 *
 * Comments are ignored: they travel with their import.
 */
import { parse } from '@babel/parser';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);

// Parser plugin lists to try for a script, most common first.
const pluginLists = (file) => {
    const typescript = ['typescript', { dts: /\.d\.[cm]?ts$/.test(file) }];
    const decorators = ['decorators', 'decoratorAutoAccessors'];
    return [
        [typescript, 'jsx', ...decorators],
        [typescript, ...decorators],
        [['flow', { all: true }], 'jsx', ...decorators],
    ];
};

const parseScript = (code, file) => {
    let firstError;
    for (const plugins of pluginLists(file)) {
        try {
            return parse(code, {
                sourceType: 'module',
                errorRecovery: true,
                tokens: true,
                plugins,
            });
        } catch (error) {
            firstError ??= error;
        }
    }
    throw firstError;
};

// Separate fields, so that a namespace import and a named import of an export
// called "*" get different keys.
const specifierKey = (specifier) =>
    JSON.stringify([
        specifier.type,
        // 'type' or 'typeof' on a single specifier
        specifier.importKind ?? 'value',
        specifier.imported?.name ?? specifier.imported?.value ?? null,
        specifier.local.name,
    ]);

const importKey = (node) => {
    const attributes = (node.attributes ?? node.assertions ?? [])
        .map(({ key, value }) =>
            JSON.stringify([key.name ?? key.value, value.value]),
        )
        .sort();
    return JSON.stringify([
        node.source.value,
        node.importKind ?? 'value',
        node.phase ?? null,
        node.specifiers.map(specifierKey).sort(),
        attributes,
    ]);
};

/**
 * Splits a script into its top-level imports and the rest of its code, both
 * in a form that ignores formatting and comments.
 * @param code the script
 * @param file its path, for the parser plugins to use
 * @returns {{ imports: string[], rest: string }}
 */
export const splitScript = (code, file) => {
    const ast = parseScript(code, file);
    const importNodes = ast.program.body.filter(
        (node) => node.type === 'ImportDeclaration',
    );
    const inImport = (token) =>
        importNodes.some(
            (node) => token.start >= node.start && token.end <= node.end,
        );
    const rest = ast.tokens
        .filter((token) => !token.type?.startsWith?.('Comment'))
        .filter((token) => !inImport(token))
        // the type too: `1` and `"1"` have the same value, and a regular
        // expression's value is an object
        .map(
            (token) =>
                `${token.type.label ?? token.type}:${JSON.stringify(token.value)}`,
        )
        .join(' ');
    // An import moved above a directive such as "use client" turns it into a
    // plain statement, with the same tokens.
    const directives = JSON.stringify(
        ast.program.directives.map((directive) => directive.value.value),
    );
    return {
        imports: importNodes.map(importKey).sort(),
        rest: `directives:${directives} ${rest}`,
    };
};

const replaceRanges = (code, ranges) =>
    [...ranges]
        .sort((a, b) => b.start - a.start)
        .reduce(
            (result, { start, end }, index) =>
                `${result.slice(0, start)}<<script ${index}>>${result.slice(end)}`,
            code,
        );

// content-tag belongs to the Ember plugin; load it from there
const loadContentTag = () => {
    const fromEmber = createRequire(
        require.resolve('prettier-plugin-ember-template-tag'),
    );
    return fromEmber('content-tag');
};

/**
 * Returns a file's scripts and its markup, which is the file with each script
 * replaced by a placeholder.
 * @param code the file's content
 * @param file its path
 * @returns {{ scripts: string[], markup: string }}
 */
export const extractScripts = (code, file) => {
    const extension = path.extname(file);
    if (extension === '.vue') {
        const { descriptor } = require('@vue/compiler-sfc').parse(code, {
            sourceMap: false,
        });
        const ranges = [descriptor.script, descriptor.scriptSetup]
            .filter((block) => block?.content)
            .map(({ loc }) => ({
                start: loc.start.offset,
                end: loc.end.offset,
            }))
            .sort((a, b) => a.start - b.start);
        return {
            scripts: ranges.map(({ start, end }) => code.slice(start, end)),
            markup: replaceRanges(code, ranges),
        };
    }
    if (extension === '.svelte') {
        const { instance, module } = require('svelte/compiler').parse(code);
        const ranges = [module, instance]
            .filter(Boolean)
            .map(({ content }) => ({ start: content.start, end: content.end }))
            .sort((a, b) => a.start - b.start);
        return {
            scripts: ranges.map(({ start, end }) => code.slice(start, end)),
            markup: replaceRanges(code, ranges),
        };
    }
    if (extension === '.gjs' || extension === '.gts') {
        // turns each <template> into JavaScript, so the file parses as a script
        const { Preprocessor } = loadContentTag();
        const processed = new Preprocessor().process(code);
        return { scripts: [processed.code ?? processed], markup: '' };
    }
    return { scripts: [code], markup: '' };
};

/** The items of `from` that are left after removing each item of `remove` once. */
const subtract = (from, remove) => {
    const left = [...from];
    for (const item of remove) {
        const index = left.indexOf(item);
        if (index !== -1) left.splice(index, 1);
    }
    return left;
};

/**
 * Compares a file formatted by Prettier alone with the same file formatted
 * with the plugin.
 * @param file the file's path
 * @param plain formatted by Prettier alone
 * @param sorted formatted with the plugin
 * @returns {{ invariant: 'imports' | 'code' | 'markup', detail: string }[]}
 */
export const compareOutputs = (file, plain, sorted) => {
    const before = extractScripts(plain, file);
    const after = extractScripts(sorted, file);
    const violations = [];
    if (before.markup !== after.markup) {
        violations.push({
            invariant: 'markup',
            detail: 'the file changed outside its scripts',
        });
    }
    if (before.scripts.length !== after.scripts.length) {
        violations.push({
            invariant: 'markup',
            detail: `${before.scripts.length} scripts became ${after.scripts.length}`,
        });
        return violations;
    }
    before.scripts.forEach((script, index) => {
        const a = splitScript(script, file);
        const b = splitScript(after.scripts[index], file);
        // as multisets: a duplicated import must stay duplicated
        const lost = subtract(a.imports, b.imports);
        const added = subtract(b.imports, a.imports);
        if (lost.length || added.length) {
            violations.push({
                invariant: 'imports',
                detail: `lost ${JSON.stringify(lost)}, added ${JSON.stringify(added)}`,
            });
        }
        if (a.rest !== b.rest) {
            violations.push({
                invariant: 'code',
                detail: 'code other than imports changed',
            });
        }
    });
    return violations;
};
