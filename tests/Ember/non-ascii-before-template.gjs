import { on } from '@ember/modifier';

export const title = 'Grüße – 日本語 🎉 Grüße – 日本語 🎉 Grüße – 日本語 🎉 Grüße – 日本語 🎉';

export const Title = <template><h1 {{on "click" this.go}}>{{title}}</h1></template>;
import { tracked } from '@glimmer/tracking';
import { Highlighted } from './highlighted';

export class State {
  @tracked value = Highlighted;
}
