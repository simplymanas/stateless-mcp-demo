import { UtcpClient, UtcpClientConfigSerializer } from '@utcp/sdk';
import { HttpCallTemplateSerializer } from '@utcp/http'; // importing it registers the HTTP protocol

const manual = new HttpCallTemplateSerializer().validateDict({
  name: 'deploy_api',
  call_template_type: 'http',
  http_method: 'GET',
  url: 'http://127.0.0.1:4000/utcp' // where the manual lives
});

const config = new UtcpClientConfigSerializer().validateDict({ manual_call_templates: [manual] });
const client = await UtcpClient.create(process.cwd(), config);

const tools = await client.searchTools('services');
console.log('found:', tools.map((t) => t.name));

// This goes straight to GET /services: no MCP server in between.
const result = await client.callTool('deploy_api.list_services', {});
console.log('result:', result);

await client.close();
