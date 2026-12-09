run_spec(__dirname, ["typescript", "babel-ts"], {
    importOrder: ['^@core/(.*)$', '^@server/(.*)', '^@ui/(.*)$', '^[./]'],
    importOrderSeparation: true,
    importOrderSideEffects: false,
    importOrderParserPlugins: ['typescript']
});
