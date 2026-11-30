import type { SignalResult } from '@repo-ghoul/core';
import { listTrackedFiles, readTextFile, type CollectorOptions } from '../files.js';

export type A11yValue = { critical: number; serious: number; moderate: number; minor: number };

const WEB_FILE = /\.(?:html?|jsx|tsx)$/i;

/**
 * Find the end of a tag that starts at `start` (the `<`). Tracks quotes and `{}` depth so that
 * `>` inside `onClick={() => x}` or `alt="a > b"` does not end the tag early.
 */
function tagEnd(text: string, start: number): number {
  let quote: string | null = null;
  let depth = 0;
  for (let i = start + 1; i < text.length; i++) {
    const ch = text[i]!;
    if (quote) {
      if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'" || (ch === '`' && depth > 0)) {
      quote = ch;
    } else if (ch === '{') depth++;
    else if (ch === '}') depth = Math.max(0, depth - 1);
    else if (ch === '>' && depth === 0) return i;
  }
  return -1;
}

/** Remove quoted strings and `{...}` groups so only attribute names remain. */
function attributeNames(tag: string): string {
  let out = '';
  let quote: string | null = null;
  let depth = 0;
  for (const ch of tag) {
    if (quote) {
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === '{') {
      depth++;
      continue;
    }
    if (ch === '}') {
      depth = Math.max(0, depth - 1);
      continue;
    }
    if (depth === 0) out += ch;
  }
  return out;
}

/** Count `<img>` tags with no `alt` attribute (`alt=""` is valid). Tags with a `{...spread}` are skipped. */
export function countImagesWithoutAlt(source: string): number {
  let count = 0;
  const open = /<img(?=[\s/>])/gi;
  let m: RegExpExecArray | null;
  while ((m = open.exec(source)) !== null) {
    const end = tagEnd(source, m.index);
    if (end === -1) continue;
    const tag = source.slice(m.index + 4, end);
    if (/\{\s*\.\.\./.test(tag)) continue; // props may supply alt
    if (!/(?:^|\s)alt(?=[\s=/]|$)/i.test(attributeNames(tag))) count += 1;
    open.lastIndex = end;
  }
  return count;
}

/** MVP accessibility signal: images without alt text in HTML/JSX/TSX. Replaced by axe in spec 03. */
export async function collectImageAlt(
  cwd: string,
  opts: CollectorOptions = {},
): Promise<SignalResult<A11yValue>> {
  const files = await listTrackedFiles(cwd, opts.ignore);
  if (files === null) return { status: 'unknown', reason: 'not a git repository' };
  const webFiles = files.filter((f) => WEB_FILE.test(f));
  if (webFiles.length === 0)
    return { status: 'unknown', reason: 'no HTML, JSX or TSX files found' };
  let critical = 0;
  for (const file of webFiles) {
    const text = await readTextFile(cwd, file);
    if (text !== null) critical += countImagesWithoutAlt(text);
  }
  return { status: 'ok', value: { critical, serious: 0, moderate: 0, minor: 0 } };
}
