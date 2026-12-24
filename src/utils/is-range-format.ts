import type { ParserOptions } from 'prettier';

/**
 * Whether Prettier is formatting only a part of this code (`rangeStart` and
 * `rangeEnd`, which editors use to format a selection).
 *
 * Prettier then runs preprocess twice: on the whole file, to look up the
 * selected statements by their offsets, and on the text of those statements,
 * with the range reset. The first run must not change the code: the offsets
 * would no longer match, and the changes would end up in the file without
 * being formatted. The second run sorts the imports that were selected.
 *
 * With `insertPragma`, Prettier adds the pragma to the code after it has set
 * `rangeEnd`, so a `rangeEnd` before the end does not mean a range there.
 * @param code the code passed to preprocess
 * @param options the options passed to preprocess
 */
export const isRangeFormat = (
    code: string,
    {
        rangeStart = 0,
        rangeEnd = Infinity,
        insertPragma,
    }: Partial<Pick<ParserOptions, 'rangeStart' | 'rangeEnd' | 'insertPragma'>>,
) => rangeStart > 0 || (rangeEnd < code.length && !insertPragma);
