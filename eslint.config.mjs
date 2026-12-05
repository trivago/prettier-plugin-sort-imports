import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig(
    // fixtures under tests/ are deliberately unformatted inputs
    globalIgnores([
        'lib/',
        'examples/',
        'tests/**/*',
        // un-ignore the directories, or ESLint never looks inside them
        '!tests/**/*/',
        '!tests/**/*.spec.mjs',
    ]),
    js.configs.recommended,
    tseslint.configs.recommended,
    {
        languageOptions: { globals: globals.node },
    },
    {
        // test specs and the setup file use Vitest globals and run_spec
        files: ['tests/**/*.spec.mjs', 'test-setup/**', 'src/**/__tests__/**'],
        languageOptions: {
            globals: { ...globals.vitest, run_spec: 'readonly' },
        },
    },
);
