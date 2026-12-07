/**
 * Ecosystem test: formats real repositories, one or more per supported
 * framework, with the built plugin and checks what unit fixtures cannot:
 * that on code nobody wrote for this plugin it only ever reorders imports.
 *
 * For every file, compared with Prettier alone, the plugin must
 * - not fail where Prettier formats the file ("error"),
 * - give the same output when its output is formatted again, where Prettier
 *   alone does ("idempotence"),
 * - keep the same set of imports ("imports"),
 * - leave all other code ("code") and everything outside the scripts of a
 *   Vue or Svelte file ("markup") as it was.
 * A changed file that cannot be compared also fails ("unchecked").
 *
 * Usage: node scripts/ecosystem-test.mjs [options] [repository name...]
 *   --baseline <version>  also format with that published version and report
 *                         the files whose output differs (not a failure)
 *   --list                print the repositories and exit
 *
 * Repositories are fetched once into ECOSYSTEM_CACHE (default: a folder in
 * the system's temporary directory). Build the plugin first (pnpm compile).
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { compareOutputs } from './ecosystem/invariants.mjs';
import { repos } from './ecosystem/repos.mjs';

const scriptsDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptsDir, '..');
const cacheDir =
    process.env.ECOSYSTEM_CACHE ?? path.join(os.tmpdir(), 'ppsi-ecosystem');
const pluginBuild = path.join(repoRoot, 'lib', 'src', 'index.js');
const worker = path.join(scriptsDir, 'ecosystem', 'format-worker.mjs');
const isWindows = process.platform === 'win32';

// One configuration for every repository: what matters is that imports move.
const pluginOptions = {
    importOrder: [
        '<BUILTIN_MODULES>',
        '<THIRD_PARTY_MODULES>',
        '^[@~]/',
        '^[./]',
    ],
    importOrderSeparation: true,
    importOrderSortSpecifiers: true,
};
const MAX_FILE_BYTES = 200_000;
const SKIPPED_DIRECTORIES = new Set(['node_modules', 'dist', 'build', '.git']);

const args = process.argv.slice(2);
const takeOption = (name) => {
    const index = args.indexOf(name);
    if (index === -1) return undefined;
    const [, value] = args.splice(index, 2);
    if (!value) throw new Error(`${name} needs a value`);
    return value;
};
const baselineVersion = takeOption('--baseline');
if (args.includes('--list')) {
    for (const repo of repos) {
        console.log(`${repo.name.padEnd(16)} ${repo.framework}`);
    }
    process.exit(0);
}
const unknown = args.filter((name) => !repos.some((r) => r.name === name));
if (unknown.length > 0) {
    throw new Error(`unknown repository: ${unknown.join(', ')} (see --list)`);
}
const selected = args.length
    ? repos.filter((repo) => args.includes(repo.name))
    : repos;

const run = (command, commandArgs, cwd) =>
    execFileSync(command, commandArgs, {
        cwd,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'inherit'],
        // npm is a .cmd shim on Windows, which only runs through a shell
        shell: isWindows && command === 'npm',
    });

/** Fetches the repository's pinned commit, only the included directories. */
const fetchRepo = (repo) => {
    const dir = path.join(
        cacheDir,
        'repos',
        `${repo.name}-${repo.sha.slice(0, 12)}`,
    );
    // the marker also records the included directories, so a changed list
    // is fetched again and not silently read from the old checkout
    const marker = path.join(dir, '.ecosystem-fetched');
    const stamp = JSON.stringify([repo.sha, repo.include]);
    if (fs.existsSync(marker) && fs.readFileSync(marker, 'utf8') === stamp) {
        return dir;
    }
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    run('git', ['init', '--quiet'], dir);
    run('git', ['remote', 'add', 'origin', repo.url], dir);
    run('git', ['sparse-checkout', 'set', '--cone', ...repo.include], dir);
    run(
        'git',
        [
            'fetch',
            '--quiet',
            '--depth',
            '1',
            '--filter=blob:none',
            'origin',
            repo.sha,
        ],
        dir,
    );
    run('git', ['checkout', '--quiet', 'FETCH_HEAD'], dir);
    fs.writeFileSync(marker, stamp);
    return dir;
};

