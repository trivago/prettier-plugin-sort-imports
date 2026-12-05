// The parser recovers from some errors, and Prettier formats such code. The
// imports at the top level are still sorted; an import the parser recovered
// from elsewhere, such as inside a block, stays where it is.
run_spec(__dirname, ['typescript', 'babel-ts'], {
    importOrder: ['^[./]'],
    importOrderSeparation: true,
});
