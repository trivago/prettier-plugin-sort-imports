import { PrettierOptions } from '../types';
import { preprocessor } from './preprocessor.js';

let vueCompilerSfc: typeof import('@vue/compiler-sfc') | undefined;

try {
    vueCompilerSfc = await import('@vue/compiler-sfc');
} catch {
    // Do not error because the dependency is optional.
}

export function vuePreprocessor(code: string, options: PrettierOptions) {
    if (!vueCompilerSfc) {
        throw new Error(
            "Missing peer dependency '@vue/compiler-sfc'. Please install it to use the vue parser.",
        );
    }

    const { parse } = vueCompilerSfc;
    const { descriptor } = parse(code);

    // Splice each script's content by its offsets, last block first, so the
    // offsets of the blocks still to be replaced stay valid. Searching for the
    // content text instead could match the same text elsewhere in the file.
    const blocks = [descriptor.script, descriptor.scriptSetup]
        .flatMap((block) => (block?.content ? [block.loc] : []))
        .sort((a, b) => b.start.offset - a.start.offset);

    return blocks.reduce((code, { start, end }) => {
        const content = code.slice(start.offset, end.offset);
        return `${code.slice(0, start.offset)}\n${preprocessor(content, options)}\n${code.slice(end.offset)}`;
    }, code);
}
