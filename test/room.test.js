'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('../server');

async function withServer(fn) {
  const server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try { await fn(base); } finally { server.closeAllConnections(); server.close(); }
}
async function post(base, path, body) {
  const res = await fetch(base + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {}),
  });
  return { status: res.status, data: await res.json() };
}

test('flujo completo de dos clientes: crear, unirse, sincronizar, rechazar ilegal, tablas y revancha', async () => {
  await withServer(async base => {
    // La página principal se sirve
    const home = await fetch(base + '/');
    assert.equal(home.status, 200);
    assert.match(await home.text(), /Jaque Mate/);

    // Cliente 1 crea la sala (blancas)
    const created = await post(base, '/api/rooms', { name: 'Javier' });
    assert.equal(created.status, 201);
    const { code, token: whiteToken } = created.data;
    assert.match(code, /^[A-Z2-9]{6}$/);
    assert.equal(created.data.color, 'w');
    assert.equal(created.data.state.status, 'waiting');

    // Cliente 2 se une con el código (negras)
    const joined = await post(base, `/api/rooms/${code}/join`, { name: 'Amigo' });
    assert.equal(joined.status, 200);
    const blackToken = joined.data.token;
    assert.equal(joined.data.color, 'b');
    assert.equal(joined.data.state.status, 'playing');
    assert.equal(joined.data.state.players.w.name, 'Javier');

    // Un tercero no puede entrar
    const third = await post(base, `/api/rooms/${code}/join`, { name: 'Tercero' });
    assert.equal(third.status, 409);

    // SSE: el cliente negro recibe el estado inicial por el canal en vivo
    const controller = new AbortController();
    const sse = await fetch(`${base}/api/rooms/${code}/events?token=${blackToken}`, { signal: controller.signal });
    assert.equal(sse.status, 200);
    assert.match(sse.headers.get('content-type'), /text\/event-stream/);
    const reader = sse.body.getReader();
    const firstChunk = new TextDecoder().decode((await reader.read()).value);
    assert.match(firstChunk, /event: state/);

    // Jugada ilegal de blancas rechazada por el servidor
    const illegal = await post(base, `/api/rooms/${code}/move`, { token: whiteToken, from: 'e2', to: 'e5' });
    assert.equal(illegal.status, 400);

    // Negras no pueden mover fuera de turno
    const outOfTurn = await post(base, `/api/rooms/${code}/move`, { token: blackToken, from: 'e7', to: 'e5' });
    assert.equal(outOfTurn.status, 409);

    // Blancas juegan e4; negras lo ven sincronizado (estado + SSE)
    const moved = await post(base, `/api/rooms/${code}/move`, { token: whiteToken, from: 'e2', to: 'e4' });
    assert.equal(moved.status, 200);
    assert.deepEqual(moved.data.state.history, ['e4']);

    let sseText = '';
    const deadline = Date.now() + 3000;
    while (!sseText.includes('"e4"') && Date.now() < deadline) {
      const { value, done } = await reader.read();
      if (done) break;
      sseText += new TextDecoder().decode(value);
    }
    assert.match(sseText, /"e4"/, 'la jugada llegó por SSE al rival');
    controller.abort();

    const blackView = await (await fetch(`${base}/api/rooms/${code}/state?token=${blackToken}`)).json();
    assert.equal(blackView.state.turn, 'b');
    assert.equal(blackView.state.board[36], 'P'); // peón blanco en e4

    // Reconexión: el mismo token vuelve a entrar como el mismo jugador
    const rejoined = await post(base, `/api/rooms/${code}/join`, { name: 'Otro nombre', token: blackToken });
    assert.equal(rejoined.status, 200);
    assert.equal(rejoined.data.color, 'b');

    // Tablas: blancas ofrecen, negras aceptan
    await post(base, `/api/rooms/${code}/move`, { token: blackToken, from: 'e7', to: 'e5' });
    const offer = await post(base, `/api/rooms/${code}/draw-offer`, { token: whiteToken });
    assert.equal(offer.data.state.drawOfferBy, 'w');
    const accepted = await post(base, `/api/rooms/${code}/draw-accept`, { token: blackToken });
    assert.equal(accepted.data.state.status, 'finished');
    assert.equal(accepted.data.state.result, '1/2-1/2');

    // Revancha: ambos aceptan y se intercambian los colores
    await post(base, `/api/rooms/${code}/rematch`, { token: whiteToken });
    const rematch = await post(base, `/api/rooms/${code}/rematch`, { token: blackToken });
    assert.equal(rematch.data.state.status, 'playing');
    assert.equal(rematch.data.state.you, 'w'); // quien era negras ahora es blancas
    assert.deepEqual(rematch.data.state.history, []);

    // Rendición
    const resigned = await post(base, `/api/rooms/${code}/resign`, { token: blackToken });
    assert.equal(resigned.data.state.status, 'finished');
    assert.equal(resigned.data.state.endReason, 'resign');
  });
});

test('sala inexistente y token inválido', async () => {
  await withServer(async base => {
    const missing = await post(base, '/api/rooms/ZZZZZZ/join', { name: 'X' });
    assert.equal(missing.status, 404);
    const created = await post(base, '/api/rooms', { name: 'A' });
    const bad = await post(base, `/api/rooms/${created.data.code}/move`,
      { token: 'token-falso', from: 'e2', to: 'e4' });
    assert.equal(bad.status, 403);
  });
});
