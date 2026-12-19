'use strict';
/* Motor de ajedrez compartido: lo usa el servidor (validación) y el navegador (pistas).
   Casillas 0..63: 0 = a8, 63 = h1. Piezas: mayúscula = blancas, minúscula = negras. */

const FILES = 'abcdefgh';
const SPANISH = { k: 'R', q: 'D', r: 'T', b: 'A', n: 'C', p: '' };

function sqName(i) { return FILES[i % 8] + (8 - Math.floor(i / 8)); }
function sqIndex(name) {
  if (!/^[a-h][1-8]$/.test(name || '')) return -1;
  return (8 - Number(name[1])) * 8 + FILES.indexOf(name[0]);
}
function colorOf(piece) { return piece === piece.toUpperCase() ? 'w' : 'b'; }
function opp(color) { return color === 'w' ? 'b' : 'w'; }

function initialState() {
  return stateFromFEN('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
}

function stateFromFEN(fen) {
  const [placement, turn = 'w', castling = '-', ep = '-', half = '0', full = '1'] = fen.trim().split(/\s+/);
  const board = new Array(64).fill(null);
  placement.split('/').forEach((row, r) => {
    let c = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) c += Number(ch);
      else { board[r * 8 + c] = ch; c++; }
    }
  });
  return {
    board,
    turn,
    castling: {
      K: castling.includes('K'), Q: castling.includes('Q'),
      k: castling.includes('k'), q: castling.includes('q'),
    },
    ep: ep === '-' ? null : sqIndex(ep),
    half: Number(half) || 0,
    full: Number(full) || 1,
  };
}

function cloneState(s) {
  return {
    board: s.board.slice(), turn: s.turn,
    castling: { ...s.castling }, ep: s.ep, half: s.half, full: s.full,
  };
}

function isAttacked(board, sq, by) {
  const r = Math.floor(sq / 8), c = sq % 8;
  // Peones
  const pawn = by === 'w' ? 'P' : 'p';
  const pr = by === 'w' ? r + 1 : r - 1;
  for (const dc of [-1, 1]) {
    const pc = c + dc;
    if (pr >= 0 && pr < 8 && pc >= 0 && pc < 8 && board[pr * 8 + pc] === pawn) return true;
  }
  // Caballos y rey
  for (const [type, deltas] of [
    ['n', [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]],
    ['k', [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]]],
  ]) {
    const want = by === 'w' ? type.toUpperCase() : type;
    for (const [dr, dc] of deltas) {
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && board[nr * 8 + nc] === want) return true;
    }
  }
  // Piezas deslizantes
  const rays = [
    { dirs: [[-1,0],[1,0],[0,-1],[0,1]], types: 'rq' },
    { dirs: [[-1,-1],[-1,1],[1,-1],[1,1]], types: 'bq' },
  ];
  for (const { dirs, types } of rays) {
    for (const [dr, dc] of dirs) {
      let nr = r + dr, nc = c + dc;
      while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        const p = board[nr * 8 + nc];
        if (p) {
          if (colorOf(p) === by && types.includes(p.toLowerCase())) return true;
          break;
        }
        nr += dr; nc += dc;
      }
    }
  }
  return false;
}

function kingSquare(board, color) {
  return board.indexOf(color === 'w' ? 'K' : 'k');
}
function inCheck(state, color) {
  return isAttacked(state.board, kingSquare(state.board, color), opp(color));
}

