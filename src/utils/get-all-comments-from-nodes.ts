import { Statement } from '@babel/types';

/** Returns the leading and trailing comments of the nodes. */
export const getAllCommentsFromNodes = (nodes: Statement[]) =>
    nodes.flatMap((node) => [
        ...(node.leadingComments ?? []),
        ...(node.trailingComments ?? []),
    ]);
