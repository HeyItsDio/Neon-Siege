import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import worker, { attachBombSocket, attachDuelSocket, attachInfectionSocket, bombRoomAvailable, duelRoomAvailable, infectionRoomAvailable } from '../worker/index.js';

const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || '0.0.0.0';
const server = createServer(async (request, response) => {
  const url = new URL(request.url || '/', 'http://' + (request.headers.host || 'localhost'));
  const result = await worker.fetch(new Request(url, { method: request.method }));
  response.writeHead(result.status, Object.fromEntries(result.headers));
  response.end(Buffer.from(await result.arrayBuffer()));
});

function websocketFrame(payload, opcode = 1) {
  const body = Buffer.isBuffer(payload) ? payload : Buffer.from(payload);
  if (body.length < 126) return Buffer.concat([Buffer.from([0x80 | opcode, body.length]), body]);
  const header = Buffer.alloc(4); header[0] = 0x80 | opcode; header[1] = 126; header.writeUInt16BE(body.length, 2);
  return Buffer.concat([header, body]);
}

server.on('upgrade', (request, socket) => {
  const url = new URL(request.url || '/', 'http://' + (request.headers.host || 'localhost'));
  if (url.pathname !== '/multiplayer' || !request.headers['sec-websocket-key']) { socket.destroy(); return; }
  const room = (url.searchParams.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  const name = (url.searchParams.get('name') || 'PLAYER').toUpperCase().replace(/[^A-Z0-9 _-]/g, '').slice(0, 16) || 'PLAYER';
  const mode = url.searchParams.get('mode'), bombMode = mode === 'bomb', infectionMode = mode === 'infection', available = bombMode ? bombRoomAvailable(room) : infectionMode ? infectionRoomAvailable(room) : duelRoomAvailable(room);
  if (!room || !available) { socket.write('HTTP/1.1 409 Conflict\r\nConnection: close\r\n\r\n'); socket.destroy(); return; }
  const accept = createHash('sha1').update(request.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');
  const listeners = { message: [], close: [] };
  const peer = {
    send(data) { if (socket.writable) socket.write(websocketFrame(data)); },
    addEventListener(type, handler) { (listeners[type] ||= []).push(handler); },
    close() { socket.end(websocketFrame(Buffer.alloc(0), 8)); }
  };
  if (bombMode) attachBombSocket(room, name, peer, process.env.NEON_TEST_BOMB_TIMERS ? { bombMs: 450, cooldownMs: 100 } : undefined);
  else if (infectionMode) attachInfectionSocket(room, name, peer, process.env.NEON_TEST_BOMB_TIMERS ? { headStart: 20 } : undefined);
  else attachDuelSocket(room, name, peer);
  let pending = Buffer.alloc(0), closed = false;
  const close = () => { if (closed) return; closed = true; for (const handler of listeners.close) handler({}); };
  socket.on('data', chunk => {
    pending = Buffer.concat([pending, chunk]);
    while (pending.length >= 2) {
      const opcode = pending[0] & 0x0f, masked = (pending[1] & 0x80) !== 0; let length = pending[1] & 0x7f, offset = 2;
      if (length === 126) { if (pending.length < 4) return; length = pending.readUInt16BE(2); offset = 4; }
      else if (length === 127) { socket.destroy(); return; }
      const maskLength = masked ? 4 : 0; if (pending.length < offset + maskLength + length) return;
      const mask = masked ? pending.subarray(offset, offset + 4) : null; offset += maskLength;
      const payload = Buffer.from(pending.subarray(offset, offset + length)); pending = pending.subarray(offset + length);
      if (mask) for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i % 4];
      if (opcode === 1) for (const handler of listeners.message) handler({ data: payload.toString() });
      else if (opcode === 8) { socket.end(websocketFrame(Buffer.alloc(0), 8)); close(); return; }
      else if (opcode === 9 && socket.writable) socket.write(websocketFrame(payload, 10));
    }
  });
  socket.on('close', close); socket.on('error', close);
});

server.listen(port, host, () => {
  console.log('Neon Siege is live at http://127.0.0.1:' + port);
  console.log('For LAN multiplayer, open http://<this-computer-LAN-IP>:' + port + ' on both devices.');
});
