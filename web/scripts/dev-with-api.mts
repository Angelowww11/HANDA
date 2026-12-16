import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import handler from '../api/handa.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const port = Number(process.env.HANDA_DEV_PORT ?? 3000);
const hmrPort = Number(process.env.HANDA_HMR_PORT ?? 24679);
const vite = await createViteServer({
  root,
  appType: 'spa',
  server: { middlewareMode: true, hmr: { port: hmrPort },
    watch: { ignored: ['**/dist/**', '**/test-results/**', '**/qa/**'] } },
});
const server = createServer(async (incoming, outgoing) => {
  if (incoming.url?.split('?')[0] !== '/api/handa') {
    vite.middlewares(incoming, outgoing);
    return;
  }
  const request = incoming as VercelRequest,
    response = outgoing as VercelResponse;
  response.status = (status: number) => {
    response.statusCode = status;
    return response;
  };
  response.json = (value: unknown) => {
    response.setHeader('Content-Type', 'application/json');
    response.end(JSON.stringify(value));
    return response;
  };
  let body = '';
  for await (const chunk of incoming) {
    body += chunk.toString();
    if (Buffer.byteLength(body) > 1_100_000) {
      response.status(413).json({ error: 'This request is too large.' });
      return;
    }
  }
  request.body = body;
  await handler(request, response);
});
server.listen(port, '127.0.0.1', () =>
  console.log(`HANDA frontend and private API: http://127.0.0.1:${port}/`),
);
const close = () => {
  server.close();
  void vite.close().then(() => process.exit());
};
process.on('SIGINT', close);
process.on('SIGTERM', close);
