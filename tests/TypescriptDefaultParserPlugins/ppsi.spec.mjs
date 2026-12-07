// importOrderParserPlugins is left at its default (typescript and jsx). The
// jsx plugin reads `<T>value` as an element, so the plugin parses again
// without it.
run_spec(__dirname, ['typescript', 'babel-ts'], {
    importOrder: ['^@core/(.*)$', '^[./]'],
    importOrderSeparation: true,
});
