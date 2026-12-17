import path from 'path';
import fs from 'fs';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { handlePopupDiscountRequest } from './server/send-popup-email.handler.shared.js';
import { handleCartAbandonmentRequest } from './server/cart-abandonment.handler.shared.js';
import { extractClientContext } from './server/meta-capi.shared.js';
import { handleReturnRequest } from './server/return-request.shared.js';
import { handleTrackOrderRequest } from './server/track-order.shared.js';
import { handleAdminOrdersRequest } from './server/admin-orders.shared.js';
import { handleMetaEventRequest } from './server/meta-event.handler.shared.js';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  const readDotEnvValue = (name: string) => {
    try {
      const content = fs.readFileSync(path.resolve(process.cwd(), '.env'), 'utf8');
      const lines = content.split(/\r?\n/);
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const idx = trimmed.indexOf('=');
        if (idx <= 0) continue;
        const rawKey = trimmed.slice(0, idx).trim();
        const key = rawKey.startsWith('export ') ? rawKey.slice(7).trim() : rawKey;
        const value = trimmed.slice(idx + 1).trim().replace(/^['"]|['"]$/g, '');
        if (key === name && value) return value;
      }
      return '';
    } catch {
      return '';
    }
  };
  const getConfigEnv = (name: string) => {
    const fromLoaded = env[name];
    if (typeof fromLoaded === 'string' && fromLoaded.trim()) return fromLoaded.trim();
    const fromProcess = process.env[name];
    if (typeof fromProcess === 'string' && fromProcess.trim()) return fromProcess.trim();
    const fromDotEnv = readDotEnvValue(name);
    if (fromDotEnv) return fromDotEnv;
    return '';
  };
  return {
    server: {
      port: 3000,
      host: '0.0.0.0',
    },
    plugins: [
      react(),
      {
        name: 'dev-popup-email-api',
        configureServer(server) {
          server.middlewares.use('/api/send-popup-email', async (req, res) => {
            if (req.method === 'OPTIONS') {
              res.statusCode = 200;
              res.end();
              return;
            }
            if (req.method !== 'POST') {
              res.statusCode = 405;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: 'Method not allowed.' }));
              return;
            }

            try {
              const body = await new Promise<string>((resolve, reject) => {
                let raw = '';
                req.on('data', (chunk) => {
                  raw += chunk;
                });
                req.on('end', () => resolve(raw));
                req.on('error', reject);
              });

              let parsed: Record<string, unknown> = {};
              try {
                parsed = body.trim() ? JSON.parse(body) : {};
              } catch {
                res.statusCode = 400;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ error: 'Invalid JSON body.' }));
                return;
              }
              const result = await handlePopupDiscountRequest(parsed, getConfigEnv, extractClientContext(req));

              res.statusCode = result.status;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(result.body));
            } catch (error) {
              console.error('dev-popup-email-api error:', error);
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: 'Could not process email request.' }));
            }
          });
          server.middlewares.use('/api/cart-abandonment', async (req, res) => {
            if (req.method === 'OPTIONS') {
              res.statusCode = 200;
              res.end();
              return;
            }
            if (req.method !== 'POST') {
              res.statusCode = 405;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: 'Method not allowed.' }));
              return;
            }

            try {
              const body = await new Promise<string>((resolve, reject) => {
                let raw = '';
                req.on('data', (chunk) => {
                  raw += chunk;
                });
                req.on('end', () => resolve(raw));
                req.on('error', reject);
              });

              let parsed: Record<string, unknown> = {};
              try {
                parsed = body.trim() ? JSON.parse(body) : {};
              } catch {
                res.statusCode = 400;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ error: 'Invalid JSON body.' }));
                return;
              }
              const result = await handleCartAbandonmentRequest(parsed, getConfigEnv, extractClientContext(req));

              res.statusCode = result.status;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(result.body));
            } catch (error) {
              console.error('dev-cart-abandonment-api error:', error);
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: 'Could not process cart abandonment request.' }));
            }
          });
          server.middlewares.use('/api/meta-event', async (req, res) => {
            if (req.method === 'OPTIONS') {
              res.statusCode = 200;
              res.end();
              return;
            }
            if (req.method !== 'POST') {
              res.statusCode = 405;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: 'Method not allowed.' }));
              return;
            }

            try {
              const body = await new Promise<string>((resolve, reject) => {
                let raw = '';
                req.on('data', (chunk) => { raw += chunk; });
                req.on('end', () => resolve(raw));
                req.on('error', reject);
              });

              let parsed: Record<string, unknown> = {};
              try {
                parsed = body.trim() ? JSON.parse(body) : {};
              } catch {
                res.statusCode = 400;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ error: 'Invalid JSON body.' }));
                return;
              }

              const result = await handleMetaEventRequest(parsed, getConfigEnv, extractClientContext(req));
              res.statusCode = result.status;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(result.body));
            } catch (error) {
              console.error('dev-meta-event-api error:', error);
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: 'Could not process meta event.' }));
            }
          });
          server.middlewares.use('/api/admin-orders', async (req, res) => {
            const sendJson = (status: number, payload: unknown) => {
              res.statusCode = status;
              res.setHeader('Content-Type', 'application/json');
              res.setHeader('Cache-Control', 'no-store');
              res.end(JSON.stringify(payload));
            };
            try {
              let parsed: unknown = {};
              if (req.method === 'POST') {
                const raw = await new Promise<string>((resolve, reject) => {
                  let data = '';
                  req.on('data', (chunk) => {
                    data += chunk;
                  });
                  req.on('end', () => resolve(data));
                  req.on('error', reject);
                });
                try {
                  parsed = raw.trim() ? JSON.parse(raw) : {};
                } catch {
                  sendJson(400, { error: 'Invalid JSON body.' });
                  return;
                }
              }
              const url = new URL(req.url || '', 'http://localhost');
              const query = Object.fromEntries(url.searchParams.entries());
              const result = await handleAdminOrdersRequest(
                { method: req.method || 'GET', headers: req.headers as Record<string, string | undefined>, query, body: parsed },
                getConfigEnv
              );
              sendJson(result.status, result.body);
            } catch (error) {
              console.error('dev-admin-orders-api error:', error);
              sendJson(500, { error: 'Internal server error.' });
            }
          });
          server.middlewares.use('/api/track-order', async (req, res) => {
            const sendJson = (status: number, payload: unknown) => {
              res.statusCode = status;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(payload));
            };
            if (req.method === 'OPTIONS') {
              res.statusCode = 204;
              res.end();
              return;
            }
            if (req.method !== 'POST') {
              sendJson(405, { error: 'Method not allowed.' });
              return;
            }
            try {
              const raw = await new Promise<string>((resolve, reject) => {
                let data = '';
                req.on('data', (chunk) => {
                  data += chunk;
                });
                req.on('end', () => resolve(data));
                req.on('error', reject);
              });
              let parsed: Record<string, unknown> = {};
              try {
                parsed = raw.trim() ? JSON.parse(raw) : {};
              } catch {
                sendJson(400, { error: 'Invalid JSON body.' });
                return;
              }
              const result = await handleTrackOrderRequest(parsed, getConfigEnv);
              sendJson(result.status, result.body);
            } catch (error) {
              console.error('dev-track-order-api error:', error);
              sendJson(500, { error: 'Internal server error.' });
            }
          });
          server.middlewares.use('/api/return-request', async (req, res) => {
            if (req.method === 'OPTIONS') {
              res.statusCode = 200;
              res.end();
              return;
            }
            if (req.method !== 'POST') {
              res.statusCode = 405;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: 'Method not allowed.' }));
              return;
            }

            try {
              const body = await new Promise<string>((resolve, reject) => {
                let raw = '';
                req.on('data', (chunk) => {
                  raw += chunk;
                });
                req.on('end', () => resolve(raw));
                req.on('error', reject);
              });

              let parsed: Record<string, unknown> = {};
              try {
                parsed = body.trim() ? JSON.parse(body) : {};
              } catch {
                res.statusCode = 400;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ error: 'Invalid JSON body.' }));
                return;
              }

              const result = await handleReturnRequest(parsed, getConfigEnv);
              res.statusCode = result.status;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(result.body));
            } catch (error) {
              console.error('dev-return-request-api error:', error);
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: 'Could not process return request.' }));
            }
          });
        },
      },
    ],
    define: {
      'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
      'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY)
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      }
    },
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      sourcemap: false
    }
  };
});
