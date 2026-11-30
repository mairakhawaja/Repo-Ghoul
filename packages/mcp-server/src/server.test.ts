import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Spawns the built server, so `npx tsc -b` must run first.
const here = dirname(fileURLToPath(import.meta.url));
const BIN = join(here, '..', 'dist', 'bin.js');

const checked = {
  kind: 'checked',
  health: 41,
  stats: { tests: 60, deps: 30 },
  mood: 'sick',
  stage: 'sprout',
  xp: 12,
  issues: {},
  isGhoul: false,
  symptoms: [
    { signal: 'tests', severity: 'bad', reason: '2 tests are failing.', nextStep: 'Fix them.' },
  ],
  unknownSignals: {},
  at: '2026-12-02T10:00:00.000Z',
};

let root: string;
let client: Client | undefined;

const savePet = () => {
  mkdirSync(join(root, '.repoghoul'), { recursive: true });
  writeFileSync(join(root, '.repoghoul', 'state.json'), JSON.stringify(checked));
};

const connect = async (): Promise<{ client: Client; transport: StdioClientTransport }> => {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [BIN],
    env: { ...(process.env as Record<string, string>), REPOGHOUL_ROOT: root },
    stderr: 'pipe',
  });
  client = new Client({ name: 'test', version: '0.0.0' });
  await client.connect(transport);
  return { client, transport };
};

const textOf = (r: unknown): string =>
  (r as { content: { text: string }[] }).content[0]?.text ?? '';

beforeEach(() => {
  expect(existsSync(BIN), `${BIN} is missing; run npx tsc -b first`).toBe(true);
  root = mkdtempSync(join(tmpdir(), 'ghoul-mcp-srv-'));
});

afterEach(async () => {
  await client?.close();
  client = undefined;
  rmSync(root, { recursive: true, force: true });
});

describe('spawned MCP server', () => {
  it('lists exactly get_pet_status and list_symptoms', async () => {
    const { client: c } = await connect();
    const { tools } = await c.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual(['get_pet_status', 'list_symptoms']);
  });

  it('returns data from a temp project', async () => {
    savePet();
    const { client: c } = await connect();
    const status = await c.callTool({ name: 'get_pet_status', arguments: {} });
    expect(status.isError).toBeFalsy();
    expect(textOf(status)).toContain('Mood: sick. Stage: sprout (12 XP). Health: 41/100.');
    const symptoms = await c.callTool({ name: 'list_symptoms', arguments: {} });
    expect(textOf(symptoms)).toContain('1. [bad] tests: 2 tests are failing. Next: Fix them.');
  });

  it('returns an error result for a missing file and keeps running', async () => {
    const { client: c, transport } = await connect();
    const missing = await c.callTool({ name: 'get_pet_status', arguments: {} });
    expect(missing.isError).toBe(true);
    expect(textOf(missing)).toContain(join(root, '.repoghoul', 'state.json'));
    expect(textOf(missing)).toContain('repoghoul scan');
    expect(transport.pid).not.toBeNull();
    savePet();
    const again = await c.callTool({ name: 'get_pet_status', arguments: {} });
    expect(again.isError).toBeFalsy();
  });

  it('writes only MCP frames to stdout and JSON lines to stderr', async () => {
    const child = spawn(process.execPath, [BIN], {
      env: { ...process.env, REPOGHOUL_ROOT: root },
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let out = '';
    let err = '';
    child.stdout.on('data', (d: Buffer) => (out += d.toString()));
    child.stderr.on('data', (d: Buffer) => (err += d.toString()));
    const send = (m: object) => child.stdin.write(`${JSON.stringify(m)}\n`);
    send({
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: '2025-03-26',
        capabilities: {},
        clientInfo: { name: 'raw', version: '0.0.0' },
      },
    });
    send({ jsonrpc: '2.0', method: 'notifications/initialized' });
    send({
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/call',
      params: { name: 'get_pet_status', arguments: {} },
    });
    await vi.waitFor(() => expect(out.trim().split('\n').length).toBeGreaterThanOrEqual(2), {
      timeout: 5000,
    });
    child.kill();
    for (const line of out.trim().split('\n')) {
      expect(JSON.parse(line)).toMatchObject({ jsonrpc: '2.0' });
    }
    const logs = err
      .trim()
      .split('\n')
      .map((l) => JSON.parse(l) as Record<string, unknown>);
    expect(logs.length).toBeGreaterThan(0);
    for (const l of logs) {
      expect(l).toMatchObject({ scope: 'mcp-server' });
      expect(l).toHaveProperty('ts');
      expect(l).toHaveProperty('level');
      expect(l).toHaveProperty('msg');
    }
  });
});
