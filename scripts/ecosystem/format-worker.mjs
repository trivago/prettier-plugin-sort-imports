/**
 * Formats a list of files with the Prettier installed in a project, with or
 * without a build of this plugin, and writes the results as JSON. It runs as
 * its own process so that two builds of the plugin never share a module graph.
 *
 * Usage: node format-worker.mjs <job.json>
 * Job: { projectDir, plugin, options, files, output }
 *   projectDir: where prettier and the framework plugins are resolved from
 *   plugin: path of the plugin build to load, or null for Prettier alone
 * Result: { [file]: { output, stable } | { error } }, where stable says whether
 * formatting the output again gives the same output
 */
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const job = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const require = createRequire(path.join(job.projectDir, 'package.json'));
const load = async (specifier) => {
    const module = await import(pathToFileURL(require.resolve(specifier)).href);
    return module.default ?? module;
};

const prettier = await load('prettier');
const plugin = job.plugin
    ? (await import(pathToFileURL(job.plugin).href)).default
    : null;

// the framework plugins a file extension needs, loaded on first use
const frameworkPlugins = {
    '.svelte': 'prettier-plugin-svelte',
    '.gjs': 'prettier-plugin-ember-template-tag',
    '.gts': 'prettier-plugin-ember-template-tag',
};
const loaded = new Map();
const pluginsFor = async (file) => {
    const name = frameworkPlugins[path.extname(file)];
    if (name && !loaded.has(name)) loaded.set(name, await load(name));
    return [...(name ? [loaded.get(name)] : []), ...(plugin ? [plugin] : [])];
};

const firstLine = (error) => String(error?.message ?? error).split('\n')[0];

const results = {};
// time of the first pass only, to compare runs with and without the plugin
let milliseconds = 0;
for (const file of job.files) {
    const options = {
        ...job.prettier,
        ...(plugin ? job.options : {}),
        filepath: file,
        plugins: await pluginsFor(file),
    };
    const result = {};
    const source = fs.readFileSync(file, 'utf8');
    const started = performance.now();
    try {
        result.output = await prettier.format(source, options);
        milliseconds += performance.now() - started;
        // also without the plugin: Prettier itself is not always stable
        try {
            const again = await prettier.format(result.output, options);
            result.stable = again === result.output;
        } catch (error) {
            result.stable = false;
            result.secondPassError = firstLine(error);
        }
    } catch (error) {
        milliseconds += performance.now() - started;
        result.error = firstLine(error);
    }
    results[file] = result;
}
fs.writeFileSync(job.output, JSON.stringify({ milliseconds, results }));
