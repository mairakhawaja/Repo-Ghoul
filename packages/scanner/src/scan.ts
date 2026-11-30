import { createLogger, type Logger, type SignalResult, type Signals } from '@repo-ghoul/core';
import { collectImageAlt } from './collectors/a11y-images.js';
import { collectDeps } from './collectors/deps.js';
import { collectLint } from './collectors/lint.js';
import { collectRecency } from './collectors/recency.js';
import { collectTests } from './collectors/tests.js';
import { collectTodos } from './collectors/todos.js';
import { loadConfig, type RepoGhoulConfig } from './config.js';
type SignalName = keyof Signals;
export const DEFAULT_TIMEOUT_MS = 40_000;
export const TESTS_TIMEOUT_MS = 120_000;
export type Collectors = {
  [K in SignalName]: (
    cwd: string,
    ctx: { now: Date; config: RepoGhoulConfig },
  ) => Promise<Signals[K]>;
};
type AnyCollector = (
  cwd: string,
  ctx: { now: Date; config: RepoGhoulConfig },
) => Promise<SignalResult<unknown>>;
export const DEFAULT_COLLECTORS: Collectors = {
  tests: (cwd) => collectTests(cwd),
  deps: (cwd) => collectDeps(cwd),
  lint: (cwd) => collectLint(cwd),
  todos: (cwd, { config }) => collectTodos(cwd, { ignore: config.ignore }),
  recency: (cwd, { now }) => collectRecency(cwd, now),
  a11y: (cwd, { config }) => collectImageAlt(cwd, { ignore: config.ignore }),
};
export interface ScanOptions {
  now?: Date;
  collectors?: Collectors;
  /** Per-collector timeout in ms. Default 40s, 120s for tests. */
  timeoutMs?: Partial<Record<SignalName, number>>;
  logger?: Logger;
}
export type ScanResult =
  | { ok: true; signals: Signals; timingsMs: Record<SignalName, number> }
  | { ok: false; error: string };
const NAMES: SignalName[] = ['tests', 'deps', 'lint', 'todos', 'recency', 'a11y'];
/**
 * Load the config, then run every collector in parallel. A config error stops the scan.
 * A collector that throws or times out becomes `unknown`; the others are unaffected.
 */
export async function scan(cwd: string, opts: ScanOptions = {}): Promise<ScanResult> {
  const log = opts.logger ?? createLogger('scanner');
  const cfg = await loadConfig(cwd);
  if (!cfg.ok) {
    log.error('config error, scan stopped', { error: cfg.error });
    return { ok: false, error: cfg.error };
  }
  const collectors = opts.collectors ?? DEFAULT_COLLECTORS;
  const ctx = { now: opts.now ?? new Date(), config: cfg.config };
  const started = Date.now();
  const timings = {} as Record<SignalName, number>;
  const results = await Promise.all(
    NAMES.map(async (name) => {
      const limit =
        opts.timeoutMs?.[name] ?? (name === 'tests' ? TESTS_TIMEOUT_MS : DEFAULT_TIMEOUT_MS);
      const t0 = Date.now();
      const result = await withTimeout(name, limit, () =>
        (collectors[name] as AnyCollector)(cwd, ctx),
      );
      timings[name] = Date.now() - t0;
      log.info('collector finished', {
        signal: name,
        status: result.status,
        ms: timings[name],
        ...(result.status === 'unknown' ? { reason: result.reason } : {}),
      });
      return [name, result] as const;
    }),
  );
  log.info('scan finished', { ms: Date.now() - started });
  return {
    ok: true,
    signals: Object.fromEntries(results) as unknown as Signals,
    timingsMs: timings,
  };
}
async function withTimeout<T>(
  name: string,
  limitMs: number,
  fn: () => Promise<SignalResult<T>>,
): Promise<SignalResult<T>> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<SignalResult<T>>((resolve) => {
    timer = setTimeout(
      () =>
        resolve({
          status: 'unknown',
          reason: `${name} check timed out after ${Math.round(limitMs / 1000)} seconds`,
        }),
      limitMs,
    );
  });
  try {
    return await Promise.race([
      (async () => fn())().catch((e: unknown): SignalResult<T> => ({
        status: 'unknown',
        reason: `${name} check failed: ${e instanceof Error ? e.message : String(e)}`,
      })),
      timeout,
    ]);
  } finally {
    clearTimeout(timer);
  }
}
