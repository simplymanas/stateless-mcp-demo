#!/usr/bin/env bash
# Walks one MRTR tool call through the load balancer with plain curl.
# Run `npm start` first. Exits non-zero if the deploy does not complete.
set -euo pipefail

URL="${MCP_URL:-http://127.0.0.1:3000/mcp}"
META='"_meta":{"io.modelcontextprotocol/protocolVersion":"2026-07-28","io.modelcontextprotocol/clientInfo":{"name":"curl","version":"1.0"},"io.modelcontextprotocol/clientCapabilities":{"elicitation":{"form":{}}}}'
ARGS='"name":"deploy_service","arguments":{"service":"api","env":"staging"}'

post() { # <method> <mcp-name or empty> <params-json>
  curl -sS "$URL" \
    -H 'Content-Type: application/json' \
    -H 'Accept: application/json, text/event-stream' \
    -H 'MCP-Protocol-Version: 2026-07-28' \
    -H "Mcp-Method: $1" \
    ${2:+-H "Mcp-Name: $2"} \
    -d "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"$1\",\"params\":$3}"
}

echo "== server/discover"
post server/discover "" "{$META}"
echo; echo

echo "== Round 1: tools/call deploy_service (no answer yet)"
ROUND1=$(post tools/call deploy_service "{$ARGS,$META}")
echo "$ROUND1"
grep -q '"resultType":"input_required"' <<<"$ROUND1" || { echo "expected input_required" >&2; exit 1; }
echo

echo "== Round 2: same call + inputResponses (confirm: true)"
ROUND2=$(post tools/call deploy_service "{$ARGS,\"inputResponses\":{\"confirm\":{\"action\":\"accept\",\"content\":{\"confirm\":true}}},$META}")
echo "$ROUND2"
grep -q 'Deployed api to staging' <<<"$ROUND2" || { echo "expected the deploy to complete" >&2; exit 1; }
echo
echo "✔ MRTR completed. Check the A and B logs from 'npm start' to see which instance served each round."
