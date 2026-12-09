import { Highlighted } from './highlighted';
import { on } from '@ember/modifier';

<template>
  <Highlighted
    @code="import { module, test } from 'qunit';
import { setupCompiler } from 'ember-repl/test-support';

module('a scenario', function (hooks) {
  setupCompiler(hooks);
});"
  />
  <button {{on "click" this.go}}>Go</button>
</template>
