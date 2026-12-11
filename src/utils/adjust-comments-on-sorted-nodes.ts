import {
    ImportDeclaration,
    SourceLocation,
    addComments,
    removeComments,
} from '@babel/types';

import { ImportOrLine } from '../types.js';
import { startsOnLastLineOf } from './claim-trailing-comments.js';

const isSameLocation = (
    a: SourceLocation | null | undefined,
    b: SourceLocation | null | undefined,
) => a?.start.index === b?.start.index && a?.end.index === b?.end.index;

/**
 * Takes the original nodes before sorting and the final nodes after sorting.
 * Adjusts the comments on the final nodes so that they match the comments as
 * they were in the original nodes.
 *
 * A comment at the end of an import's line moves with that import once
 * claimTrailingComments has made it a comment of that import alone. Without
 * that, it is a leading comment of the next import, as the parser has it.
 * @param nodes A list of nodes in the order as they were originally.
 * @param finalNodes The same set of nodes, but in the final sorting order.
 */
export const adjustCommentsOnSortedNodes = (
    nodes: ImportDeclaration[],
    finalNodes: ImportOrLine[],
) => {
    // maintain a copy of the nodes to extract comments from
    const finalNodesClone = finalNodes.map((node) => ({ ...node }));

    const firstNodesComments = nodes[0].leadingComments;
    const isFirstNode = (node: ImportOrLine) =>
        isSameLocation(nodes[0].loc, node.loc);

    // Remove all comments from sorted nodes
    finalNodes.forEach(removeComments);

    // remove the first node's comment locations to not confuse print AST
    if (!finalNodes.every(isFirstNode)) {
        firstNodesComments?.forEach((comment) => {
            delete comment.loc;
        });
    }

    // Each comment is printed with one node: a comment that a node has as a
    // leading comment is not a trailing comment of the node before it.
    const leadingComments = new Set(
        finalNodesClone.flatMap((node) => node.leadingComments ?? []),
    );

    // insert comments other than the first comments
    finalNodes.forEach((node, index) => {
        // A comment on the import's last line stays with the import. Other
        // trailing comments, such as those at the end of the file, stay
        // where they are.
        addComments(
            node,
            'trailing',
            (finalNodesClone[index].trailingComments || []).filter(
                (comment) =>
                    startsOnLastLineOf(node, comment) &&
                    !leadingComments.has(comment),
            ),
        );
        if (isFirstNode(node)) return;
        addComments(
            node,
            'leading',
            finalNodesClone[index].leadingComments || [],
        );
    });

    if (firstNodesComments) {
        addComments(finalNodes[0], 'leading', firstNodesComments);
    }
};
