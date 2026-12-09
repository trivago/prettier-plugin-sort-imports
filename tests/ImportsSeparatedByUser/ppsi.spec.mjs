run_spec(__dirname, ["typescript", "babel-ts"], {
    importOrder: ['^@core/(.*)$', '^@server/(.*)', '<SEPARATOR>', '^@ui/(.*)$', '^[./]'],
    importOrderSeparation: true,
    importOrderParserPlugins: ['typescript']
});
