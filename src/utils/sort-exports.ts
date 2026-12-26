import { ParseResult } from '@babel/parser';
import {
    Comment,
    ExportAllDeclaration,
    ExportNamedDeclaration,
    ExportSpecifier,
    File,
    ImportDeclaration,
    Statement,
    StringLiteral,
    importDeclaration,
} from '@babel/types';

import { getNaturalSort } from '../natural-sort/index.js';
import { PrettierOptions } from '../types.js';
import { getAllCommentsFromNodes } from './get-all-comments-from-nodes.js';
import { getSortedNodesByImportOrder } from './get-sorted-nodes-by-import-order.js';
import { isSortImportsIgnored } from './is-sort-imports-ignored.js';

type ReExport = (ExportNamedDeclaration | ExportAllDeclaration) & {
    source: StringLiteral;
};

/** A re-export with the comments that move with it. */
interface Item {
    node: ReExport;
    start: number;
    end: number;
}

/** Comments for one export only. They always move with the export below them. */
const NEXT_EXPORT_COMMENT =
    /^[\s*]*(@ts-ignore|@ts-expect-error|(eslint|oxlint)-disable-next-line|biome-ignore(?!-)|prettier-ignore|\$Flow)|@deprecated\b/;

/** Comments for all lines below them. Exports don't move past them. */
const RANGE_COMMENT =
    /^[\s*]*((eslint|oxlint)-(disable|enable)(?!-)|biome-ignore-|#(end)?region)/;

const isReExport = (node: Statement | undefined): node is ReExport =>
    node?.type === 'ExportAllDeclaration' ||
    (node?.type === 'ExportNamedDeclaration' && Boolean(node.source));

const startLine = (node: Statement | Comment) => node.loc?.start.line ?? 0;
const endLine = (node: Statement | Comment) => node.loc?.end.line ?? 0;

/**
 * The comments after a statement on its last line, unless the next statement
 * is on that line too.
 */
const getTrailingComments = (node: Statement, next: Statement | undefined) =>
    (node.trailingComments ?? []).filter(
        (comment) =>
            startLine(comment) === endLine(node) &&
            (!next || endLine(comment) < startLine(next)),
    );

/** The last of the comments that have no empty line between them and the node. */
const getCommentsDirectlyAbove = (node: Statement, comments: Comment[]) => {
    let first = comments.length;
    let line = startLine(node);
    while (first > 0 && line - endLine(comments[first - 1]) <= 1) {
        first -= 1;
        line = startLine(comments[first]);
    }
    return comments.slice(first);
};

/**
 * Finds the blocks of re-exports to sort. An empty line, any other statement
 * or a comment such as `eslint-disable` ends a block.
 */
const getBlocks = (body: Statement[]) => {
    const blocks: Item[][] = [];

    body.forEach((node, i) => {
        if (!isReExport(node)) return;

        const previous: Statement | undefined = body[i - 1];
        const trailingOfPrevious = previous
            ? getTrailingComments(previous, node)
            : [];
        const leading = (node.leadingComments ?? []).filter(
            (comment) => !trailingOfPrevious.includes(comment),
        );
        let comments = getCommentsDirectlyAbove(node, leading);

        const isSameBlock =
            isReExport(previous) &&
            comments.length === leading.length &&
            startLine(comments[0] ?? node) -
                endLine(trailingOfPrevious.at(-1) ?? previous) <=
                1 &&
            !comments.some(({ value }) => RANGE_COMMENT.test(value));
        if (!isSameBlock) {
            // The comments at the top of a block stay there, except those that
            // belong to the first export only.
            const first = comments.findIndex(
                (comment) =>
                    NEXT_EXPORT_COMMENT.test(comment.value) ||
                    endLine(comment) === startLine(node),
            );
            comments = first === -1 ? [] : comments.slice(first);
            blocks.push([]);
        }

        const trailing = getTrailingComments(node, body[i + 1]);
        blocks[blocks.length - 1].push({
            node,
            start: Number((comments[0] ?? node).start),
            end: Number((trailing.at(-1) ?? node).end),
        });
    });

    return blocks;
};

/**
 * Sorts a block the way imports are sorted: by group of the importOrder
 * option, then by module name.
 */
const getSortedBlock = (block: Item[], options: PrettierOptions) =>
    getSortedNodesByImportOrder(
        block.map(({ node }, index) => ({
            ...importDeclaration([], node.source),
            importKind: node.exportKind,
            start: index,
        })),
        {
            ...options,
            importOrderSeparation: false,
            importOrderSortByLength: null,
            importOrderSortSpecifiers: false,
        },
    )
        .filter(
            (node): node is ImportDeclaration =>
                node.type === 'ImportDeclaration',
        )
        .map(({ start }) => block[Number(start)]);

const getExportedName = ({ exported }: ExportSpecifier) =>
    exported.type === 'StringLiteral' ? exported.value : exported.name;

/** The code of a statement, with the names in its braces sorted. */
const getCodeWithSortedNames = (
    code: string,
    node: ExportNamedDeclaration,
    caseInsensitive: boolean,
) => {
    const naturalSort = getNaturalSort(caseInsensitive);
    const specifiers = node.specifiers.filter(
        (specifier) => specifier.type === 'ExportSpecifier',
    );
    const sorted = [...specifiers].sort((a, b) =>
        naturalSort(getExportedName(a), getExportedName(b)),
    );
    let result = '';
    let idx = Number(node.start);
    specifiers.forEach(({ start, end }, i) => {
        result += code.slice(idx, Number(start));
        result += code.slice(Number(sorted[i].start), Number(sorted[i].end));
        idx = Number(end);
    });
    return result + code.slice(idx, Number(node.end));
};

/**
 * Sorts the re-exports of a module and, with importOrderSortSpecifiers, the
 * names in `export { b, a }`. It moves pieces of the original code, so that
 * comments and everything else in a statement stay as they are.
 */
export const sortExports = (
    code: string,
    ast: ParseResult<File>,
    options: PrettierOptions,
) => {
    const { body, directives } = ast.program;
    const isExportList = (node: Statement): node is ExportNamedDeclaration =>
        node.type === 'ExportNamedDeclaration' && !node.declaration;

    const canHaveIgnoreComment = body.filter(
        (node, i) =>
            i === 0 ||
            node.type === 'ImportDeclaration' ||
            isExportList(node) ||
            isReExport(node),
    );
    const comments = [
        ...directives.flatMap((directive) => directive.leadingComments ?? []),
        ...getAllCommentsFromNodes(canHaveIgnoreComment),
    ];
    if (isSortImportsIgnored(comments)) return code;

    const getCode = (node: Statement) => {
        // a comment between names could belong to any of them
        const hasComment = ast.comments?.some(
            ({ start, end }) =>
                Number(start) > Number(node.start) &&
                Number(end) < Number(node.end),
        );
        return options.importOrderSortSpecifiers &&
            isExportList(node) &&
            !hasComment
            ? getCodeWithSortedNames(
                  code,
                  node,
                  options.importOrderCaseInsensitive,
              )
            : code.slice(Number(node.start), Number(node.end));
    };

    const changes = [
        ...getBlocks(body).map((block) => {
            const { end } = block[block.length - 1];
            const sorted = getSortedBlock(block, options).map(
                ({ node, start, end }) =>
                    code.slice(start, Number(node.start)) +
                    getCode(node) +
                    code.slice(Number(node.end), end),
            );
            // other code on the last line needs a line of its own, because
            // the export above it can now end with a comment or without `;`
            if (/^[^\S\n]*\S/.test(code.slice(end))) sorted.push('');
            return { start: block[0].start, end, code: sorted.join('\n') };
        }),
        ...body
            .filter((node) => isExportList(node) && !isReExport(node))
            .map((node) => ({
                start: Number(node.start),
                end: Number(node.end),
                code: getCode(node),
            })),
    ].sort((a, b) => a.start - b.start);

    let result = '';
    let idx = 0;
    for (const change of changes) {
        result += code.slice(idx, change.start) + change.code;
        idx = change.end;
    }
    return result + code.slice(idx);
};
