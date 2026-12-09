run_spec(__dirname, ['typescript', 'babel-ts'], {
    importOrder: [
        '^@core/(.*)$',
        '^@server/(.*)',
        '^@ui/(.*)$',
        '<THIRD_PARTY_MODULES>',
        '^[./]',
    ],
    importOrderSeparation: true,
    importOrderParserPlugins: ['typescript'],
});
