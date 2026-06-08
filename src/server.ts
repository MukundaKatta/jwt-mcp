#!/usr/bin/env node
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

const VERSION = '0.1.1';

export interface DecodedJwt {
  header: Record<string, unknown>;
  payload: Record<string, unknown>;
  signature: string;
  expired: boolean | null;
}

export function decodeJwt(token: string, now = Date.now()): DecodedJwt {
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('not a JWT: expected 3 dot-separated segments');
  }
  const [h, p, sig] = parts;
  const header = parseSegment(h, 'header');
  const payload = parseSegment(p, 'payload');
  let expired: boolean | null = null;
  const exp = payload['exp'];
  if (typeof exp === 'number') {
    expired = exp * 1000 < now;
  }
  return { header, payload, signature: sig, expired };
}

function parseSegment(seg: string, kind: string): Record<string, unknown> {
  const json = Buffer.from(seg, 'base64url').toString('utf8');
  let v: unknown;
  try {
    v = JSON.parse(json);
  } catch (e) {
    throw new Error(`failed to parse ${kind}: ${(e as Error).message}`);
  }
  if (typeof v !== 'object' || v === null || Array.isArray(v)) {
    throw new Error(`${kind} is not a JSON object`);
  }
  return v as Record<string, unknown>;
}

const server = new Server({ name: 'jwt', version: VERSION }, { capabilities: { tools: {} } });

const TOOLS = [
  {
    name: 'decode',
    description:
      'Decode a JWT and return its header and payload as JSON. NO signature verification — for debugging only. Reports an `expired` flag if the payload has an `exp` claim.',
    inputSchema: {
      type: 'object',
      properties: { token: { type: 'string', description: 'A JWT string (3 base64url segments separated by dots).' } },
      required: ['token'],
    },
  },
] as const;

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }));

server.setRequestHandler(CallToolRequestSchema, async (req) => {
  const { name, arguments: args } = req.params;
  try {
    if (name !== 'decode') return errorResult('unknown tool: ' + name);
    const a = args as unknown as { token: string };
    return jsonResult(decodeJwt(a.token));
  } catch (err) {
    return errorResult('decode failed: ' + (err as Error).message);
  }
});

function jsonResult(value: unknown) {
  return { content: [{ type: 'text', text: JSON.stringify(value, null, 2) }] };
}
function errorResult(message: string) {
  return { isError: true, content: [{ type: 'text', text: message }] };
}

// Only start the stdio server when run as a script — not when imported by tests.
if (import.meta.url === `file://${process.argv[1]}`) {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  process.stderr.write(`jwt MCP server v${VERSION} ready on stdio\n`);
}
