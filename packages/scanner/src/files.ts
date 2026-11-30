import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import picomatch from 'picomatch';
import { run } from './exec.js';

const MAX_FILE_BYTES = 1024 * 1024;

/** Options shared by the file-based collectors. */
export interface CollectorOptions {
  /** Glob patterns (relative to the project root) of files to skip. Default: none. */
  ignore?: string[];
}

/**
 * Tracked files of the git repo at `cwd`, or null if `cwd` is not a git repo.
 * Files matching any `ignore` glob are left out.
 */
export async function listTrackedFiles(
  cwd: string,
  ignore: string[] = [],
): Promise<string[] | null> {
  const r = await run('git', ['ls-files', '-z'], { cwd });
  if (r.code !== 0) return null;
  const files = r.stdout.split('\0').filter(Boolean);
  if (ignore.length === 0) return files;
  const isIgnored = picomatch(ignore, { dot: true });
  return files.filter((f) => !isIgnored(f));
}

/** Read a tracked file as text. Returns null for missing, over 1 MB, or binary files. */
export async function readTextFile(cwd: string, relPath: string): Promise<string | null> {
  const full = join(cwd, relPath);
  try {
    const s = await stat(full);
    if (!s.isFile() || s.size > MAX_FILE_BYTES) return null;
    const buf = await readFile(full);
    if (buf.subarray(0, 8000).includes(0)) return null;
    return buf.toString('utf8');
  } catch {
    return null;
  }
}
