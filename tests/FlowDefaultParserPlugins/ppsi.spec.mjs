// importOrderParserPlugins is left at its default (typescript and jsx), which
// cannot parse Flow syntax: the plugin parses again as Flow.
run_spec(__dirname, ['flow', 'babel-flow'], {
    importOrder: ['^@core/(.*)$', '^[./]'],
    importOrderSeparation: true,
});
