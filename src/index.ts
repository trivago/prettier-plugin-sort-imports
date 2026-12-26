import type { Parser, ParserOptions, Plugin, SupportOptions } from 'prettier';
import { parsers as acornParsers } from 'prettier/plugins/acorn';
import { parsers as babelParsers } from 'prettier/plugins/babel';
import { parsers as flowParsers } from 'prettier/plugins/flow';
import { parsers as htmlParsers } from 'prettier/plugins/html';
import { parsers as meriyahParsers } from 'prettier/plugins/meriyah';
import { parsers as typescriptParsers } from 'prettier/plugins/typescript';

import { defaultPreprocessor } from './preprocessors/default-processor.js';
import { emberPreprocessor } from './preprocessors/ember-preprocessor.js';
import { createSveltePreprocessor } from './preprocessors/svelte-preprocessor.js';
import { vuePreprocessor } from './preprocessors/vue-preprocessor.js';
import type { PrettierOptions } from './types.js';
import { loadPrettierPlugin } from './utils/load-prettier-plugin.js';

export type {
    ImportOrderParserPlugin,
    PluginConfig,
    PrettierConfig,
} from './plugin-config.js';

/**
 * Prettier passes the resolved options, this plugin's included, to preprocess,
 * but its ParserOptions type cannot know about plugin options.
 */
const withPluginOptions =
    (
        preprocess: (
            code: string,
            options: PrettierOptions & ParserOptions,
        ) => string,
    ): Parser['preprocess'] =>
    (text, options) =>
        preprocess(text, options as PrettierOptions & ParserOptions);

const emberParser = (
    await loadPrettierPlugin('prettier-plugin-ember-template-tag')
)?.parsers?.['ember-template-tag'];
const svelteParser = (await loadPrettierPlugin('prettier-plugin-svelte'))
    ?.parsers?.svelte;

const options: SupportOptions = {
    importOrderExclude: {
        type: 'string',
        category: 'Global',
        array: true,
        default: [{ value: [] }],
        description:
            'Provide a list of glob patterns to exclude from import sorting.',
    },
    importOrder: {
        type: 'string',
        category: 'Global',
        array: true,
        default: [{ value: [] }],
        description: 'Provide an order to sort imports.',
    },
    importOrderCaseInsensitive: {
        type: 'boolean',
        category: 'Global',
        default: false,
        description: 'Provide a case sensitivity boolean flag',
    },
    importOrderParserPlugins: {
        type: 'string',
        category: 'Global',
        array: true,
        // By default, we add ts and jsx as parsers but if users define something
        // we take that option
        default: [{ value: ['typescript', 'jsx'] }],
        description: 'Provide a list of plugins for special syntax',
    },
    importOrderSeparation: {
        type: 'boolean',
        category: 'Global',
        default: false,
        description: 'Should imports be separated by new line?',
    },
    importOrderGroupNamespaceSpecifiers: {
        type: 'boolean',
        category: 'Global',
        default: false,
        description:
            'Should namespace specifiers be grouped at the top of their group?',
    },
    importOrderSortSpecifiers: {
        type: 'boolean',
        category: 'Global',
        default: false,
        description: 'Should specifiers be sorted?',
    },
    importOrderSortExports: {
        type: 'boolean',
        category: 'Global',
        default: false,
        description: 'Should re-exports be sorted too?',
    },
    importOrderSortByLength: {
        type: 'choice',
        category: 'Global',
        default: null,
        choices: [
            { value: 'asc', description: 'will sort from shortest to longest' },
            {
                value: 'desc',
                description: 'will sort from longest to shortest',
            },
            {
                value: null,
                description: 'will disable sorting based on length',
            },
        ],
        description: 'Should imports be sorted by their string length',
    },
    importOrderSideEffects: {
        type: 'boolean',
        category: 'Global',
        default: true,
        description: 'Should side effects be sorted?',
    },
    importOrderImportAttributesKeyword: {
        type: 'choice',
        category: 'Global',
        default: 'with',
        choices: [
            {
                value: 'with',
                description: 'import "..." with { type: "json" }',
            },
            {
                value: 'assert',
                description: 'import "..." assert { type: "json" }',
            },
        ],
        description: 'Provide a keyword for import attributes',
    },
};

const plugin: Plugin = {
    parsers: {
        babel: {
            ...babelParsers.babel,
            preprocess: withPluginOptions(defaultPreprocessor),
        },
        'babel-flow': {
            ...babelParsers['babel-flow'],
            preprocess: withPluginOptions(defaultPreprocessor),
        },
        'babel-ts': {
            ...babelParsers['babel-ts'],
            preprocess: withPluginOptions(defaultPreprocessor),
        },
        flow: {
            ...flowParsers.flow,
            preprocess: withPluginOptions(defaultPreprocessor),
        },
        typescript: {
            ...typescriptParsers.typescript,
            preprocess: withPluginOptions(defaultPreprocessor),
        },
        acorn: {
            ...acornParsers.acorn,
            preprocess: withPluginOptions(defaultPreprocessor),
        },
        espree: {
            ...acornParsers.espree,
            preprocess: withPluginOptions(defaultPreprocessor),
        },
        meriyah: {
            ...meriyahParsers.meriyah,
            preprocess: withPluginOptions(defaultPreprocessor),
        },
        vue: {
            ...htmlParsers.vue,
            preprocess: withPluginOptions(vuePreprocessor),
        },
        ...(svelteParser
            ? {
                  svelte: {
                      ...svelteParser,
                      preprocess: withPluginOptions(
                          createSveltePreprocessor(svelteParser),
                      ),
                  },
              }
            : {}),
        ...(emberParser
            ? {
                  'ember-template-tag': {
                      ...emberParser,
                      preprocess: withPluginOptions(emberPreprocessor),
                  },
              }
            : {}),
    },
    options,
};

export default plugin;
