import { parseArgs as nodeParseArgs } from 'node:util';
export type Command = 'scan' | 'status';
export interface Args {
  command: Command;
  json: boolean;
  noScan: boolean;
  line: boolean;
}
export type ArgsResult = { ok: true; args: Args } | { ok: false; error: string };
export const USAGE = `Usage: repoghoul <scan|status> [--json] [--no-scan] [--line]

  scan      check the project, save the pet's state, print it
  status    same as scan; with --no-scan, print the saved state instead

  --json     print the pet state as JSON only
  --no-scan  (status only) do not check the project
  --line     print one line from Mulch instead of the full report`;
/** Parse the arguments after `node bin.js`. Never throws. */
export function parseArgs(argv: string[]): ArgsResult {
  let parsed;
  try {
    parsed = nodeParseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        json: { type: 'boolean' },
        'no-scan': { type: 'boolean' },
        line: { type: 'boolean' },
      },
    });
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
  const [command, ...extra] = parsed.positionals;
  if (command === undefined) return { ok: false, error: 'missing command (scan or status)' };
  if (command !== 'scan' && command !== 'status') {
    return { ok: false, error: `unknown command "${command}" (use scan or status)` };
  }
  if (extra.length > 0) return { ok: false, error: `unexpected argument "${extra[0]}"` };
  const noScan = parsed.values['no-scan'] === true;
  if (noScan && command === 'scan') {
    return { ok: false, error: '--no-scan only works with status' };
  }
  const line = parsed.values.line === true;
  if (line && parsed.values.json === true) {
    return { ok: false, error: '--line and --json cannot be combined' };
  }
  return { ok: true, args: { command, json: parsed.values.json === true, noScan, line } };
}
