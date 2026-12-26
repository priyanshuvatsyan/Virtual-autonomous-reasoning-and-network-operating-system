/**
 * server.js — Backend HTTP server entry point.
 * Starts the Node.js HTTP server on 127.0.0.1, delegates API requests to
 * handleApi, and returns JSON 404/500 responses for unmatched or failed routes.
 */
import { createServer } from 'node:http';
import { handleApi } from './api.js';

const port = Number(process.env.PORT || 3000);
createServer(async (req, res) => {
  try {
    if (await handleApi(req, res)) return;
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Not found' }));
  } catch (error) {
    if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Request failed. Check the backend configuration.' }));
  }
}).listen(port, '127.0.0.1', () => console.log(`Backend listening on http://127.0.0.1:${port}`));