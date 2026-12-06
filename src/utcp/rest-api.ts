import { createServer } from 'node:http';

// rest-api.ts: an ordinary REST API, plus a manual at GET /utcp
const manual = {
  utcp_version: '1.0.0',
  manual_version: '1.0.0',
  tools: [
    {
      name: 'list_services',
      description: 'List the services that can be deployed.',
      tags: ['deploy', 'services'],
      inputs: { type: 'object', properties: {} },
      outputs: { type: 'object', properties: { services: { type: 'array', items: { type: 'string' } } } },
      tool_call_template: {
        call_template_type: 'http',
        http_method: 'GET',
        url: 'http://127.0.0.1:4000/services'
      }
    }
  ]
};

createServer((req, res) => {
  const send = (body: unknown) => {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(body));
  };
  if (req.url === '/utcp') return send(manual);
  if (req.url === '/services') return send({ services: ['api', 'web', 'worker'] });
  res.writeHead(404).end();
}).listen(4000, '127.0.0.1', () => console.error('REST API on http://127.0.0.1:4000'));
