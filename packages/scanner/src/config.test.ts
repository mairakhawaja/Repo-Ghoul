import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { CONFIG_FILE, loadConfig } from './config.js';

let dir: string | undefined;
function withConfig(content?: string): string {
  dir = mkdtempSync(join(tmpdir(), 'ghoul-cfg-'));
  if (content !== undefined) writeFileSync(join(dir, CONFIG_FILE), content);
  return dir;
}
afterEach(() => dir && rmSync(dir, { recursive: true, force: true }));

describe('loadConfig', () => {
  it('uses an empty ignore list when there is no config file', async () => {
    expect(await loadConfig(withConfig())).toEqual({ ok: true, config: { ignore: [] } });
  });

  it('uses an empty ignore list when the key is missing', async () => {
    expect(await loadConfig(withConfig('{}'))).toEqual({ ok: true, config: { ignore: [] } });
  });

  it('reads ignore globs and trims a leading ./', async () => {
    const r = await loadConfig(withConfig('{"ignore": ["./fixtures/**", " **/*.snap "]}'));
    expect(r).toEqual({ ok: true, config: { ignore: ['fixtures/**', '**/*.snap'] } });
  });

  it.each([
    ['not json', '{oops'],
    ['an array', '[]'],
    ['ignore not a list', '{"ignore": "fixtures/**"}'],
    ['ignore with a non-string', '{"ignore": [1]}'],
    ['ignore with an empty string', '{"ignore": [""]}'],
  ])('reports an error for %s', async (_name, content) => {
    const r = await loadConfig(withConfig(content));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain(CONFIG_FILE);
  });
});
