## Debugging

----

### How to run example in the repository ?
```shell
pnpm run example examples/example.ts --config .prettierrc
```

### How to debug the plugin using node `debugger` ?
You can set a `debugger` anywhere in the code and then use following command:
```shell
pnpm run compile && node --inspect-brk ./node_modules/prettier/bin/prettier.cjs --config .prettierrc --plugin lib/src/index.js --ignore-path= examples/example.ts
```

### How to debug the unit test using `debugger` ?
You can set a `debugger` anywhere in the code and then use following command:

```shell
pnpm exec vitest run --inspect-brk --no-file-parallelism
```
Or, to debug a single unit test file
```shell
pnpm exec vitest run --inspect-brk --no-file-parallelism <name-or-relative-path-of-the-file>
```

### How to run prettier in any codebase using the plugin ?
First, install the `@trivago/prettier-plugin-sort-imports` and then use following command:
```shell
./node_modules/.bin/prettier --write '**/*.{ts,tsx,js}'
```