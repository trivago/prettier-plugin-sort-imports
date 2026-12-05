import {
    ImportDeclaration,
    SourceLocation,
    addComments,
    removeComments,
} from '@babel/types';

import { ImportOrLine } from '../types.js';

const isSameLocation = (
    a: SourceLocation | null | undefined,
    b: SourceLocation | null | undefined,
) => a?.start.index === b?.start.index && a?.end.index === b?.end.index;

/**
 * Takes the original nodes before sorting and the final nodes after sorting.
 * Adjusts the comments on the final nodes so that they match the comments as
 * they were in the original nodes.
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

    // insert comments other than the first comments
    finalNodes.forEach((node, index) => {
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
