run_spec(__dirname, ["typescript", "babel-ts"], {
    importOrder: ['^@core/(.*)$', '^@server/(.*)', '^@ui/(.*)$', '^[./]'],
    importOrderSeparation: false,
    importOrderSideEffects: false,
    importOrderParserPlugins: ['typescript'],
    importOrderImportAttributesKeyword: 'with',
});
