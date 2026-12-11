import { Comment, Node } from '@babel/types';

/**
 * Whether the comment starts on the line where the node ends, as in
 * `import a from 'a'; // comment`.
 */
export const startsOnLastLineOf = (node: Node, comment: Comment) =>
    node.loc != null &&
    comment.loc != null &&
    comment.loc.start.line === node.loc.end.line;

/**
 * Makes each comment that follows a node on its last line a trailing comment
 * of that node alone, so that it moves with the node and stays on its line.
 *
 * The parser attaches a comment between two siblings to the next one as a
 * leading comment (and, between statements, also to the previous one as a
 * trailing comment). A comment at the end of a line describes what precedes
 * it on that line, so it is claimed for the previous sibling. A comment that
 * is followed by the next sibling on the same line is left as it is.
 * @param siblings nodes of one list, in source order
 */
export const claimTrailingComments = (siblings: Node[]) => {
    for (let index = 0; index < siblings.length - 1; index++) {
        const node = siblings[index];
        const next = siblings[index + 1];
        const nextStartLine = next.loc?.start.line;
        if (nextStartLine === undefined) continue;

        const claimed = new Set(
            next.leadingComments?.filter(
                (comment) =>
                    startsOnLastLineOf(node, comment) &&
                    comment.loc!.end.line < nextStartLine,
            ),
        );
        const nextLeading = next.leadingComments?.filter(
            (comment) => !claimed.has(comment),
        );
        // what the next sibling keeps is not a trailing comment of this one
        const trailing = node.trailingComments?.filter(
            (comment) =>
                !claimed.has(comment) && !nextLeading?.includes(comment),
        );

        next.leadingComments = nextLeading;
        node.trailingComments = [...(trailing ?? []), ...claimed];
    }
};