const listFiles = (repo, dir) => {
    const files = [];
    const walk = (current) => {
        for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
            const entryPath = path.join(current, entry.name);
            if (entry.isDirectory()) {
                if (!SKIPPED_DIRECTORIES.has(entry.name)) walk(entryPath);
            } else if (
                entry.isFile() &&
                repo.extensions.some((extension) =>
                    entry.name.endsWith(extension),
                ) &&
                fs.statSync(entryPath).size <= MAX_FILE_BYTES
            ) {
                files.push(entryPath);
            }
        }
    };
    for (const include of repo.include) {
        const includePath = path.join(dir, include);
        if (fs.existsSync(includePath)) walk(includePath);
    }
    return files.sort().slice(0, repo.maxFiles ?? Infinity);
};

/** Formats the files in a worker process and returns its results. */
const format = (label, job) => {
    // a folder of its own, so runs that share the cache cannot read each
    // other's job or result
    const jobDir = fs.mkdtempSync(path.join(os.tmpdir(), `ppsi-${label}-`));
    try {
        const jobFile = path.join(jobDir, 'job.json');
        const output = path.join(jobDir, 'result.json');
        fs.writeFileSync(jobFile, JSON.stringify({ ...job, output }));
        run(process.execPath, [worker, jobFile], repoRoot);
        return JSON.parse(fs.readFileSync(output, 'utf8'));
    } finally {
        fs.rmSync(jobDir, { recursive: true, force: true });
    }
};

/**
 * Installs a published version of the plugin next to the same Prettier and
 * framework packages this workspace uses, and returns its directory and entry.
 */
const installBaseline = (version) => {
    const name = '@trivago/prettier-plugin-sort-imports';
    const require = createRequire(path.join(repoRoot, 'package.json'));
    const versionOf = (dependency) => {
        // some packages do not export their package.json; read it from disk
        let current = path.dirname(require.resolve(dependency));
        while (!fs.existsSync(path.join(current, 'package.json'))) {
            current = path.dirname(current);
        }
        const manifest = JSON.parse(
            fs.readFileSync(path.join(current, 'package.json'), 'utf8'),
        );
        return `${dependency}@${manifest.version}`;
    };
    const dependencies = [
        'prettier',
        'svelte',
        'prettier-plugin-svelte',
        '@vue/compiler-sfc',
        'prettier-plugin-ember-template-tag',
    ].map(versionOf);
    // The folder name holds every version, so an upgrade of Prettier or a
    // framework package in this workspace gets a fresh baseline install.
    const key = createHash('sha256')
        .update(dependencies.join(' '))
        .digest('hex')
        .slice(0, 12);
    const dir = path.join(cacheDir, `baseline-${version}-${key}`);
    if (!fs.existsSync(path.join(dir, 'node_modules', name))) {
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(
            path.join(dir, 'package.json'),
            JSON.stringify({ name: 'baseline', private: true, type: 'module' }),
        );
        run(
            'npm',
            [
                'install',
                '--no-audit',
                '--no-fund',
                '--loglevel=error',
                `${name}@${version}`,
                ...dependencies,
            ],
            dir,
        );
    }
    const packageDir = path.join(dir, 'node_modules', name);
    const manifest = JSON.parse(
        fs.readFileSync(path.join(packageDir, 'package.json'), 'utf8'),
    );
    return { dir, plugin: path.join(packageDir, manifest.main) };
};

const isAllowed = (repo, relative, invariant) =>
    (repo.allow ?? []).some(
        (entry) => entry.file === relative && entry.invariant === invariant,
    );