function pseudoMoves(state, color) {
  const { board } = state;
  const moves = [];
  const add = (from, to, extra = {}) => moves.push({ from, to, ...extra });

  for (let i = 0; i < 64; i++) {
    const piece = board[i];
    if (!piece || colorOf(piece) !== color) continue;
    const type = piece.toLowerCase();
    const r = Math.floor(i / 8), c = i % 8;

    if (type === 'p') {
      const dir = color === 'w' ? -1 : 1;
      const startRow = color === 'w' ? 6 : 1;
      const promoRow = color === 'w' ? 0 : 7;
      const oneR = r + dir;
      const pushPawn = (to, extra = {}) => {
        if (Math.floor(to / 8) === promoRow) {
          for (const promotion of ['q', 'r', 'b', 'n']) add(i, to, { ...extra, promotion });
        } else add(i, to, extra);
      };
      if (oneR >= 0 && oneR < 8 && !board[oneR * 8 + c]) {
        pushPawn(oneR * 8 + c);
        const twoR = r + 2 * dir;
        if (r === startRow && !board[twoR * 8 + c]) add(i, twoR * 8 + c, { double: true });
      }
      for (const dc of [-1, 1]) {
        const nc = c + dc;
        if (oneR < 0 || oneR >= 8 || nc < 0 || nc >= 8) continue;
        const to = oneR * 8 + nc;
        const target = board[to];
        if (target && colorOf(target) !== color) pushPawn(to, { capture: true });
        else if (!target && state.ep === to) add(i, to, { capture: true, epCapture: true });
      }
    } else if (type === 'n' || type === 'k') {
      const deltas = type === 'n'
        ? [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]
        : [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
      for (const [dr, dc] of deltas) {
        const nr = r + dr, nc = c + dc;
        if (nr < 0 || nr >= 8 || nc < 0 || nc >= 8) continue;
        const to = nr * 8 + nc;
        const target = board[to];
        if (!target) add(i, to);
        else if (colorOf(target) !== color) add(i, to, { capture: true });
      }
      if (type === 'k') addCastling(state, color, i, add);
    } else {
      const dirs = [];
      if (type === 'r' || type === 'q') dirs.push([-1,0],[1,0],[0,-1],[0,1]);
      if (type === 'b' || type === 'q') dirs.push([-1,-1],[-1,1],[1,-1],[1,1]);
      for (const [dr, dc] of dirs) {
        let nr = r + dr, nc = c + dc;
        while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const to = nr * 8 + nc;
          const target = board[to];
          if (!target) add(i, to);
          else {
            if (colorOf(target) !== color) add(i, to, { capture: true });
            break;
          }
          nr += dr; nc += dc;
        }
      }
    }
  }
  return moves;
}

function addCastling(state, color, kingSq, add) {
  const home = color === 'w' ? 60 : 4; // e1 / e8
  if (kingSq !== home || inCheck(state, color)) return;
  const enemy = opp(color);
  const sides = [
    { right: color === 'w' ? 'K' : 'k', rookFrom: home + 3, empty: [home + 1, home + 2], safe: [home + 1, home + 2], to: home + 2, castle: 'K' },
    { right: color === 'w' ? 'Q' : 'q', rookFrom: home - 4, empty: [home - 1, home - 2, home - 3], safe: [home - 1, home - 2], to: home - 2, castle: 'Q' },
  ];
  for (const s of sides) {
    if (!state.castling[s.right]) continue;
    const rook = state.board[s.rookFrom];
    if (!rook || rook.toLowerCase() !== 'r' || colorOf(rook) !== color) continue;
    if (s.empty.some(sq => state.board[sq])) continue;
    if (s.safe.some(sq => isAttacked(state.board, sq, enemy))) continue;
    add(kingSq, s.to, { castle: s.castle });
  }
}

/* Aplica una jugada ya generada sobre una copia del tablero (sin validar turno). */
function applyToBoard(state, move) {
  const next = cloneState(state);
  const piece = next.board[move.from];
  const color = colorOf(piece);
  if (move.epCapture) next.board[move.to + (color === 'w' ? 8 : -8)] = null;
  next.board[move.from] = null;
  next.board[move.to] = move.promotion
    ? (color === 'w' ? move.promotion.toUpperCase() : move.promotion)
    : piece;
  if (move.castle === 'K') {
    const home = color === 'w' ? 60 : 4;
    next.board[home + 1] = next.board[home + 3]; next.board[home + 3] = null;
  } else if (move.castle === 'Q') {
    const home = color === 'w' ? 60 : 4;
    next.board[home - 1] = next.board[home - 4]; next.board[home - 4] = null;
  }
  return next;
}

function legalMoves(state, color = state.turn) {
  return pseudoMoves(state, color).filter(move => {
    const next = applyToBoard(state, move);
    return !isAttacked(next.board, kingSquare(next.board, color), opp(color));
  });
}

