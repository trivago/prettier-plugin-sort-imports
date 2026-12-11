import { parse } from '@babel/parser';
import { ImportDeclaration, Node } from '@babel/types';
import { expect, test } from 'vitest';

import { claimTrailingComments } from '../claim-trailing-comments.js';

const getBody = (code: string) =>
    parse(code, { sourceType: 'module' }).program.body;

const comments = (node: Node) => ({
    leading: node.leadingComments?.map((comment) => comment.value) ?? [],
    trailing: node.trailingComments?.map((comment) => comment.value) ?? [],
});

test('it claims a comment at the end of a statement line for that statement', () => {
    const body = getBody(`import a from 'a'; // a
import b from 'b';
`);
    claimTrailingComments(body);
    expect(comments(body[0])).toEqual({ leading: [], trailing: [' a'] });
    expect(comments(body[1])).toEqual({ leading: [], trailing: [] });
});

test('it leaves a comment on its own line to the next statement', () => {
    const body = getBody(`import a from 'a';
// b
import b from 'b';
`);
    claimTrailingComments(body);
    expect(comments(body[0])).toEqual({ leading: [], trailing: [] });
    expect(comments(body[1])).toEqual({ leading: [' b'], trailing: [] });
});

test('it splits comments between the two statements', () => {
    const body = getBody(`import a from 'a'; /* a1 */ // a2
// b1
/* b2 */ import b from 'b';
`);
    claimTrailingComments(body);
    expect(comments(body[0])).toEqual({
        leading: [],
        trailing: [' a1 ', ' a2'],
    });
    expect(comments(body[1])).toEqual({
        leading: [' b1', ' b2 '],
        trailing: [],
    });
});

test('it leaves a comment that the next statement follows on the same line', () => {
    const body = getBody(`import a from 'a'; /* b */ import b from 'b';`);
    claimTrailingComments(body);
    expect(comments(body[0])).toEqual({ leading: [], trailing: [] });
    expect(comments(body[1])).toEqual({ leading: [' b '], trailing: [] });
});

test('it claims a comment that starts on the last line and ends later', () => {
    const body = getBody(`import a from 'a'; /* a
    more */
import b from 'b';
`);
    claimTrailingComments(body);
    expect(comments(body[0]).trailing).toEqual([' a\n    more ']);
    expect(comments(body[1]).leading).toEqual([]);
});

test('it keeps the comments after the last statement', () => {
    const body = getBody(`import a from 'a'; // a
// end of file
`);
    claimTrailingComments(body);
    expect(comments(body[0])).toEqual({
        leading: [],
        trailing: [' a', ' end of file'],
    });
});

test('it claims a comment after a comma for the specifier before it', () => {
    const [node] = getBody(`import {
    a, // a
    b, /* b */
    // c
    c,
} from 'x';
`) as ImportDeclaration[];
    claimTrailingComments(node.specifiers);
    expect(node.specifiers.map(comments)).toEqual([
        { leading: [], trailing: [' a'] },
        { leading: [], trailing: [' b '] },
        { leading: [' c'], trailing: [] },
    ]);
});

test('it leaves an inline comment to the specifier after it', () => {
    const [node] = getBody(
        `import { a, /* b */ b } from 'x';`,
    ) as ImportDeclaration[];
    claimTrailingComments(node.specifiers);
    expect(node.specifiers.map(comments)).toEqual([
        { leading: [], trailing: [] },
        { leading: [' b '], trailing: [] },
    ]);
});
