import type { SignalResult } from '@repo-ghoul/core';
import { listTrackedFiles, readTextFile, type CollectorOptions } from '../files.js';

export type TodosValue = { count: number };

const CODE_EXT = /\.(?:[cm]?[jt]sx?|css|scss|html|vue|svelte|sh|ya?ml)$/i;
const SKIP = /(?:^|\/)(?:package-lock\.json|.*\.min\.[a-z]+)$/i;
/** The note tags we count. Kept as plain strings so this file does not match its own scan. */
const TAGS = ['TODO', 'FIXME', 'HACK'];
const COMMENT_START = String.raw`(?:\/\/|\/\*|<!--|^\s*\*|#)`;
/** A tag that appears after a comment marker on the same line. */
const TAG_IN_COMMENT = new RegExp(`${COMMENT_START}.*\\b(?:${TAGS.join('|')})\\b`);

/** Count lines with a to-do style note in a comment, across tracked source files. */
export async function collectTodos(
  cwd: string,
  opts: CollectorOptions = {},
): Promise<SignalResult<TodosValue>> {
  const files = await listTrackedFiles(cwd, opts.ignore);
  if (files === null) return { status: 'unknown', reason: 'not a git repository' };
  let count = 0;
  for (const file of files) {
    if (!CODE_EXT.test(file) || SKIP.test(file)) continue;
    const text = await readTextFile(cwd, file);
    if (text === null) continue;
    for (const line of text.split('\n')) if (TAG_IN_COMMENT.test(line)) count += 1;
  }
  return { status: 'ok', value: { count } };
}
