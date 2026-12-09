import { Highlighted } from './highlighted';
import type { TOC } from '@ember/component/template-only';

const Docs: TOC<{}> = <template>
  <Highlighted
    @code="import { module } from 'qunit';
import { setupCompiler } from 'ember-repl/test-support';
setupCompiler(hooks);"
  />
  <Highlighted
    @code="import { test } from 'qunit';
import { setupCompiler } from 'ember-repl/test-support';
setupCompiler(hooks);"
  />
</template>;

export default Docs;
