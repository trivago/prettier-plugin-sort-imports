run_spec(__dirname, ['typescript', 'babel-ts'], {
    importOrder: ['^@core/(.*)$', '^@server/(.*)', '^@ui/(.*)$', '^[./]'],
    importOrderParserPlugins: ['typescript']
});
