'use strict';
/* Jaque Mate — MVP de ajedrez en línea con salas privadas.
   Solo biblioteca estándar de Node.js: HTTP + Server-Sent Events.
   Estado en memoria (ver README para lo que falta en producción). */

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const Chess = require('./chess');

const PUBLIC_DIR = path.join(__dirname, 'public');
const ROOM_TTL_MS = 6 * 60 * 60 * 1000; // salas inactivas se borran a las 6 h
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sin caracteres ambiguos

const rooms = new Map(); // código -> sala

function makeCode() {
  let code;
  do {
    code = Array.from({ length: 6 }, () => CODE_ALPHABET[crypto.randomInt(CODE_ALPHABET.length)]).join('');
  } while (rooms.has(code));
  return code;
}
function makeToken() { return crypto.randomBytes(24).toString('hex'); }
function cleanName(name, fallback) {
  const clean = String(name || '').replace(/[<>&"']/g, '').trim().slice(0, 24);
  return clean || fallback;
}

function newGame() {
  return {
    chess: Chess.initialState(),
    history: [],          // jugadas en notación española
    status: 'waiting',    // waiting | playing | finished
    result: null,         // '1-0' | '0-1' | '1/2-1/2'
    endReason: null,      // checkmate | stalemate | resign | draw | ...
    drawOfferBy: null,    // 'w' | 'b' | null
    rematchOfferBy: null,
    lastMove: null,
  };
}

function createRoom(name) {
  const code = makeCode();
  const room = {
    code,
    createdAt: Date.now(),
    lastActivityAt: Date.now(),
    players: {
      w: { name: cleanName(name, 'Jugador 1'), token: makeToken(), connections: new Set() },
      b: null,
    },
    game: newGame(),
  };
  rooms.set(code, room);
  return room;
}

function playerColor(room, token) {
  if (!token) return null;
  if (room.players.w && room.players.w.token === token) return 'w';
  if (room.players.b && room.players.b.token === token) return 'b';
  return null;
}

/* Vista pública de la sala para un jugador (nunca incluye tokens ajenos). */
function roomView(room, color) {
  const g = room.game;
  const status = Chess.gameStatus(g.chess);
  const playerView = p => (p ? { name: p.name, connected: p.connections.size > 0 } : null);
  return {
    code: room.code,
    you: color,
    players: { w: playerView(room.players.w), b: playerView(room.players.b) },
    board: g.chess.board,
    turn: g.chess.turn,
    castling: g.chess.castling,
    ep: g.chess.ep,
    check: status.check && g.status === 'playing',
    status: g.status,
    result: g.result,
    endReason: g.endReason,
    drawOfferBy: g.drawOfferBy,
    rematchOfferBy: g.rematchOfferBy,
    history: g.history,
    lastMove: g.lastMove,
  };
}

function broadcast(room) {
  room.lastActivityAt = Date.now();
  for (const color of ['w', 'b']) {
    const player = room.players[color];
    if (!player) continue;
    const payload = `event: state\ndata: ${JSON.stringify(roomView(room, color))}\n\n`;
    for (const res of player.connections) {
      try { res.write(payload); } catch { /* conexión muerta; se limpia al cerrar */ }
    }
  }
}

function finishGame(room, result, reason) {
  room.game.status = 'finished';
  room.game.result = result;
  room.game.endReason = reason;
  room.game.drawOfferBy = null;
}

/* ---------- HTTP ---------- */

function sendJSON(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body);
}
function sendError(res, status, message) { sendJSON(res, status, { error: message }); }

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', chunk => {
      data += chunk;
      if (data.length > 16384) { reject(new Error('Cuerpo demasiado grande')); req.destroy(); }
    });
    req.on('end', () => {
      if (!data) return resolve({});
      try { resolve(JSON.parse(data)); } catch { reject(new Error('JSON inválido')); }
    });
    req.on('error', reject);
  });
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
};

function serveStatic(req, res, pathname) {
  const file = (pathname === '/' || pathname.startsWith('/sala/')) ? 'index.html' : pathname.slice(1);
  // chess.js se comparte con el navegador para mostrar jugadas posibles.
  const fullPath = file === 'chess.js'
    ? path.join(__dirname, 'chess.js')
    : path.join(PUBLIC_DIR, file);
  if (!fullPath.startsWith(__dirname) || file.includes('..')) {
    return sendError(res, 404, 'No encontrado');
  }
  fs.readFile(fullPath, (err, content) => {
    if (err) return sendError(res, 404, 'No encontrado');
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(fullPath)] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
    });
    res.end(content);
  });
}

