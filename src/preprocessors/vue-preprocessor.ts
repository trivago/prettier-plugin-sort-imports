import { PrettierOptions } from '../types.js';
import { lazyOptionalDependency } from '../utils/load-optional-dependency.js';
import { preprocessor } from './preprocessor.js';

// loaded on the first .vue file, so other files don't pay for it
const getVueCompilerSfc =
    lazyOptionalDependency<typeof import('@vue/compiler-sfc')>(
        '@vue/compiler-sfc',
    );

export function vuePreprocessor(code: string, options: PrettierOptions) {
    const vueCompilerSfc = getVueCompilerSfc();
    if (!vueCompilerSfc) {
        throw new Error(
            "Missing peer dependency '@vue/compiler-sfc'. Please install it to use the vue parser.",
        );
    }

    const { parse } = vueCompilerSfc;
    // only the blocks' offsets are used, so skip building their source maps
    const { descriptor } = parse(code, { sourceMap: false });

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
