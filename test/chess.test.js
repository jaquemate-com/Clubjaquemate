'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Chess = require('../chess');

function play(state, moves) {
  let san = null;
  for (const m of moves) {
    const [from, to, promotion] = m.split('-');
    const applied = Chess.applyMove(state, { from, to, promotion });
    state = applied.state;
    san = applied.san;
  }
  return { state, san };
}
function perft(state, depth) {
  if (depth === 0) return 1;
  let nodes = 0;
  for (const m of Chess.legalMoves(state)) {
    const applied = Chess.applyMove(state, {
      from: Chess.sqName(m.from), to: Chess.sqName(m.to), promotion: m.promotion,
    });
    nodes += perft(applied.state, depth - 1);
  }
  return nodes;
}

test('posición inicial: 20 jugadas y perft conocido', () => {
  const s = Chess.initialState();
  assert.equal(Chess.legalMoves(s).length, 20);
  assert.equal(perft(s, 2), 400);
  assert.equal(perft(s, 3), 8902);
});

test('mate del pastor y notación en español', () => {
  const { state, san } = play(Chess.initialState(),
    ['e2-e4', 'e7-e5', 'f1-c4', 'b8-c6', 'd1-h5', 'g8-f6', 'h5-f7']);
  assert.equal(san, 'Dxf7#');
  const status = Chess.gameStatus(state);
  assert.equal(status.over, true);
  assert.equal(status.reason, 'checkmate');
  assert.equal(status.result, '1-0');
});

test('jugada ilegal es rechazada', () => {
  const s = Chess.initialState();
  assert.throws(() => Chess.applyMove(s, { from: 'e2', to: 'e5' }), /ilegal/i);
  assert.throws(() => Chess.applyMove(s, { from: 'e7', to: 'e5' }), /ilegal/i); // pieza rival
});

test('enroque corto legal y mueve la torre', () => {
  const { state, san } = play(Chess.initialState(),
    ['e2-e4', 'e7-e5', 'g1-f3', 'b8-c6', 'f1-c4', 'f8-c5', 'e1-g1']);
  assert.equal(san, 'O-O');
  assert.equal(state.board[Chess.sqIndex('g1')], 'K');
  assert.equal(state.board[Chess.sqIndex('f1')], 'R');
});

test('no se puede enrocar atravesando jaque', () => {
  // Alfil negro en c4 ataca f1: el enroque corto blanco es ilegal.
  const s = Chess.stateFromFEN('r3k2r/8/8/8/2b5/8/8/R3K2R w KQkq - 0 1');
  const castles = Chess.legalMoves(s).filter(m => m.castle).map(m => m.castle);
  assert.deepEqual(castles, ['Q']);
});

test('captura al paso', () => {
  const { state, san } = play(Chess.initialState(),
    ['e2-e4', 'a7-a6', 'e4-e5', 'd7-d5', 'e5-d6']);
  assert.equal(san, 'exd6');
  assert.equal(state.board[Chess.sqIndex('d6')], 'P');
  assert.equal(state.board[Chess.sqIndex('d5')], null);
});

test('coronación con elección de pieza', () => {
  const s = Chess.stateFromFEN('8/P7/8/8/8/8/k6K/8 w - - 0 1');
  const { state, san } = play(s, ['a7-a8-n']);
  assert.equal(san, 'a8=C');
  assert.equal(state.board[Chess.sqIndex('a8')], 'N');
});

test('rey ahogado es tablas', () => {
  const s = Chess.stateFromFEN('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
  const status = Chess.gameStatus(s);
  assert.equal(status.over, true);
  assert.equal(status.reason, 'stalemate');
  assert.equal(status.result, '1/2-1/2');
});

test('no se puede dejar el rey en jaque (pieza clavada)', () => {
  // Torre negra en e8, caballo blanco en e2 clavado contra el rey e1.
  const s = Chess.stateFromFEN('4r3/8/8/8/8/8/4N3/4K2k w - - 0 1');
  const knightMoves = Chess.legalMoves(s).filter(m => m.from === Chess.sqIndex('e2'));
  assert.equal(knightMoves.length, 0);
});
