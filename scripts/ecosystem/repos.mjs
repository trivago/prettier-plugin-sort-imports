/**
 * The repositories the ecosystem test formats, one or more per supported
 * framework, pinned to a commit so a run is reproducible.
 *
 * - include: directories to fetch and format (a sparse checkout)
 * - extensions: the files to format
 * - maxFiles: cap on the number of files, taken in sorted path order
 * - prettier: extra Prettier options for the repository's files
 * - allow: known violations, as { file, invariant }; they are counted but do
 *   not fail the run
 */
export const repos = [
    {
        name: 'excalidraw',
        framework: 'React (TSX)',
        url: 'https://github.com/excalidraw/excalidraw.git',
        sha: 'd9c9e1cedb295af1f2357394464c486fd66be23f',
        include: ['packages', 'excalidraw-app'],
        extensions: ['.ts', '.tsx'],
        maxFiles: 500,
    },
    {
        name: 'react',
        framework: 'React (Flow)',
        url: 'https://github.com/facebook/react.git',
        sha: '1b7f0e2940856d3bf7aaf4be97b5f236691feec3',
        include: ['packages/shared', 'packages/react/src'],
        extensions: ['.js'],
        maxFiles: 300,
        prettier: { parser: 'flow' },
        // These files mix Flow-only syntax (`?T`, `+name`, `{...}`) with `as`
        // casts. Prettier's flow parser reads both; Babel, which the plugin
        // parses with, has no plugin that does. 6.0.3 fails the same way.
        allow: [
            'packages/react/src/ReactAct.js',
            'packages/react/src/ReactChildren.js',
            'packages/react/src/ReactLazy.js',
            'packages/react/src/ReactLedgers.js',
            'packages/shared/ReactSerializationErrors.js',
            'packages/shared/ReactTypes.js',
        ].map((file) => ({ file, invariant: 'error' })),
    },
    {
        name: 'ng-zorro-antd',
        framework: 'Angular',
        url: 'https://github.com/NG-ZORRO/ng-zorro-antd.git',
        sha: '19e1326c3d823c541cb67cd7700343c099cfc6d3',
        include: ['components/table', 'components/select', 'components/form'],
        extensions: ['.ts'],
        maxFiles: 300,
    },
    {
        name: 'element-plus',
        framework: 'Vue',
        url: 'https://github.com/element-plus/element-plus.git',
        sha: '8eb137f0f70e1412846a2bf45ec9bf1e1dfa72fb',
        include: ['packages/components'],
        extensions: ['.vue'],
        maxFiles: 400,
    },
    {
        name: 'shadcn-svelte',
        framework: 'Svelte',
        url: 'https://github.com/huntabyte/shadcn-svelte.git',
        sha: '7da90a37d6d55912dac175b6eac988e6830f0136',
        include: ['docs/src'],
        extensions: ['.svelte'],
        maxFiles: 400,
    },
    {
        name: 'limber',
        framework: 'Ember',
        url: 'https://github.com/NullVoxPopuli/limber.git',
        sha: '4629e1db490bf9033ae1d9edb2ad6d4ee6c150e1',
        include: ['apps', 'packages'],
        extensions: ['.gjs', '.gts'],
        maxFiles: 400,
    },
];
