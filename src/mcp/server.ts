import { createServer } from 'node:http';
import { McpServer, createMcpHandler, inputRequired, acceptedContent } from '@modelcontextprotocol/server';
import { toNodeHandler } from '@modelcontextprotocol/node';
import * as z from 'zod/v4';

const PORT = Number(process.env.PORT ?? 3001);
const INSTANCE = process.env.INSTANCE ?? 'A';

const SERVICES = ['api', 'web', 'worker'] as const;

// A fresh McpServer for every HTTP request: nothing survives between calls.
function buildServer(): McpServer {
  const server = new McpServer(
    { name: 'deploy-bot', version: '1.0.0' },
    { cacheHints: { 'tools/list': { ttlMs: 60_000, cacheScope: 'public' } } }
  );

  server.registerTool(
    'list_services',
    {
      description: 'List the services that can be deployed. Use before deploy_service to get a valid name.',
      inputSchema: z.object({}),
      annotations: { readOnlyHint: true }
    },
    async () => ({
      content: [{ type: 'text', text: `services: ${SERVICES.join(', ')} (instance ${INSTANCE})` }]
    })
  );

  const confirmSchema = z.object({ confirm: z.boolean().describe('Deploy now?') });

  server.registerTool(
    'deploy_service',
    {
      description: 'Deploy one service to an environment. Asks the user to confirm first. Do not use to list services.',
      inputSchema: z.object({
        service: z.enum(SERVICES).describe('Service to deploy, e.g. "api"'),
        env: z.enum(['staging', 'prod']).describe('Target environment, e.g. "staging"')
      }),
      annotations: { destructiveHint: true }
    },
    async ({ service, env }, ctx) => {
      const answer = acceptedContent(ctx.mcpReq.inputResponses, 'confirm', confirmSchema);

      // Round 1: no answer yet, so ask. The connection closes after this.
      if (answer === undefined) {
        console.error(`[${INSTANCE}] deploy_service: asking for confirmation`);
        return inputRequired({
          inputRequests: {
            confirm: inputRequired.elicit({
              message: `Deploy ${service} to ${env}?`,
              requestedSchema: confirmSchema
            })
          }
        });
      }

      // Round 2: the client retried the same call with the answer attached.
      console.error(`[${INSTANCE}] deploy_service: got confirm=${answer.confirm}`);
      const text = answer.confirm ? `Deployed ${service} to ${env}.` : 'Cancelled.';
      return { content: [{ type: 'text', text: `${text} (instance ${INSTANCE})` }] };
    }
  );

  return server;
}

const handler = createMcpHandler(buildServer);
createServer(toNodeHandler(handler)).listen(PORT, '127.0.0.1', () =>
  console.error(`deploy-bot instance ${INSTANCE} on http://127.0.0.1:${PORT}/mcp`)
);
