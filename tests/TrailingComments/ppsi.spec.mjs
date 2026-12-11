run_spec(__dirname, ['typescript', 'babel-ts'], {
    importOrder: ['^@core/(.*)$', '^[./]'],
    importOrderSeparation: true,
    importOrderSortSpecifiers: true,
    importOrderParserPlugins: ['typescript'],
});