function insufficientMaterial(board) {
  const pieces = board.filter(p => p && p.toLowerCase() !== 'k');
  if (pieces.length === 0) return true;
  if (pieces.length === 1 && 'bn'.includes(pieces[0].toLowerCase())) return true;
  return false;
}

function gameStatus(state) {
  const moves = legalMoves(state);
  const check = inCheck(state, state.turn);
  if (moves.length === 0) {
    if (check) return { over: true, result: state.turn === 'w' ? '0-1' : '1-0', reason: 'checkmate', check };
    return { over: true, result: '1/2-1/2', reason: 'stalemate', check };
  }
  if (state.half >= 100) return { over: true, result: '1/2-1/2', reason: 'fifty-moves', check };
  if (insufficientMaterial(state.board)) return { over: true, result: '1/2-1/2', reason: 'insufficient-material', check };
  return { over: false, result: null, reason: null, check };
}

function toSAN(state, move, legal) {
  if (move.castle === 'K') return 'O-O';
  if (move.castle === 'Q') return 'O-O-O';
  const piece = state.board[move.from];
  const type = piece.toLowerCase();
  let san = '';
  if (type === 'p') {
    if (move.capture) san += FILES[move.from % 8] + 'x';
    san += sqName(move.to);
    if (move.promotion) san += '=' + SPANISH[move.promotion];
  } else {
    san += SPANISH[type];
    const others = legal.filter(m => m.to === move.to && m.from !== move.from
      && state.board[m.from] && state.board[m.from].toLowerCase() === type);
    if (others.length) {
      const sameFile = others.some(m => m.from % 8 === move.from % 8);
      const sameRank = others.some(m => Math.floor(m.from / 8) === Math.floor(move.from / 8));
      if (!sameFile) san += FILES[move.from % 8];
      else if (!sameRank) san += String(8 - Math.floor(move.from / 8));
      else san += sqName(move.from);
    }
    if (move.capture) san += 'x';
    san += sqName(move.to);
  }
  return san;
}

/* Valida y aplica una jugada {from,to,promotion} (nombres tipo "e2").
   Devuelve {state, san, move} o lanza Error con .code = 'ILLEGAL_MOVE'. */
function applyMove(state, input) {
  const from = sqIndex(input && input.from);
  const to = sqIndex(input && input.to);
  const legal = legalMoves(state);
  let move = legal.find(m => m.from === from && m.to === to
    && (m.promotion ? m.promotion === (input.promotion || 'q') : !input.promotion || true));
  if (move && move.promotion && !input.promotion) {
    move = legal.find(m => m.from === from && m.to === to && m.promotion === 'q');
  }
  if (!move) {
    const err = new Error('Jugada ilegal');
    err.code = 'ILLEGAL_MOVE';
    throw err;
  }
  const piece = state.board[move.from];
  const color = colorOf(piece);
  const captured = move.epCapture ? 'p' : state.board[move.to];
  let san = toSAN(state, move, legal);

  const next = applyToBoard(state, move);
  next.turn = opp(color);
  next.ep = move.double ? (move.from + move.to) / 2 : null;
  next.half = (piece.toLowerCase() === 'p' || captured) ? 0 : state.half + 1;
  next.full = state.full + (color === 'b' ? 1 : 0);

  // Derechos de enroque
  if (piece === 'K') { next.castling.K = next.castling.Q = false; }
  if (piece === 'k') { next.castling.k = next.castling.q = false; }
  const rookHomes = { 63: 'K', 56: 'Q', 7: 'k', 0: 'q' };
  if (rookHomes[move.from]) next.castling[rookHomes[move.from]] = false;
  if (rookHomes[move.to]) next.castling[rookHomes[move.to]] = false;

  const status = gameStatus(next);
  if (status.over && status.reason === 'checkmate') san += '#';
  else if (status.check) san += '+';

  return { state: next, san, move: { from: sqName(move.from), to: sqName(move.to), promotion: move.promotion || null } };
}

const api = {
  FILES, sqName, sqIndex, colorOf, opp, initialState, stateFromFEN, cloneState,
  isAttacked, inCheck, legalMoves, gameStatus, applyMove,
};
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.Chess = api;
