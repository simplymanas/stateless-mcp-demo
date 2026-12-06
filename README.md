# stateless-mcp-demo

[![MCP server checks](https://github.com/simplymanas/stateless-mcp-demo/actions/workflows/mcp.yml/badge.svg)](https://github.com/simplymanas/stateless-mcp-demo/actions/workflows/mcp.yml)

Runnable companion code for the dev.to article **"Stateless MCP: How the 2026-07-28 Spec Changes the Way Agents Call Tools (and Where UTCP Fits)"**.

It runs one MCP tool call across **two server instances behind a plain round-robin load balancer**. Instance A asks the user a question, instance B finishes the job, and there are no sessions and no shared storage. That's what the MCP spec of 2026-07-28 makes possible.

![One tool call, two server instances: MRTR under MCP 2026-07-28](docs/04-mrtr-flow.png)

## Quick start

You need **Node.js 22+**.

```bash
git clone https://github.com/simplymanas/stateless-mcp-demo.git
cd stateless-mcp-demo
npm install
npm start
```

No git? [Download the ZIP](https://github.com/simplymanas/stateless-mcp-demo/archive/refs/heads/main.zip), unzip it, and run `npm install` then `npm start` in the folder.

`npm start` runs three processes:

| Process | Address | What it is |
|---|---|---|
| A | `http://127.0.0.1:3001/mcp` | deploy-bot, instance A |
| B | `http://127.0.0.1:3002/mcp` | deploy-bot, instance B |
| LB | `http://127.0.0.1:3000/mcp` | round-robin load balancer in front of A and B |

Leave it running and use a second terminal for the steps below.

## 1. Watch MRTR with curl

```bash
npm run demo:mrtr
```

This sends `server/discover`, then calls `deploy_service` twice through the load balancer:

1. **Round 1:** the server answers `resultType: "input_required"` with the question "Deploy api to staging?", then forgets the call.
2. **Round 2:** the same call goes again with `inputResponses` (`confirm: true`), and the server answers `resultType: "complete"`.

The `npm start` terminal shows the two rounds landing on different instances:

```text
[B] [B] deploy_service: asking for confirmation
[A] [A] deploy_service: got confirm=true
```

> `demo:mrtr` is a bash script. On Windows, run it in Git Bash or WSL.

## 2. Test it with MCP Master Tester

```bash
npm run test:mcp
```

This runs three [MCP Master Tester](https://github.com/simplymanas/mcp-master-tester) checks against the load balancer:

- **`spec`** checks the 2026-07-28 rules: `server/discover`, `resultType`, `ttlMs` and `cacheScope` on lists, stable tool order, and the right error codes for a wrong version, an unknown method and a header/body mismatch.
- **`lint`** checks the tool definitions.
- **`smoke`** calls every read-only tool.

To click through the MRTR flow yourself:

```bash
npm run tester
```

Open <http://127.0.0.1:6280>, choose **Streamable HTTP**, enter `http://127.0.0.1:3000/mcp`, click **Connect**, and run `deploy_service`. The server's question shows up as a form, and the protocol log shows two `tools/call` rows for one run of the tool.

![MCP Master Tester showing the result and two tools/call rows in the protocol log](docs/03-result.png)

## 3. Try UTCP

[UTCP](https://www.utcp.io/) lets an agent call an existing API directly, using a JSON "manual" that describes it. No MCP server sits in between.

```bash
npm run utcp:api      # terminal 1: a plain REST API that serves its manual at /utcp
npm run utcp:agent    # terminal 2: a UTCP client finds list_services and calls GET /services
```

```text
found: [ 'deploy_api.list_services' ]
result: { services: [ 'api', 'web', 'worker' ] }
```

## What's inside

```text
src/mcp/server.ts     deploy-bot: a stateless MCP server (list_services, deploy_service with MRTR)
src/mcp/lb.ts         a round-robin load balancer with no sticky sessions
src/utcp/rest-api.ts  a plain REST API plus its UTCP manual
src/utcp/agent.ts     a UTCP client that calls the API directly
scripts/mrtr.sh       the curl walkthrough used by `npm run demo:mrtr`
env/a.env, env/b.env  instance name and port for A and B
.github/workflows     CI: typecheck, MRTR demo, MCP Master Tester checks, UTCP example
```

| Script | What it does |
|---|---|
| `npm start` | Instances A and B plus the load balancer |
| `npm run server` | One instance on :3001, without the load balancer |
| `npm run demo:mrtr` | The curl MRTR walkthrough |
| `npm run test:mcp` | MCP Master Tester `spec`, `lint` and `smoke` |
| `npm run tester` | The MCP Master Tester web UI on :6280 |
| `npm run utcp:api` / `utcp:agent` | The UTCP example |
| `npm run typecheck` | TypeScript check |

## Break it on purpose

The fastest way to learn the new protocol is to watch it refuse things:

- Remove the `Mcp-Method` header in `scripts/mrtr.sh`: HTTP 400 and error `-32020` (headers and body disagree).
- Remove `clientCapabilities` from `_meta`: error `-32602`, invalid `_meta` envelope.
- Change `MCP-Protocol-Version` to `2027-01-01`: error `-32022`, unsupported protocol version.
- Answer `confirm: false` in round 2: the tool returns `Cancelled.` (and the script exits with an error, because it expects a deploy).

## Built with

- [`@modelcontextprotocol/server`](https://www.npmjs.com/package/@modelcontextprotocol/server) 2.4.0 and [`@modelcontextprotocol/node`](https://www.npmjs.com/package/@modelcontextprotocol/node) (MCP TypeScript SDK v2)
- [`@utcp/sdk`](https://www.npmjs.com/package/@utcp/sdk) 1.2.0 and [`@utcp/http`](https://www.npmjs.com/package/@utcp/http)
- [MCP Master Tester](https://github.com/simplymanas/mcp-master-tester)

## License

MIT © [Manas Dash (@simplymanas)](https://github.com/simplymanas)
