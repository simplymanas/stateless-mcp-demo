import { createServer, request } from 'node:http';

// A plain round-robin load balancer: no sticky sessions, no shared storage.
const backends = [3001, 3002];
let next = 0;

createServer((req, res) => {
  const port = backends[next++ % backends.length];
  const upstream = request(
    { host: '127.0.0.1', port, path: req.url, method: req.method, headers: req.headers },
    (up) => {
      res.writeHead(up.statusCode ?? 502, up.headers);
      up.pipe(res);
    }
  );
  req.pipe(upstream);
}).listen(3000, '127.0.0.1', () => console.error('load balancer on http://127.0.0.1:3000/mcp'));
