export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export type LogSink = (line: string) => void;

export interface Logger {
  debug(msg: string, fields?: Record<string, unknown>): void;
  info(msg: string, fields?: Record<string, unknown>): void;
  warn(msg: string, fields?: Record<string, unknown>): void;
  error(msg: string, fields?: Record<string, unknown>): void;
}

const stderrSink: LogSink = (line) => {
  process.stderr.write(`${line}\n`);
};

/**
 * One-line JSON logger: { ts, level, scope, msg, ...fields }.
 * Writes to stderr by default so stdout stays clean for command results.
 * `now` and `sink` are injectable for tests.
 */
export function createLogger(
  scope: string,
  sink: LogSink = stderrSink,
  now: () => Date = () => new Date(),
): Logger {
  const write =
    (level: LogLevel) =>
    (msg: string, fields: Record<string, unknown> = {}): void => {
      sink(JSON.stringify({ ts: now().toISOString(), level, scope, msg, ...fields }));
    };
  return { debug: write('debug'), info: write('info'), warn: write('warn'), error: write('error') };
}
