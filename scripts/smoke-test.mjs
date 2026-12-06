/**
 * Smoke test for the published package: builds and packs the plugin, installs
 * the tarball into a fresh project the way a user would (with npm, outside
 * this workspace), formats a file with it, and type-checks a TypeScript file
 * that uses its exported types.
 *
 * Usage: node scripts/smoke-test.mjs [prettier version range, default "3"]
 */
import { execFileSync, execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const prettierVersion = process.argv[2] ?? '3';
const repoRoot = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    '..',
);
const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ppsi-smoke-'));
const isWindows = process.platform === 'win32';

const fail = (message) => {
    throw new Error(message);
};

/**
 * Quotes an argument for a cmd.exe command line. cmd.exe expands `%VAR%` and
 * treats `"` specially even inside quotes, so refuse those instead of guessing.
 */
const quoteForCmd = (arg) => {
    if (/["%]/.test(arg))
        fail(`cannot safely pass argument to cmd.exe: ${arg}`);
    return /[\s&|<>^()]/.test(arg) ? `"${arg}"` : arg;
};

/**
 * Runs a command without a shell. On Windows, npm and pnpm are `.cmd` shims,
 * which Node only runs through a shell; there the command line is built with
 * every argument quoted, because Node joins arguments unescaped (DEP0190).
 * Node itself (process.execPath) is an executable and never needs a shell.
 */
const run = (cmd, args, cwd) => {
    const needsShell = isWindows && cmd !== process.execPath;
    const options = {
        cwd,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'inherit'],
    };
    const commandLine = needsShell
        ? [cmd, ...args].map(quoteForCmd).join(' ')
        : undefined;
    try {
        return needsShell
            ? execSync(commandLine, options)
            : execFileSync(cmd, args, options);
    } catch (error) {
        // stderr is inherited; stdout (where tsc reports errors) is captured
        fail(`command failed: ${cmd} ${args.join(' ')}\n${error.stdout ?? ''}`);
    }
};

try {
    // 1. Pack (pnpm pack builds via the prepare script), and make sure only
    //    runtime files end up in the tarball.
    const pack = JSON.parse(
        run(
            'pnpm',
            ['pack', '--pack-destination', workDir, '--json'],
            repoRoot,
        ),
    );
    const packedFiles = pack.files.map((file) => file.path);
    const unexpected = packedFiles.filter(
        (file) =>
            file.includes('__tests__') ||
            !/^(lib\/|package\.json$|README\.md$|LICENSE$|CHANGELOG\.md$)/.test(
                file,
            ),
    );
    if (unexpected.length > 0) {
        fail(`unexpected files in package:\n  ${unexpected.join('\n  ')}`);
    }
    // the "types" entry in package.json must point at a packed file
    const missing = ['lib/src/index.js', 'lib/src/index.d.ts'].filter(
        (file) => !packedFiles.includes(file),
    );
    if (missing.length > 0) {
        fail(`missing files in package: ${missing.join(', ')}`);
    }
    console.log(`✓ package contains ${packedFiles.length} expected files`);

    // 2. Install the tarball into a fresh project.
    fs.writeFileSync(
        path.join(workDir, 'package.json'),
        JSON.stringify({ name: 'smoke', private: true, type: 'module' }),
    );
    run(
        'npm',
        [
            'install',
            '--no-audit',
            '--no-fund',
            '--loglevel=error',
            `prettier@${prettierVersion}`,
            pack.filename,
        ],
        workDir,
    );
    const installedPrettier = JSON.parse(
        fs.readFileSync(
            path.join(workDir, 'node_modules/prettier/package.json'),
            'utf8',
        ),
    ).version;

    // 3. Format an unsorted file with the installed plugin.
    fs.writeFileSync(
        path.join(workDir, '.prettierrc'),
        JSON.stringify({
            plugins: ['@trivago/prettier-plugin-sort-imports'],
            importOrder: ['^@core/(.*)$', '^[./]'],
            importOrderSeparation: true,
            importOrderSortSpecifiers: true,
            singleQuote: true,
        }),
    );
    fs.writeFileSync(
        path.join(workDir, 'input.ts'),
        [
            "import { b, a } from './local';",
            "import { logger } from '@core/logger';",
            "import { readFile } from 'node:fs';",
            "import React from 'react';",
            '',
            'export const x = 1;',
            '',
        ].join('\n'),
    );
    const formatted = run(
        process.execPath,
        [
            path.join('node_modules', 'prettier', 'bin', 'prettier.cjs'),
            'input.ts',
        ],
        workDir,
    );
    const expected = [
        "import { readFile } from 'node:fs';",
        "import React from 'react';",
        '',
        "import { logger } from '@core/logger';",
        '',
        "import { a, b } from './local';",
        '',
        'export const x = 1;',
        '',
    ].join('\n');
    if (formatted !== expected) {
        fail(
            `unexpected output with prettier ${installedPrettier}:\n${formatted}\nexpected:\n${expected}`,
        );
    }
    console.log(`✓ imports sorted with prettier ${installedPrettier}`);

    // 4. Type-check a TypeScript file that uses the package's types the way a
    //    user would, with the repository's TypeScript.
    fs.writeFileSync(
        path.join(workDir, 'consumer.ts'),
        [
            "import plugin, { type ImportOrderParserPlugin, type PluginConfig, type PrettierConfig } from '@trivago/prettier-plugin-sort-imports';",
            "import type { Plugin } from 'prettier';",
            '',
            'export const asPlugin: Plugin = plugin;',
            "export const parserPlugins: ImportOrderParserPlugin[] = ['typescript', 'jsx', '[\"decorators\", { \"decoratorsBeforeExport\": true }]'];",
            "export const pluginConfig: PluginConfig = { importOrder: ['^[./]'], importOrderParserPlugins: parserPlugins, importOrderImportAttributesKeyword: 'assert' };",
            'export const prettierConfig: PrettierConfig = { ...pluginConfig, semi: false };',
            'export const removedValue: PluginConfig = {',
            '    importOrder: [],',
            '    // @ts-expect-error "with-legacy" is not a valid value',
            "    importOrderImportAttributesKeyword: 'with-legacy',",
            '};',
            '',
        ].join('\n'),
    );
    const tsc = path.join(repoRoot, 'node_modules', 'typescript', 'bin', 'tsc');
    const resolutions = [
        ['nodenext', 'nodenext'],
        ['esnext', 'bundler'],
        ['commonjs', 'node10'],
    ];
    for (const [module, moduleResolution] of resolutions) {
        run(
            process.execPath,
            [
                tsc,
                '--noEmit',
                '--strict',
                '--esModuleInterop',
                '--target',
                'es2022',
                '--module',
                module,
                '--moduleResolution',
                moduleResolution,
                'consumer.ts',
            ],
            workDir,
        );
    }
    console.log(
        `✓ types check with ${resolutions.map(([, r]) => r).join(', ')} resolution`,
    );
} catch (error) {
    console.error(`✗ ${error.message}`);
    process.exitCode = 1;
} finally {
    fs.rmSync(workDir, { recursive: true, force: true });
}
