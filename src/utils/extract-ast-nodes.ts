import { ParseResult } from '@babel/parser';
import { File, ImportDeclaration } from '@babel/types';

/**
 * Returns the import declarations to sort and where to inject them.
 *
 * Only the top level of the program is read. An import anywhere else is left
 * where it is: inside a `declare module` it belongs to that module, and inside
 * a block it is invalid code the parser recovered from.
 */
export function extractASTNodes(ast: ParseResult<File>) {
    const { body } = ast.program;
    const importNodes = body.filter(
        (node): node is ImportDeclaration => node.type === 'ImportDeclaration',
    );
    // Imports are injected before the first node of the body and its
    // comments, which skips InterpreterDirective and Directive nodes. With an
    // empty body there are no imports to inject, so 0 is never used.
    const first = body[0];
    const injectIdx = first?.leadingComments?.[0]?.start ?? first?.start ?? 0;
    return { importNodes, injectIdx };
}
