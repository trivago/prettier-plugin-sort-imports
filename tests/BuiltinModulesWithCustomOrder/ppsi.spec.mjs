run_spec(__dirname, ['typescript', 'babel-ts'], {
    importOrder: ['<BUILTIN_MODULES>', '<THIRD_PARTY_MODULES>', '^[./]'],
    importOrderParserPlugins: ['typescript']
});