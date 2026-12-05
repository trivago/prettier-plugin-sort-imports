run_spec(__dirname, ["babel", "flow", "babel-flow", "acorn", "espree", "meriyah"], {
    importOrder: ['^@core/(.*)$', '^@server/(.*)', '^@ui/(.*)$', '^[./]'],
    importOrderSeparation: true,
});
