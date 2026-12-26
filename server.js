// Сервер Feather Fury: раздаёт игру (index.html) и пересылает данные игроков через WebSocket.
// Запуск: npm install && node server.js   (порт берётся из переменной PORT, по умолчанию 3000)
const http = require('http'), fs = require('fs'), path = require('path');
const { WebSocketServer } = require('ws');
const server = http.createServer((q, r) => {
  fs.readFile(path.join(__dirname, 'index.html'), (e, d) => {
    r.writeHead(e ? 404 : 200, { 'Content-Type': 'text/html; charset=utf-8' });
    r.end(e ? 'not found' : d);
  });
});
const wss = new WebSocketServer({ server, maxPayload: 8192 });
const rooms = {}; let n = 0;
const send = (w, o) => { if (w.readyState === 1) w.send(JSON.stringify(o)); };
wss.on('connection', (ws, req) => {
  const name = (req.url || '/').split('?')[0].slice(0, 20);   // /s1 и /s2 — два сервера
  const R = rooms[name] = rooms[name] || {};
  const id = 'p' + (++n);
  R[id] = { ws, p: {} };
  const snap = {}; for (const k in R) snap[k] = R[k].p;
  send(ws, { t: 'hello', id, peers: snap });
  for (const k in R) if (k !== id) send(R[k].ws, { t: 'p', id, p: {} });
  ws.on('message', m => {
    let o; try { o = JSON.parse(m); } catch (e) { return; }
    if (o.t === 'p' && o.d && typeof o.d === 'object') {
      Object.assign(R[id].p, o.d);
      for (const k in R) send(R[k].ws, { t: 'p', id, p: R[id].p });
    } else if (o.t === 'e' && typeof o.k === 'string' && o.k.length < 20) {
      for (const k in R) if (k !== id) send(R[k].ws, { t: 'e', k: o.k, d: o.d, from: id });
    }
  });
  ws.on('close', () => { delete R[id]; for (const k in R) send(R[k].ws, { t: 'left', id }); });
});
server.listen(process.env.PORT || 3000, () => console.log('Feather Fury server on :' + (process.env.PORT || 3000)));
