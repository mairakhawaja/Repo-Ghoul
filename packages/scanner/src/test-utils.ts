import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

export interface TempRepo {
  dir: string;
  cleanup: () => void;
}

/** Create a temporary git repo with the given files, committed at `commitDate`. */
export function makeRepo(
  files: Record<string, string>,
  commitDate = '2026-11-01T12:00:00Z',
): TempRepo {
  const dir = mkdtempSync(join(tmpdir(), 'ghoul-'));
  const git = (...args: string[]) =>
    execFileSync('git', args, {
      cwd: dir,
      stdio: 'pipe',
      env: {
        ...process.env,
        GIT_AUTHOR_DATE: commitDate,
        GIT_COMMITTER_DATE: commitDate,
        GIT_CONFIG_GLOBAL: '/dev/null',
        GIT_CONFIG_SYSTEM: '/dev/null',
      },
    });
  git('init', '-q');
  git('config', 'user.email', 'test@example.com');
  git('config', 'user.name', 'Test');
  for (const [path, content] of Object.entries(files)) {
    const full = join(dir, path);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, content);
  }
  git('add', '-A');
  git('commit', '-q', '-m', 'test commit');
  return { dir, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

export function makeEmptyDir(): TempRepo {
  const dir = mkdtempSync(join(tmpdir(), 'ghoul-empty-'));
  return { dir, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}
