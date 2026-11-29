import type { SignalResult } from '@repo-ghoul/core';
import { listTrackedFiles, readTextFile } from '../files.js';

export type TodosValue = { count: number };

const CODE_EXT = /\.(?:[cm]?[jt]sx?|css|scss|html|vue|svelte|sh|ya?ml)$/i;
const SKIP = /(?:^|\/)(?:package-lock\.json|.*\.min\.[a-z]+)$/i;
/** A TODO/FIXME/HACK tag that appears after a comment marker on the same line. */
const TAG_IN_COMMENT = /(?:\/\/|\/\*|<!--|^\s*\*|#).*\b(?:TODO|FIXME|HACK)\b/;

/** Count lines holding a TODO/FIXME/HACK in a comment, across tracked source files. */
export async function collectTodos(cwd: string): Promise<SignalResult<TodosValue>> {
  const files = await listTrackedFiles(cwd);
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
