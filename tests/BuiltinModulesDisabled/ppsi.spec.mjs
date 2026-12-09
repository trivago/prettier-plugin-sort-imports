run_spec(__dirname, ['typescript', 'babel-ts'], {
    importOrder: ['^[./]'],
    importOrderParserPlugins: ['typescript']
});