const checkRepo = (repo, baseline) => {
    const dir = fetchRepo(repo);
    const files = listFiles(repo, dir);
    const job = {
        files,
        prettier: repo.prettier ?? {},
        options: pluginOptions,
    };
    const plain = format('plain', {
        ...job,
        projectDir: repoRoot,
        plugin: null,
    });
    const sorted = format('plugin', {
        ...job,
        projectDir: repoRoot,
        plugin: pluginBuild,
    });
    const previous = baseline
        ? format('baseline', {
              ...job,
              projectDir: baseline.dir,
              plugin: baseline.plugin,
          })
        : null;

    const summary = {
        files: files.length,
        unformattable: 0,
        changed: 0,
        violations: [],
        allowed: [],
        differsFromBaseline: [],
    };
    for (const file of files) {
        const relative = path.relative(dir, file).split(path.sep).join('/');
        const before = plain.results[file];
        const after = sorted.results[file];
        const report = (invariant, detail) =>
            (isAllowed(repo, relative, invariant)
                ? summary.allowed
                : summary.violations
            ).push({ file: relative, invariant, detail });

        if (previous) {
            const old = previous.results[file];
            if ((old.output ?? old.error) !== (after.output ?? after.error)) {
                summary.differsFromBaseline.push(relative);
            }
        }
        if (before.error) {
            // Prettier itself cannot format the file: nothing to compare with
            summary.unformattable++;
            continue;
        }
        if (after.error) {
            report('error', after.error);
            continue;
        }
        // only when Prettier alone is stable on the file
        if (after.stable === false && before.stable !== false) {
            report(
                'idempotence',
                after.secondPassError ?? 'second pass differs',
            );
        }
        if (after.output === before.output) continue;
        summary.changed++;
        try {
            for (const { invariant, detail } of compareOutputs(
                file,
                before.output,
                after.output,
            )) {
                report(invariant, detail);
            }
        } catch (error) {
            // a changed file that could not be compared is not known to be
            // right, so it fails the run like any other violation
            report('unchecked', String(error.message).split('\n')[0]);
        }
    }
    const overhead = Math.round(
        (100 * (sorted.milliseconds - plain.milliseconds)) / plain.milliseconds,
    );
    return { ...summary, overhead };
};

if (!fs.existsSync(pluginBuild)) {
    throw new Error('the plugin is not built: run "pnpm compile" first');
}
fs.mkdirSync(cacheDir, { recursive: true });
const baseline = baselineVersion ? installBaseline(baselineVersion) : null;

let failed = false;
const report = {};
for (const repo of selected) {
    const result = checkRepo(repo, baseline);
    report[repo.name] = result;
    const ok = result.violations.length === 0;
    failed ||= !ok;
    console.log(
        `${ok ? '✓' : '✗'} ${repo.name} (${repo.framework}): ${result.files} files, ` +
            `${result.changed} changed by the plugin, ` +
            `${result.violations.length} violations` +
            (result.allowed.length ? `, ${result.allowed.length} known` : '') +
            (result.unformattable
                ? `, ${result.unformattable} Prettier cannot format`
                : '') +
            `, time +${result.overhead}%`,
    );
    for (const { file, invariant, detail } of result.violations.slice(0, 10)) {
        console.log(`    ${invariant}: ${file}\n      ${detail}`);
    }
    if (baseline) {
        const differs = result.differsFromBaseline;
        console.log(
            `    differs from ${baselineVersion}: ${differs.length} files` +
                (differs.length
                    ? ` (${differs.slice(0, 5).join(', ')}${differs.length > 5 ? ', …' : ''})`
                    : ''),
        );
    }
}
const reportFile = path.join(cacheDir, 'report.json');
fs.writeFileSync(reportFile, JSON.stringify(report, null, 2));
console.log(`\nfull report: ${reportFile}`);
if (failed) process.exitCode = 1;
