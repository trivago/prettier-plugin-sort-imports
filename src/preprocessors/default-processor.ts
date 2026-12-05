import { PrettierOptions } from '../types.js';
import { preprocessor } from './preprocessor.js';

export function defaultPreprocessor(code: string, options: PrettierOptions) {
    for (const extension of ['svelte', 'vue']) {
        if (options.filepath?.endsWith(`.${extension}`)) return code;
    }
    return preprocessor(code, options);
}
