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

const specifierKey = (specifier) => {
    const kind = specifier.importKind === 'type' ? 'type ' : '';
    if (specifier.type === 'ImportDefaultSpecifier') {
        return `default as ${specifier.local.name}`;
    }
    if (specifier.type === 'ImportNamespaceSpecifier') {
        return `* as ${specifier.local.name}`;
    }
    const imported = specifier.imported.name ?? specifier.imported.value;
    return `${kind}${imported} as ${specifier.local.name}`;
};

const importKey = (node) => {
    const attributes = (node.attributes ?? node.assertions ?? [])
        .map(({ key, value }) => `${key.name ?? key.value}=${value.value}`)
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
        .map((token) => token.value ?? token.type.label)
        .join(' ');
    return { imports: importNodes.map(importKey).sort(), rest };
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

const collapse = (text) => text.replace(/\s+/g, ' ').trim();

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
    if (collapse(before.markup) !== collapse(after.markup)) {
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
        const lost = a.imports.filter((key) => !b.imports.includes(key));
        const added = b.imports.filter((key) => !a.imports.includes(key));
        if (
            lost.length ||
            added.length ||
            a.imports.length !== b.imports.length
        ) {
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
