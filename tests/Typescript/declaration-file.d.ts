import type { Storage } from './fs/storage.js';
import type { EditorView } from 'codemirror';

export declare function start(view: EditorView): Storage;
export const version: string;
