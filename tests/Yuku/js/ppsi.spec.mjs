import plugin from '../../../src/index.js';

run_spec(__dirname, ['yuku'], {
    importOrder: ['^@core/(.*)$', '^@server/(.*)', '^@ui/(.*)$', '^[./]'],
    importOrderSeparation: true,
    importOrderSortSpecifiers: true,
    plugins: ['@prettier/plugin-yuku', plugin],
});
