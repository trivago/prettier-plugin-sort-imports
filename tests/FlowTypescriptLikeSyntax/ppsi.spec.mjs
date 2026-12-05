// importOrderParserPlugins is left at its default. Babel's flow plugin cannot
// parse newer Flow syntax such as `value as T` or conditional types, which
// its typescript plugin can, so typescript is tried first for Flow files too.
// Only Prettier's flow parser formats this syntax.
run_spec(__dirname, ['flow'], {
    importOrder: ['^@core/(.*)$', '^[./]'],
    importOrderSeparation: true,
});