async function handleApi(req, res, url) {
  const parts = url.pathname.split('/').filter(Boolean); // ['api','rooms',code?,action?]

  if (req.method === 'POST' && url.pathname === '/api/rooms') {
    const body = await readBody(req);
    const room = createRoom(body.name);
    return sendJSON(res, 201, {
      code: room.code, token: room.players.w.token, color: 'w',
      invitePath: `/?sala=${room.code}`,
      state: roomView(room, 'w'),
    });
  }

  if (parts[0] !== 'api' || parts[1] !== 'rooms' || !parts[2]) {
    return sendError(res, 404, 'Ruta no encontrada');
  }
  const room = rooms.get(parts[2].toUpperCase());
  if (!room) return sendError(res, 404, 'La sala no existe o ya caducó. Revisa el código.');
  const action = parts[3] || 'state';

  if (req.method === 'POST' && action === 'join') {
    const body = await readBody(req);
    const existing = playerColor(room, body.token);
    if (existing) { // reconexión con el token guardado
      return sendJSON(res, 200, { code: room.code, token: body.token, color: existing, state: roomView(room, existing) });
    }
    if (room.players.b) return sendError(res, 409, 'Esta sala ya tiene dos jugadores.');
    room.players.b = { name: cleanName(body.name, 'Jugador 2'), token: makeToken(), connections: new Set() };
    if (room.game.status === 'waiting') room.game.status = 'playing';
    broadcast(room);
    return sendJSON(res, 200, { code: room.code, token: room.players.b.token, color: 'b', state: roomView(room, 'b') });
  }

  if (req.method === 'GET' && action === 'events') {
    const color = playerColor(room, url.searchParams.get('token'));
    if (!color) return sendError(res, 403, 'Token inválido para esta sala.');
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-store',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    const player = room.players[color];
    player.connections.add(res);
    res.write(`event: state\ndata: ${JSON.stringify(roomView(room, color))}\n\n`);
    broadcast(room); // avisa al rival de que este jugador se conectó
    const heartbeat = setInterval(() => { try { res.write(': ping\n\n'); } catch { /* noop */ } }, 25000);
    req.on('close', () => {
      clearInterval(heartbeat);
      player.connections.delete(res);
      broadcast(room);
    });
    return;
  }

  if (req.method === 'GET' && action === 'state') {
    const color = playerColor(room, url.searchParams.get('token'));
    if (!color) return sendError(res, 403, 'Token inválido para esta sala.');
    return sendJSON(res, 200, { state: roomView(room, color) });
  }

  if (req.method !== 'POST') return sendError(res, 405, 'Método no permitido');
  const body = await readBody(req);
  const color = playerColor(room, body.token);
  if (!color) return sendError(res, 403, 'Token inválido para esta sala.');
  const g = room.game;
  const rival = color === 'w' ? 'b' : 'w';

  switch (action) {
    case 'move': {
      if (g.status !== 'playing') return sendError(res, 409, 'La partida no está en juego.');
      if (g.chess.turn !== color) return sendError(res, 409, 'No es tu turno.');
      let applied;
      try {
        applied = Chess.applyMove(g.chess, { from: body.from, to: body.to, promotion: body.promotion });
      } catch (err) {
        if (err.code === 'ILLEGAL_MOVE') return sendError(res, 400, 'Jugada ilegal.');
        throw err;
      }
      g.chess = applied.state;
      g.history.push(applied.san);
      g.lastMove = applied.move;
      g.drawOfferBy = null; // mover rechaza implícitamente las tablas ofrecidas
      const status = Chess.gameStatus(g.chess);
      if (status.over) finishGame(room, status.result, status.reason);
      broadcast(room);
      return sendJSON(res, 200, { state: roomView(room, color) });
    }
    case 'resign': {
      if (g.status !== 'playing') return sendError(res, 409, 'La partida no está en juego.');
      finishGame(room, color === 'w' ? '0-1' : '1-0', 'resign');
      broadcast(room);
      return sendJSON(res, 200, { state: roomView(room, color) });
    }
    case 'draw-offer': {
      if (g.status !== 'playing') return sendError(res, 409, 'La partida no está en juego.');
      g.drawOfferBy = color;
      broadcast(room);
      return sendJSON(res, 200, { state: roomView(room, color) });
    }
    case 'draw-accept': {
      if (g.status !== 'playing' || g.drawOfferBy !== rival) {
        return sendError(res, 409, 'No hay una oferta de tablas del rival.');
      }
      finishGame(room, '1/2-1/2', 'draw-agreement');
      broadcast(room);
      return sendJSON(res, 200, { state: roomView(room, color) });
    }
    case 'draw-decline': {
      if (g.drawOfferBy === rival) g.drawOfferBy = null;
      broadcast(room);
      return sendJSON(res, 200, { state: roomView(room, color) });
    }
    case 'rematch': {
      if (g.status !== 'finished') return sendError(res, 409, 'La revancha es al terminar la partida.');
      if (g.rematchOfferBy === rival) {
        // Ambos aceptaron: nueva partida intercambiando colores.
        const white = room.players.w, black = room.players.b;
        room.players.w = black; room.players.b = white;
        room.game = newGame();
        room.game.status = 'playing';
        broadcast(room);
        return sendJSON(res, 200, { state: roomView(room, playerColor(room, body.token)) });
      }
      g.rematchOfferBy = color;
      broadcast(room);
      return sendJSON(res, 200, { state: roomView(room, color) });
    }
    default:
      return sendError(res, 404, 'Acción no encontrada');
  }
}

function createServer() {
  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      if (url.pathname.startsWith('/api/')) await handleApi(req, res, url);
      else if (req.method === 'GET') serveStatic(req, res, url.pathname);
      else sendError(res, 405, 'Método no permitido');
    } catch (err) {
      if (!res.headersSent) sendError(res, 400, err.message || 'Error en la solicitud');
    }
  });
}

// Limpieza periódica de salas inactivas.
const cleanup = setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms) {
    if (now - room.lastActivityAt > ROOM_TTL_MS) rooms.delete(code);
  }
}, 30 * 60 * 1000);
cleanup.unref();

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  createServer().listen(port, () => {
    console.log(`Jaque Mate (MVP) escuchando en http://localhost:${port}`);
  });
}

module.exports = { createServer, rooms };
