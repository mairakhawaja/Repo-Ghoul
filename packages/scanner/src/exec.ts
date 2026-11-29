import { execFile } from 'node:child_process';

export interface ExecResult {
  /** Exit code, or null when the process could not start or timed out. */
  code: number | null;
  stdout: string;
  stderr: string;
  timedOut: boolean;
  /** Set when the process could not be started (for example ENOENT). */
  spawnError?: string;
}

/** Run a command without a shell. Never throws; failures are reported in the result. */
export function run(
  cmd: string,
  args: string[],
  opts: { cwd: string; timeoutMs?: number; env?: NodeJS.ProcessEnv },
): Promise<ExecResult> {
  return new Promise((resolve) => {
    execFile(
      cmd,
      args,
      {
        cwd: opts.cwd,
        timeout: opts.timeoutMs ?? 40_000,
        maxBuffer: 32 * 1024 * 1024,
        env: opts.env ?? process.env,
      },
      (error, stdout, stderr) => {
        const e = error as (NodeJS.ErrnoException & { killed?: boolean }) | null;
        if (!e) return resolve({ code: 0, stdout, stderr, timedOut: false });
        if (typeof e.code === 'number') {
          return resolve({ code: e.code, stdout, stderr, timedOut: false });
        }
        resolve({
          code: null,
          stdout,
          stderr,
          timedOut: e.killed === true,
          spawnError: e.message,
        });
      },
    );
  });
}
