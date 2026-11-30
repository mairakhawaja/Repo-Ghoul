import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { createLogger } from '@repo-ghoul/core';
import type { Logger } from '@repo-ghoul/core';
import { z } from 'zod';
import { readState } from './read-state.js';
import type { ReadResult } from './read-state.js';
import { getPetStatus, listSymptoms } from './tools.js';
import type { ToolResult } from './tools.js';

export const SERVER_NAME = 'repo-ghoul';
export const SERVER_VERSION = '0.1.0';

// Neither tool takes arguments. Unknown keys are rejected at the boundary.
const noArgs = z.object({}).strict();

export interface ServerOptions {
  /** Project root that holds `.repoghoul/state.json`. */
  root: string;
  log?: Logger;
}

/** Build the MCP server with its two read-only tools. Each call re-reads the saved state. */
export function createServer({ root, log = createLogger('mcp-server') }: ServerOptions): McpServer {
  const server = new McpServer({ name: SERVER_NAME, version: SERVER_VERSION });

  const wrap = (name: string, handler: (read: ReadResult) => ToolResult) => async () => {
    const read = await readState(root);
    const result = handler(read);
    log.info('tool call', { tool: name, state: read.kind, isError: result.isError === true });
    return result;
  };

  server.registerTool(
    'get_pet_status',
    {
      description:
        "Mood, stage, XP, health and per-stat scores of the project's Repo Ghoul pet, from the last saved scan.",
      inputSchema: noArgs,
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    wrap('get_pet_status', getPetStatus),
  );

  server.registerTool(
    'list_symptoms',
    {
      description:
        'What is wrong with the project, worst first, each with a plain-language reason and a next step.',
      inputSchema: noArgs,
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    wrap('list_symptoms', listSymptoms),
  );

  return server;
}
