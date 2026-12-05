// importOrderParserPlugins is left at its default (typescript and jsx), which
// cannot parse decorators: the plugin adds the decorators plugin itself.
run_spec(__dirname, ['typescript', 'babel-ts'], {
    importOrder: ['^@core/(.*)$', '^[./]'],
    importOrderSeparation: true,
});
