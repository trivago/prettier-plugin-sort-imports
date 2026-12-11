## Changelog


---
### 7.1.0 (unreleased)

#### Formatting changes you may see
This is a bug fix, but it changes files that have a comment at the end of an import line:
- A comment at the end of a line stays on that line and moves with what precedes it: `import a from 'a'; // comment`, or `a, // comment` inside the braces. Before, it was moved to a line of its own, often above a different import.
- A comment at the end of a line of code between two imports stays with that code. Before, it was moved above the next import.

#### Bug fixes
- **Keep comments at the end of a line with their import or specifier** [#444](https://github.com/trivago/prettier-plugin-sort-imports/pull/444), [#335](https://github.com/trivago/prettier-plugin-sort-imports/issues/335), [#338](https://github.com/trivago/prettier-plugin-sort-imports/issues/338), [#149](https://github.com/trivago/prettier-plugin-sort-imports/issues/149) - Comments such as `// eslint-disable-line` after an import, or after a name inside the braces, were moved to their own line or to another import, where they no longer applied.

### 7.0.0

See the [migration guide](./docs/MIGRATION.md).

#### Breaking Changes
- **`exports` map** - Only the package entry and `package.json` can be imported. Imports of files inside the package (for example `@trivago/prettier-plugin-sort-imports/lib/src/index.js`) now fail with `ERR_PACKAGE_PATH_NOT_EXPORTED`; load the plugin by name instead.
- **`importOrderImportAttributesKeyword` is validated** - It accepts only `"with"` or `"assert"`; other values, including typos that were silently treated as `"with"`, are rejected by Prettier.
- **`"with-legacy"` removed** - The `with type: "json"` syntax it produced cannot be parsed by any Prettier parser, so it made formatting fail on every file with import attributes.
- **Prettier 3 required** [#424](https://github.com/trivago/prettier-plugin-sort-imports/pull/424) - The `prettier` peer range is now `3.x`. Prettier 2 has not worked since v5.0.0; stay on v4.x if you need it.

#### Refactoring
- **Type definitions are generated from source** - `PluginConfig`, `PrettierConfig` and `ImportOrderParserPlugin` are unchanged; the default export is now typed as a Prettier `Plugin`.

### 6.1.2

#### Bug fixes
- **Allow `prettier-plugin-svelte` 4.x** [#426](https://github.com/trivago/prettier-plugin-sort-imports/pull/426) by [@NginxL](https://github.com/NginxL) - The optional peer range is now `3.x || 4.x`, so projects on 4.x no longer get an unmet peer dependency warning. It was listed under 6.1.1 by mistake: 6.1.1 still declares `3.x`.

### 6.1.1

#### Bug fixes
- **`<BUILTIN_MODULES>` recognises prefix-only built-ins on Node 20 and 22** [#418](https://github.com/trivago/prettier-plugin-sort-imports/pull/418) by [@tlq5l](https://github.com/tlq5l) - Modules that only exist with the `node:` prefix, such as `node:test` and `node:test/reporters`, were sorted as third-party modules on Node versions before 23.5.

#### Chores
- **Fix the formatting of a note in the README** [#403](https://github.com/trivago/prettier-plugin-sort-imports/pull/403) by [@WuMingDao](https://github.com/WuMingDao)

### 6.1.0

#### Formatting changes you may see
These are bug fixes, but they can change files that were already formatted with 6.0:
- With the `babel-ts`, `babel-flow`, `acorn`, `espree` or `meriyah` parsers, imports are now sorted. Before, they were left as they were.
- With `importOrderParserPlugins` left at its default, files with decorators or `<T>value` type assertions are sorted, and so are files with Flow syntax. Before, formatting such files failed until the option was set. If you set the option to exactly `["typescript", "jsx"]`, it is treated as the default.
- In Ember `.gjs`/`.gts` files, header comments and directives (such as `"use strict"`) stay above the imports.
- With `importOrderSortByLength`, imports of the same length that differ only in case are ordered like the rest of the plugin, following `importOrderCaseInsensitive`: with `false`, `./B` comes before `./a`.
- An `import` inside a block or inside a Flow `declare module` stays where it is. Before, it was moved to the top of the file.

#### Bug fixes
- **Sort imports with the `babel-ts`, `babel-flow`, `acorn`, `espree` and `meriyah` parsers** [#427](https://github.com/trivago/prettier-plugin-sort-imports/pull/427) - These parsers left imports unsorted.
- **Flow files and decorators work without `importOrderParserPlugins`** [#427](https://github.com/trivago/prettier-plugin-sort-imports/pull/427) - With the option left at its default, the plugin also enables Babel's `decorators` and `decoratorAutoAccessors` plugins, and code that does not parse that way is parsed again without `jsx` (for `<T>value`) and then as Flow. Before, decorators, such assertions and Flow syntax such as `?string` made formatting fail until the option was set.
- **Svelte: replace script blocks by offset** [#427](https://github.com/trivago/prettier-plugin-sort-imports/pull/427) - An instance script before a module script failed to format, and `$&` or `$'` in an import path corrupted the script.
- **Vue: replace script blocks by offset** [#427](https://github.com/trivago/prettier-plugin-sort-imports/pull/427) - When the script's text also appeared in the template, the template was rewritten instead.
- **Sort only top-level imports** [#427](https://github.com/trivago/prettier-plugin-sort-imports/pull/427) - An import inside a block or a Flow `declare module` was moved to the top of the file, and duplicate declarations made formatting throw.
- **Ember: keep header comments and directives above the imports** [#427](https://github.com/trivago/prettier-plugin-sort-imports/pull/427)
- **Ember: ignore `import` lines inside `<template>` blocks** [#430](https://github.com/trivago/prettier-plugin-sort-imports/pull/430) - An `import` line in a code sample inside a template was moved to the top of the file, or made formatting fail with a duplicate declaration.
- **`importOrderSortByLength` respects `importOrderCaseInsensitive`** [#427](https://github.com/trivago/prettier-plugin-sort-imports/pull/427) - Same-length paths that differ only in case may sort differently.
- **Clearer error for an invalid `importOrder` pattern** [#427](https://github.com/trivago/prettier-plugin-sort-imports/pull/427) - The message now names `importOrder`.
- **Stop publishing tests and dev files** [#424](https://github.com/trivago/prettier-plugin-sort-imports/pull/424)

#### Performance improvements
- **Load `svelte/compiler` and `@vue/compiler-sfc` on first use** [#428](https://github.com/trivago/prettier-plugin-sort-imports/pull/428) - Runs that format no `.svelte` or `.vue` files don't load them.
- **Skip code without imports** [#427](https://github.com/trivago/prettier-plugin-sort-imports/pull/427) - Code that does not contain `import` is no longer parsed by the plugin.
- **Vue: no source maps** [#428](https://github.com/trivago/prettier-plugin-sort-imports/pull/428) - `.vue` files are read without building source maps.
- **Compile `importOrder` patterns once per sort** [#427](https://github.com/trivago/prettier-plugin-sort-imports/pull/427)
- **Find imports without walking the whole file** [#427](https://github.com/trivago/prettier-plugin-sort-imports/pull/427) - Most of the time the plugin added to formatting a large file went into this walk.

#### Refactoring
- **Drop `lodash-es`; no shared natural-sort state; no type casts** [#428](https://github.com/trivago/prettier-plugin-sort-imports/pull/428)
- **Migrate to pnpm; CI runs type-check, lint, format check, build and a package smoke test** [#423](https://github.com/trivago/prettier-plugin-sort-imports/pull/423), [#424](https://github.com/trivago/prettier-plugin-sort-imports/pull/424), [#428](https://github.com/trivago/prettier-plugin-sort-imports/pull/428)

### 6.0.3

#### Bug fixes
- **Update dependencies to resolve npm audit findings** [#416](https://github.com/trivago/prettier-plugin-sort-imports/pull/416) by [@szanuje](https://github.com/szanuje)

### 6.0.2

#### Bug fixes
- **Fix recognising mandatory prefix built-in imports** [#389](https://github.com/trivago/prettier-plugin-sort-imports/pull/389) by [@TomFryersMidsummer](https://github.com/TomFryersMidsummer) - Fixed detection of Node.js built-in modules that are only accessible with the `node:` prefix (like `node:test`, `node:sqlite`) to be correctly recognized when using `<BUILTIN_MODULES>` placeholder

### 6.0.1

#### Bug fixes
- **Fix Svelte export snippet parsing** [#390](https://github.com/trivago/prettier-plugin-sort-imports/issues/390) - Fixed by adding support for new Svelte snippet syntax

### 6.0.0

#### Breaking Changes
- **Switch to ESM** [#366](https://github.com/trivago/prettier-plugin-sort-imports/pull/366) by [@RobbieTheWagner](https://github.com/RobbieTheWagner) - The plugin now uses ES modules instead of CommonJS
- **Require Node >= 20.x** [#367](https://github.com/trivago/prettier-plugin-sort-imports/pull/367) by [@RobbieTheWagner](https://github.com/RobbieTheWagner) - Drop support for Node.js versions below 20
- **Switch to vitest** [#370](https://github.com/trivago/prettier-plugin-sort-imports/pull/370) by [@RobbieTheWagner](https://github.com/RobbieTheWagner) - Replaced Jest with Vitest for better ESM support

#### New features
- **Ember.js gjs/gts support** [#377](https://github.com/trivago/prettier-plugin-sort-imports/pull/377) by [@NullVoxPopuli](https://github.com/NullVoxPopuli) and [@RobbieTheWagner](https://github.com/RobbieTheWagner) - Add support for Ember.js gjs/gts file formats with namespace and named type imports
- **`<BUILTIN_MODULES>` placeholder** [#381](https://github.com/trivago/prettier-plugin-sort-imports/pull/381) by [@sdotson](https://github.com/sdotson) - Add support for sorting Node.js builtin modules to a specific position using `<BUILTIN_MODULES>` placeholder in `importOrder`
- **`<SEPARATOR>` placeholder** [#339](https://github.com/trivago/prettier-plugin-sort-imports/pull/339) - Add `<SEPARATOR>` keyword for fine-grained control over import group separation when `importOrderSeparation` is enabled
- **Sort by length option** [#224](https://github.com/trivago/prettier-plugin-sort-imports/pull/224) by [@KLewin23](https://github.com/KLewin23) - Add option to sort imports by import statement length
- **`importOrderExclude` option** [#384](https://github.com/trivago/prettier-plugin-sort-imports/pull/384) by [@RyderKishan](https://github.com/RyderKishan) - Add support for excluding specific files from import sorting using glob patterns
- **Expand `sort-imports-ignore` detection** [#358](https://github.com/trivago/prettier-plugin-sort-imports/pull/358) by [@ckwalsh](https://github.com/ckwalsh) - Improved detection of `sort-imports-ignore` comments throughout the file, not just at line 1

#### Performance improvements
- **Improve `removeNodesFromOriginalCode()` performance** [#356](https://github.com/trivago/prettier-plugin-sort-imports/pull/356) by [@ckwalsh](https://github.com/ckwalsh) - Replace RegExp logic with string slices for better performance

#### Refactoring
- **Stop rerendering directives** [#357](https://github.com/trivago/prettier-plugin-sort-imports/pull/357) by [@ckwalsh](https://github.com/ckwalsh) - Inject imports instead of re-rendering directives to better preserve whitespace and reduce formatting conflicts
- **Stop ignoring exceptions in snapshot tests** [#355](https://github.com/trivago/prettier-plugin-sort-imports/pull/355) by [@ckwalsh](https://github.com/ckwalsh) - Improve test reliability by properly handling exceptions

#### Chores
- Add pnpm install command to README [#361](https://github.com/trivago/prettier-plugin-sort-imports/pull/361) - Document pnpm installation option

### 5.2.2
- Update packages and pin babel/types [#343](https://github.com/trivago/prettier-plugin-sort-imports/pull/343) by [@byara](https://github.com/byara)

### 5.2.1
- add svelte 5.x as peer dependency [#337](https://github.com/trivago/prettier-plugin-sort-imports/pull/337) by [@werner-drklein](https://github.com/werner-drklein)

### 5.2.0
- fix type import ordering [#331](https://github.com/trivago/prettier-plugin-sort-imports/pull/331) by [@rsslldnphy](https://github.com/rsslldnphy) 
- Fix conditional import of prettier-plugin-svelte [#332](https://github.com/trivago/prettier-plugin-sort-imports/pull/332) by [@rsslldnphy](https://github.com/rsslldnphy)

### v5.1.0
- Fix svelte packages being required all the time [#327](https://github.com/trivago/prettier-plugin-sort-imports/pull/327) by [@byara](https://github.com/byara)

### v5.0.1
- Clean up unwanted packages and unpin dependencies [#322](https://github.com/trivago/prettier-plugin-sort-imports/pull/322) by [@byara](https://github.com/byara)

### v5.0.0
#### New features
- Type imports [#153](https://github.com/trivago/prettier-plugin-sort-imports/pull/153) by [Xenfo](https://github.com/broofa)
- Svelte support [#310](https://github.com/trivago/prettier-plugin-sort-imports/pull/310) by [canarddemagret](https://github.com/canarddemagret)
- Side effect import support [#320](https://github.com/trivago/prettier-plugin-sort-imports/pull/320) by [blutorange](https://github.com/blutorange) and [vladislavarsenev](https://github.com/vladislavarsenev)
- Fixed dollar sign group replace in Vue [#283](https://github.com/trivago/prettier-plugin-sort-imports/pull/283) by [adamDilger](https://github.com/adamDilger)
- Support `importOrderImportAttributesKeyword` [#273](https://github.com/trivago/prettier-plugin-sort-imports/pull/273) by [chentsulin](https://github.com/chentsulin)


### v4.3.0
#### New features
- added support for sort-imports-ignore [#237](https://github.com/trivago/prettier-plugin-sort-imports/pull/237) by [stephdotnet](https://github.com/stephdotnet)
- Upgrade node in CI to current and lts versions [#264](https://github.com/trivago/prettier-plugin-sort-imports/pull/264) by [harryzcy](https://github.com/harryzcy)

### v4.2.1
#### Chore
- Resolves Issue 262 - CVE-2023-45133 - upgrade to latest babel traverse [#266](https://github.com/trivago/prettier-plugin-sort-imports/pull/266) by [c-h-russell-walker](https://github.com/c-h-russell-walker)

### v4.2.0
#### Chore
- update prettier peer dependency semVer to include 3.x [#239](https://github.com/trivago/prettier-plugin-sort-imports/pull/239) by [basselworkforce](https://github.com/basselworkforce)

### v4.1.1
#### Revert
- Type imports[#153](https://github.com/trivago/prettier-plugin-sort-imports/pull/153) by [Xenfo](https://github.com/broofa)

### v4.1.0
#### New features
- Move @babel/core to devDependencies  [#200](https://github.com/trivago/prettier-plugin-sort-imports/pull/200) by [yykamei](https://github.com/yykamei)
- Only preserve directives already at the start of the program [#198](https://github.com/trivago/prettier-plugin-sort-imports/pull/198) by [c-dante](https://github.com/c-dante) 
- Bump babel to support satisfies keyword [#196](https://github.com/trivago/prettier-plugin-sort-imports/pull/196) by [Leomotors](https://github.com/Leomotors)
- Update prettier for TS 4.9 [#194](https://github.com/trivago/prettier-plugin-sort-imports/pull/194) by [taiwabisabi](https://github.com/taiwabisabi) 
- Fixed empty/no script tag in vue component error [#192](https://github.com/trivago/prettier-plugin-sort-imports/pull/192) by [adamDilger](https://github.com/adamDilger)
- Change @vue/compiler-sfc to an optional dependency[#189](https://github.com/trivago/prettier-plugin-sort-imports/pull/189) by [transitive-bullshit](https://github.com/transitive-bullshit)
- Type imports[#153](https://github.com/trivago/prettier-plugin-sort-imports/pull/153) by [Xenfo](https://github.com/broofa)

### v4.0.0
#### New features
- Make @vue/compiler-sfc peer dependency [#183](https://github.com/trivago/prettier-plugin-sort-imports/pull/183) by [blake-newman](https://github.com/blake-newman)
- Keep script directives at top of file [#186](https://github.com/trivago/prettier-plugin-sort-imports/pull/186) by [broofa](https://github.com/broofa)

### v3.4.0
#### New features
- Vue JS support [#174](https://github.com/trivago/prettier-plugin-sort-imports/pull/174) by [blake-newman](https://github.com/blake-newman)
- Export config type [#173](https://github.com/trivago/prettier-plugin-sort-imports/pull/173) by [Leomotors](https://github.com/Leomotors)

### v3.3.1
#### Chores
- Update @babel/parser (to support TypeScript 4.7) [#161](https://github.com/trivago/prettier-plugin-sort-imports/pull/161) by [odiak](https://github.com/odiak)

### v3.3.0
#### Chores
- Update babel version [#134](https://github.com/trivago/prettier-plugin-sort-imports/pull/147) by [marvinroger](https://github.com/marvinroger)
- Fix typo in Migration docs [#158](https://github.com/trivago/prettier-plugin-sort-imports/pull/158) by [raineorshine](https://github.com/raineorshine)

### v3.2.0
#### New features
- Group Namespace specifiers [#105](https://github.com/trivago/prettier-plugin-sort-imports/pull/105) by [Mattinton](https://github.com/Mattinton)

#### Chores
- Clean up unit test and snapshot test
- Add contribution guidelines for bug fixes and new features

### v3.1.1

- Fixes package management [#100](https://github.com/trivago/prettier-plugin-sort-imports/issues/100)

### v3.1.0

#### Chores
- Update Babel parser to `7.14.6` [#79](https://github.com/trivago/prettier-plugin-sort-imports/pull/79) by [juanrgm](https://github.com/juanrgm)
- `.npmignore` cleanup [#96](https://github.com/trivago/prettier-plugin-sort-imports/issues/96) by [byara](https://github.com/byara)
- Remove npm badges in the README  [#101](https://github.com/trivago/prettier-plugin-sort-imports/issues/101) by [byara](https://github.com/byara)

### v3.0.0

#### New features
- `<THIRD_PARTY_MODULES>` special word in import order to place third
party imports at desired place. [#65](https://github.com/trivago/prettier-plugin-sort-imports/pull/65) by [@risenforces](https://github.com/risenforces)
- `importOrderSortSpecifiers` option to sort the imports in an import declaration. [#72](https://github.com/trivago/prettier-plugin-sort-imports/pull/72) by [@ratierd](https://github.com/ratierd)
- `importOrderCaseInsensitive` option to control the case sensitivity [#69](https://github.com/trivago/prettier-plugin-sort-imports/pull/79) by [@timiles](https://github.com/timiles) 
- `importOrderParserPlugins` option to pass plugins to babel parser [#88](https://github.com/trivago/prettier-plugin-sort-imports/pull/88) by [@saaryab](https://github.com/saaryab) 

#### Breaking Changes
- Renaming of the `experimentalBabelParserPluginsList` to `importOrderParserPlugins`. by [@byara](https://github.com/byara)

