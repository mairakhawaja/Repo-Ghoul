#!/usr/bin/env node
import { runCli } from './run.js';
const code = await runCli(process.argv.slice(2), {
  cwd: process.cwd(),
  now: new Date(),
  stdout: (t) => process.stdout.write(t),
  stderr: (t) => process.stderr.write(t),
});
process.exitCode = code;
