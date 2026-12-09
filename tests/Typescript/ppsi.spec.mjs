run_spec(__dirname, ["typescript", "babel-ts"], {
    importOrder: ['^@core/(.*)$', '^@server/(.*)', '^@ui/(.*)$', '^[./]'],
    importOrderSeparation: true,
    importOrderParserPlugins : ['typescript', 'decorators-legacy', 'classProperties']
});
