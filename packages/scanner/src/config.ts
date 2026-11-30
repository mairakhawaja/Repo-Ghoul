import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const CONFIG_FILE = 'repoghoul.config.json';

export interface RepoGhoulConfig {
  /**
   * Glob patterns, relative to the project root, for files the file-based collectors skip
   * (TODOs, image alt check). Use `**` to match at any depth, e.g. `**\/fixtures/**`.
   */
  ignore: string[];
}

export type ConfigResult = { ok: true; config: RepoGhoulConfig } | { ok: false; error: string };

export const DEFAULT_CONFIG: RepoGhoulConfig = { ignore: [] };

/** Read `repoghoul.config.json` from the project root. A missing file means the defaults. */
export async function loadConfig(cwd: string): Promise<ConfigResult> {
  let text: string;
  try {
    text = await readFile(join(cwd, CONFIG_FILE), 'utf8');
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') {
      return { ok: true, config: { ...DEFAULT_CONFIG } };
    }
    return { ok: false, error: `${CONFIG_FILE}: cannot read file (${(e as Error).message})` };
  }

  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: `${CONFIG_FILE}: not valid JSON` };
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return { ok: false, error: `${CONFIG_FILE}: expected a JSON object` };
  }

  const { ignore = [] } = data as { ignore?: unknown };
  if (!Array.isArray(ignore) || !ignore.every((p) => typeof p === 'string' && p.trim() !== '')) {
    return {
      ok: false,
      error: `${CONFIG_FILE}: "ignore" must be a list of non-empty glob strings`,
    };
  }
  return { ok: true, config: { ignore: ignore.map((p: string) => p.trim().replace(/^\.\//, '')) } };
}
