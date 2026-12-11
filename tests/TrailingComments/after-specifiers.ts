import {
    someValue2, // eslint-disable-line no-restricted-imports -- some comment
    someValue1,
} from 'some-package';
import {
    d,
    b, // c,
    a
} from './imports';
import {
    type Zed, // after the last specifier
    // on its own line
} from '@core/types'; // after the braces
import { /* before one */ one, /* before two */ two } from 'inline';
