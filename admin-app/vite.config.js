import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'

// Local test relay: lets the customer website (another port on this computer) share data with this
// admin app while Firebase is not set up yet. Only exists in `npm run dev` / `npm run preview`.
//   /api/requests         sell / buy requests
//   /api/listings         properties posted by sellers  (GET gives { items, deleted })
//   /api/requests/stream  live "something changed" events
// Data is kept in .data/*.json. With real Firebase keys this relay is not used at all.
function localRelay() {
  const dir = path.resolve('.data');
  const readJson = (name, fallback) => { try { return JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8')); } catch { return fallback; } };
  const writeJson = (name, data) => { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, name), JSON.stringify(data)); };

  // browsers connected to /api/requests/stream are told the moment anything changes
  const clients = new Set();
  const broadcast = () => clients.forEach(r => { try { r.write('data: changed\n\n'); } catch { clients.delete(r); } });

  const handler = (req, res, next) => {
    const url = req.url.split('?')[0];
    const isRequests = url.startsWith('/api/requests');
    const isListings = url.startsWith('/api/listings');
    if (!isRequests && !isListings) return next();

    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') { res.statusCode = 204; return res.end(); }

    const send = (code, body) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(body)); };
    const id = decodeURIComponent(url.split('/')[3] || '');

    if (url === '/api/requests/stream') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive', 'Access-Control-Allow-Origin': '*' });
      res.write('retry: 2000\n\n');
      clients.add(res);
      const beat = setInterval(() => { try { res.write(': hb\n\n'); } catch { /* closed */ } }, 20000);
      req.on('close', () => { clients.delete(res); clearInterval(beat); });
      return;
    }

    // ---------- listings ----------
    if (isListings) {
      const file = 'listings.json';
      const tomb = 'deleted-listings.json';
      if (req.method === 'GET') return send(200, { items: readJson(file, []), deleted: readJson(tomb, []) });

      let raw = '';
      req.on('data', c => { raw += c; if (raw.length > 30e6) req.destroy(); });
      req.on('end', () => {
        let body = {};
        try { body = raw ? JSON.parse(raw) : {}; } catch { return send(400, { error: 'bad json' }); }
        const list = readJson(file, []);
        const deleted = readJson(tomb, []);

        if (req.method === 'POST') {
          if (!body.id || !body.title) return send(400, { error: 'missing fields' });
          if (deleted.includes(body.id)) return send(200, { ok: true, ignored: 'deleted' }); // admin removed it
          const i = list.findIndex(l => l.id === body.id);
          const stamp = l => String(l.updatedAt || l.createdAt || '');
          if (i >= 0 && stamp(list[i]) > stamp(body)) return send(200, { ok: true, ignored: 'older' }); // never overwrite a newer decision with an old copy
          if (i >= 0) list[i] = body; else list.unshift(body);
          writeJson(file, list);
          broadcast();
          return send(200, { ok: true });
        }
        if (req.method === 'PATCH' && id) {
          const i = list.findIndex(l => l.id === id);
          if (i < 0) return send(404, { error: 'not found' });
          list[i] = { ...list[i], status: body.status, updatedAt: new Date().toISOString() };
          writeJson(file, list);
          broadcast();
          return send(200, list[i]);
        }
        if (req.method === 'DELETE' && id) {
          writeJson(file, list.filter(l => l.id !== id));
          if (!deleted.includes(id)) { deleted.push(id); writeJson(tomb, deleted); }
          broadcast();
          return send(200, { ok: true });
        }
        return send(405, { error: 'method not allowed' });
      });
      return;
    }

    // ---------- requests ----------
    const file = 'requests.json';
    if (req.method === 'GET') return send(200, readJson(file, []));

    let raw = '';
    req.on('data', c => { raw += c; if (raw.length > 30e6) req.destroy(); });
    req.on('end', () => {
      let body = {};
      try { body = raw ? JSON.parse(raw) : {}; } catch { return send(400, { error: 'bad json' }); }
      const list = readJson(file, []);

      if (req.method === 'POST') {
        if (!body.id || !body.type) return send(400, { error: 'missing fields' });
        if (!list.some(r => r.id === body.id)) { list.unshift({ ...body, status: 'pending' }); writeJson(file, list); broadcast(); }
        return send(200, { ok: true });
      }
      if (req.method === 'PATCH' && id) {
        const i = list.findIndex(r => r.id === id);
        if (i < 0) return send(404, { error: 'not found' });
        list[i] = { ...list[i], status: body.status, updatedAt: new Date().toISOString() };
        writeJson(file, list);
        broadcast();
        return send(200, list[i]);
      }
      if (req.method === 'DELETE' && id) { writeJson(file, list.filter(r => r.id !== id)); broadcast(); return send(200, { ok: true }); }
      return send(405, { error: 'method not allowed' });
    });
  };

  return {
    name: 'local-relay',
    configureServer(server) { server.middlewares.use(handler); },
    configurePreviewServer(server) { server.middlewares.use(handler); },
  };
}

export default defineConfig({
  plugins: [react(), localRelay()],
})
