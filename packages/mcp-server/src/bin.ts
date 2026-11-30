#!/usr/bin/env node
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createLogger } from '@repo-ghoul/core';
import { resolveRoot } from './read-state.js';
import { createServer } from './server.js';

const log = createLogger('mcp-server');
const root = resolveRoot(process.env, process.cwd());

process.on('uncaughtException', (e) => log.error('uncaught exception', { error: e.message }));
process.on('unhandledRejection', (e) =>
  log.error('unhandled rejection', { error: e instanceof Error ? e.message : String(e) }),
);

const server = createServer({ root, log });
await server.connect(new StdioServerTransport());
log.info('server started', { root });
