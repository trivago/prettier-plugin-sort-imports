// Files with errors the parser recovers from are left unsorted, so
// Prettier formats them as it would without the plugin. An export of a name
// not declared in the file (e.g. a Svelte snippet) is still sorted.
run_spec(__dirname, ['typescript', 'babel-ts'], {
    importOrder: ['^[./]'],
    importOrderSeparation: true,
});
