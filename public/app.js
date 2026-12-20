'use strict';
/* Jaque Mate — cliente de salas privadas. El servidor valida cada jugada. */

const GLYPHS = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
const $ = id => document.getElementById(id);

/* ---------- Idiomas ES / EN ---------- */
const STRINGS = {
  es: {
    tagline: 'Ajedrez en línea con amigos',
    homeTitle: 'Juega ajedrez, estés donde estés',
    homeLead: 'Juega solo contra la computadora, o crea una sala privada y comparte el enlace o el código para jugar con un amigo, sin crear cuenta.',
    playComputer: '♞ Jugar contra la computadora', orPlayFriend: 'o juega con un amigo',
    computer: 'Computadora', player: 'Jugador', newGame: 'Nueva partida',
    computerThinking: 'La computadora está pensando…',
    computerDeclinesDraw: 'La computadora no acepta las tablas todavía.',
    confirmNewGame: '¿Empezar una partida nueva? Se pierden las jugadas de esta.',
    leaveGame: 'Salir de la partida',
    yourName: 'Tu nombre', namePlaceholder: 'Ej.: Javier',
    createRoom: 'Crear una sala privada', orJoin: 'o únete a una sala',
    roomCode: 'Código de la sala', codePlaceholder: 'Ej.: K7QX2M',
    joinRoom: 'Unirme a la sala',
    inviteLabel: 'Invita a tu amigo con este enlace o código',
    copyLink: 'Copiar enlace', copied: '¡Enlace copiado!', share: 'Compartir',
    copyPrompt: 'Copia este enlace para invitar a tu amigo:',
    shareText: 'Juguemos ajedrez en línea:',
    waitingHint: 'Esperando a que entre el segundo jugador… Comparte el enlace y empezará la partida.',
    acceptDraw: 'Aceptar tablas', keepPlaying: 'Seguir jugando',
    rematchOffer: 'Tu rival quiere la revancha (se intercambian los colores).',
    acceptRematch: 'Aceptar revancha', offerDraw: 'Ofrecer tablas',
    resign: 'Rendirme', leaveRoom: 'Salir de la sala',
    askRematch: 'Pedir revancha', rematchAsked: 'Revancha pedida…',
    moves: 'Jugadas', noMoves: 'Todavía no hay jugadas. Las blancas empiezan.',
    promoteTitle: 'Corona tu peón',
    footer: 'Jaque Mate · Salas privadas para jugar con amigos',
    needCode: 'Escribe el código de la sala o abre el enlace de invitación.',
    genericError: 'Algo salió mal. Inténtalo de nuevo.',
    waitingRival: 'Esperando rival…', you: 'tú', rival: 'Tu rival',
    white: 'Blancas', black: 'Negras', online: '● en línea', offline: '○ desconectado',
    roomCreated: 'Sala creada. Comparte el enlace para empezar.',
    draw: 'Empate', youWon: '¡Ganaste! 🏆', winner: name => `Ganó ${name}`,
    reasons: { checkmate: 'Jaque mate', stalemate: 'Rey ahogado', resign: 'Abandono',
      'draw-agreement': 'Tablas acordadas', 'fifty-moves': 'Tablas (regla de los 50 movimientos)',
      'insufficient-material': 'Tablas (material insuficiente)' },
    drawOfferedByMe: 'Ofreciste tablas. Esperando respuesta…',
    drawOfferedToMe: name => `${name} te ofrece tablas.`,
    yourTurn: 'Tu turno.', rivalTurn: name => `Turno de ${name}…`, check: ' ¡Jaque!',
    confirmResign: '¿Seguro que quieres rendirte?',
    confirmLeave: '¿Salir de la sala? Podrás volver con el mismo enlace si la sala sigue activa.',
    pieces: { q: 'Dama', r: 'Torre', b: 'Alfil', n: 'Caballo' },
  },
  en: {
    tagline: 'Online chess with friends',
    homeTitle: 'Play chess, wherever you are',
    homeLead: 'Play solo against the computer, or create a private room and share the link or code to play a friend — no account needed.',
    playComputer: '♞ Play against the computer', orPlayFriend: 'or play with a friend',
    computer: 'Computer', player: 'Player', newGame: 'New game',
    computerThinking: 'The computer is thinking…',
    computerDeclinesDraw: 'The computer does not accept a draw yet.',
    confirmNewGame: 'Start a new game? The moves in this one will be lost.',
    leaveGame: 'Leave game',
    yourName: 'Your name', namePlaceholder: 'E.g. Alex',
    createRoom: 'Create a private room', orJoin: 'or join a room',
    roomCode: 'Room code', codePlaceholder: 'E.g. K7QX2M',
    joinRoom: 'Join the room',
    inviteLabel: 'Invite your friend with this link or code',
    copyLink: 'Copy link', copied: 'Link copied!', share: 'Share',
    copyPrompt: 'Copy this link to invite your friend:',
    shareText: "Let's play chess online:",
    waitingHint: 'Waiting for the second player to join… Share the link and the game will start.',
    acceptDraw: 'Accept draw', keepPlaying: 'Keep playing',
    rematchOffer: 'Your opponent wants a rematch (colors swap).',
    acceptRematch: 'Accept rematch', offerDraw: 'Offer draw',
    resign: 'Resign', leaveRoom: 'Leave room',
    askRematch: 'Ask for rematch', rematchAsked: 'Rematch requested…',
    moves: 'Moves', noMoves: 'No moves yet. White starts.',
    promoteTitle: 'Promote your pawn',
    footer: 'Jaque Mate · Private rooms to play with friends',
    needCode: 'Enter the room code or open the invite link.',
    genericError: 'Something went wrong. Please try again.',
    waitingRival: 'Waiting for opponent…', you: 'you', rival: 'Your opponent',
    white: 'White', black: 'Black', online: '● online', offline: '○ disconnected',
    roomCreated: 'Room created. Share the link to start.',
    draw: 'Draw', youWon: 'You won! 🏆', winner: name => `${name} won`,
    reasons: { checkmate: 'Checkmate', stalemate: 'Stalemate', resign: 'Resignation',
      'draw-agreement': 'Draw agreed', 'fifty-moves': 'Draw (fifty-move rule)',
      'insufficient-material': 'Draw (insufficient material)' },
    drawOfferedByMe: 'You offered a draw. Waiting for a reply…',
    drawOfferedToMe: name => `${name} offers you a draw.`,
    yourTurn: 'Your turn.', rivalTurn: name => `${name} to move…`, check: ' Check!',
    confirmResign: 'Are you sure you want to resign?',
    confirmLeave: 'Leave the room? You can come back with the same link while the room is active.',
    pieces: { q: 'Queen', r: 'Rook', b: 'Bishop', n: 'Knight' },
  },
};
/* Mensajes del servidor (en español) traducidos para la interfaz en inglés. */
const SERVER_ERRORS_EN = {
  'La sala no existe o ya caducó. Revisa el código.': 'That room does not exist or has expired. Check the code.',
  'Esta sala ya tiene dos jugadores.': 'This room already has two players.',
  'Token inválido para esta sala.': 'Invalid token for this room.',
  'La partida no está en juego.': 'The game is not in progress.',
  'No es tu turno.': "It's not your turn.",
  'Jugada ilegal.': 'Illegal move.',
  'No hay una oferta de tablas del rival.': 'There is no draw offer from your opponent.',
  'La revancha es al terminar la partida.': 'Rematches are available when the game ends.',
};
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } },
  remove(k) { try { localStorage.removeItem(k); } catch { /* sin almacenamiento */ } },
};
let lang = store.get('jaquemate-lang') === 'en' ? 'en' : 'es';
function t(key) { return STRINGS[lang][key]; }
function translateError(msg) {
  return lang === 'en' ? (SERVER_ERRORS_EN[msg] || msg) : msg;
}
function applyLang() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
  $('lang-btn').textContent = lang === 'es' ? 'EN' : 'ES';
  document.title = lang === 'es'
    ? 'Jaque Mate — Ajedrez en línea con amigos'
    : 'Jaque Mate — Online chess with friends';
  if (state) render();
}
/* La notación llega en español (D, T, A, C, R); en inglés se muestra Q, R, B, N, K. */
function displaySan(san) {
  if (lang === 'es') return san;
  const map = { D: 'Q', T: 'R', A: 'B', C: 'N', R: 'K' };
  return san.replace(/^[DTACR]/, ch => map[ch]).replace(/=([DTACR])/, (m, ch) => '=' + map[ch]);
}

let session = null;   // {code, token, color}
let state = null;     // último estado recibido del servidor
let selected = null;  // casilla seleccionada (índice)
let legalCache = [];  // jugadas legales de mi color según el estado actual
let events = null;    // EventSource
let pendingPromotion = null;
let localGame = false;      // partida local contra la computadora
let localEngine = null;     // estado del motor (chess.js) en modo local
let localYou = 'w';         // color del jugador en modo local
let localPlayerName = '';   // nombre elegido; '' = usar el texto por defecto
let localHistory = [];
let localLastMove = null;
let localThinking = false;
let localGameId = 0;        // invalida temporizadores de partidas viejas

function saveSession() {
  if (session) store.set('jaquemate-session', JSON.stringify(session));
  else store.remove('jaquemate-session');
}
function loadSession() {
  try { return JSON.parse(store.get('jaquemate-session')); } catch { return null; }
}

async function apiCall(path, body) {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {}),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(translateError(data.error || t('genericError')));
  return data;
}

function showHomeError(msg) {
  const el = $('home-error');
  el.textContent = msg || '';
  el.hidden = !msg;
}
function showGameError(msg) {
  const el = $('game-error');
  el.textContent = msg || '';
  el.hidden = !msg;
  if (msg) setTimeout(() => { el.hidden = true; }, 4000);
}

/* ---------- Entrada a la sala ---------- */

async function createRoom() {
  showHomeError('');
  const name = $('name-input').value.trim();
  store.set('jaquemate-name', name);
  try {
    const data = await apiCall('/api/rooms', { name });
    enterRoom(data);
  } catch (err) { showHomeError(err.message); }
}

async function joinRoom(code) {
  showHomeError('');
  const name = $('name-input').value.trim();
  store.set('jaquemate-name', name);
  const saved = loadSession();
  const token = saved && saved.code === code ? saved.token : undefined;
  try {
    const data = await apiCall(`/api/rooms/${encodeURIComponent(code)}/join`, { name, token });
    enterRoom(data);
  } catch (err) { showHomeError(err.message); }
}

function enterRoom(data) {
  localGame = false; localEngine = null; localThinking = false; localGameId++;
  session = { code: data.code, token: data.token, color: data.color };
  saveSession();
  history.replaceState(null, '', `/sala/${data.code}`);
  $('home').hidden = true;
  $('game').hidden = false;
  applyState(data.state);
  connectEvents();
}

function leaveRoom() {
  if (events) events.close();
  events = null; session = null; state = null; selected = null;
  localGame = false; localEngine = null; localThinking = false; localGameId++;
  saveSession();
  history.replaceState(null, '', '/');
  $('game').hidden = true;
  $('home').hidden = false;
}

function connectEvents() {
  if (events) events.close();
  events = new EventSource(`/api/rooms/${session.code}/events?token=${encodeURIComponent(session.token)}`);
  events.addEventListener('state', e => {
    try { applyState(JSON.parse(e.data)); } catch { /* estado incompleto */ }
  });
  events.onerror = () => { /* EventSource reintenta solo; el estado se resincroniza al reconectar */ };
}

/* ---------- Estado y tablero ---------- */

function myTurn() {
  return state && state.status === 'playing' && state.turn === state.you;
}

function computeLegal() {
  legalCache = [];
  if (!myTurn()) return;
  // Reconstruye el estado del motor para mostrar destinos posibles.
  // La validación que cuenta es la del servidor.
  const engineState = localGame && localEngine ? localEngine : {
    board: state.board.slice(), turn: state.turn,
    castling: state.castling, ep: state.ep, half: 0, full: 1,
  };
  legalCache = window.Chess.legalMoves(engineState, state.you);
}

function applyState(newState) {
  const previousColor = state && state.you;
  state = newState;
  if (session && state.you !== session.color) {
    // Revancha: el servidor intercambió los colores.
    session.color = state.you;
    saveSession();
  }
  if (previousColor && previousColor !== state.you) selected = null;
  if (!myTurn()) selected = null;
  computeLegal();
  render();
}

function squareOrder() {
  const order = [];
  const ranks = state.you === 'b' ? [7,6,5,4,3,2,1,0] : [0,1,2,3,4,5,6,7];
  const files = state.you === 'b' ? [7,6,5,4,3,2,1,0] : [0,1,2,3,4,5,6,7];
  for (const r of ranks) for (const c of files) order.push(r * 8 + c);
  return order;
}

function render() {
  if (!state) return;
  $('invite-code').textContent = state.code;
  const waiting = state.status === 'waiting';
  $('invite-box').hidden = localGame || !waiting;
  if (waiting) $('invite-hint').textContent = t('waitingHint');

  renderPlayerBar($('player-top'), state.you === 'w' ? 'b' : 'w');
  renderPlayerBar($('player-bottom'), state.you);
  renderBoard();
  renderStatus();
  renderHistory();

  const playing = state.status === 'playing';
  const finished = state.status === 'finished';
  $('draw-btn').hidden = !playing;
  $('resign-btn').hidden = !playing;
  $('rematch-btn').hidden = localGame ? false : !finished;
  $('rematch-btn').disabled = !localGame && state.rematchOfferBy === state.you;
  $('rematch-btn').textContent = localGame
    ? t('newGame')
    : (state.rematchOfferBy === state.you ? t('rematchAsked') : t('askRematch'));
  $('leave-btn').textContent = localGame ? t('leaveGame') : t('leaveRoom');
  if (localGame) {
    // Nombres al día si cambia el idioma a mitad de partida.
    const comp = localYou === 'w' ? 'b' : 'w';
    if (state.players[comp]) state.players[comp].name = t('computer');
    if (!localPlayerName && state.players[localYou]) state.players[localYou].name = t('player');
  }

  const rivalOfferedDraw = playing && state.drawOfferBy && state.drawOfferBy !== state.you;
  $('draw-banner').hidden = !rivalOfferedDraw;
  if (rivalOfferedDraw) {
    $('draw-banner-text').textContent = t('drawOfferedToMe')(rivalName());
  }
  $('rematch-banner').hidden = localGame || !(finished && state.rematchOfferBy && state.rematchOfferBy !== state.you);
}

function rivalName() {
  const rival = state.you === 'w' ? state.players.b : state.players.w;
  return rival ? rival.name : t('rival');
}

function renderPlayerBar(el, color) {
  const player = state.players[color];
  const isMe = color === state.you;
  const active = state.status === 'playing' && state.turn === color;
  el.className = 'player-bar' + (active ? ' active' : '');
  const colorLabel = color === 'w' ? t('white') : t('black');
  if (!player) {
    el.innerHTML = `<span class="turn-dot"></span><span>${t('waitingRival')}</span><span class="who">${colorLabel}</span>`;
    return;
  }
  const conn = player.connected
    ? `<span class="on">${t('online')}</span>`
    : `<span class="off">${t('offline')}</span>`;
  el.innerHTML = `<span class="turn-dot"></span>
    <span>${escapeHtml(player.name)}${isMe ? ` (${t('you')})` : ''}</span>
    <span class="who">${colorLabel}</span>
    <span class="conn">${conn}</span>`;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function renderBoard() {
  const boardEl = $('board');
  boardEl.innerHTML = '';
  const targets = selected !== null
    ? legalCache.filter(m => m.from === selected)
    : [];
  const lastFrom = state.lastMove ? window.Chess.sqIndex(state.lastMove.from) : -1;
  const lastTo = state.lastMove ? window.Chess.sqIndex(state.lastMove.to) : -1;
  const kingSq = state.board.indexOf(state.turn === 'w' ? 'K' : 'k');

  for (const i of squareOrder()) {
    const r = Math.floor(i / 8), c = i % 8;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sq ' + ((r + c) % 2 === 0 ? 'light' : 'dark');
    if (i === selected) btn.classList.add('selected');
    if (i === lastFrom || i === lastTo) btn.classList.add('last');
    if (state.check && i === kingSq) btn.classList.add('check');
    btn.setAttribute('aria-label', window.Chess.sqName(i));

    const target = targets.find(m => m.to === i);
    if (target) {
      const marker = document.createElement('span');
      marker.className = state.board[i] || target.epCapture ? 'ring' : 'dot';
      btn.appendChild(marker);
    }
    const piece = state.board[i];
    if (piece) {
      const span = document.createElement('span');
      span.className = 'piece ' + (piece === piece.toUpperCase() ? 'white' : 'black');
      span.textContent = GLYPHS[piece.toLowerCase()];
      btn.appendChild(span);
    }
    // Coordenadas en los bordes según la orientación
    const isBottomRow = state.you === 'b' ? r === 0 : r === 7;
    const isLeftCol = state.you === 'b' ? c === 7 : c === 0;
    if (isBottomRow) {
      const coord = document.createElement('span');
      coord.className = 'coord file';
      coord.textContent = 'abcdefgh'[c];
      btn.appendChild(coord);
    }
    if (isLeftCol) {
      const coord = document.createElement('span');
      coord.className = 'coord rank';
      coord.textContent = String(8 - r);
      btn.appendChild(coord);
    }
    btn.addEventListener('click', () => onSquareClick(i));
    boardEl.appendChild(btn);
  }
}

function renderStatus() {
  const el = $('status');
  if (state.status === 'waiting') {
    el.textContent = t('roomCreated');
    return;
  }
  if (state.status === 'finished') {
    let headline;
    if (state.result === '1/2-1/2') headline = t('draw');
    else {
      const winnerColor = state.result === '1-0' ? 'w' : 'b';
      headline = winnerColor === state.you ? t('youWon') : t('winner')(state.players[winnerColor].name);
    }
    el.textContent = `${headline} · ${t('reasons')[state.endReason] || ''} (${state.result})`;
    return;
  }
  const checkNote = state.check ? t('check') : '';
  if (localGame && localThinking) {
    el.textContent = t('computerThinking');
  } else if (state.drawOfferBy === state.you) {
    el.textContent = t('drawOfferedByMe');
  } else if (myTurn()) {
    el.textContent = `${t('yourTurn')}${checkNote}`;
  } else {
    el.textContent = `${t('rivalTurn')(rivalName())}${checkNote}`;
  }
}

function renderHistory() {
  const list = $('history');
  list.innerHTML = '';
  for (let i = 0; i < state.history.length; i += 2) {
    const li = document.createElement('li');
    const white = state.history[i];
    const black = state.history[i + 1] || '';
    li.innerHTML = `${i / 2 + 1}. <b>${escapeHtml(displaySan(white))}</b> ${escapeHtml(black ? displaySan(black) : '')}`;
    list.appendChild(li);
  }
  $('history-empty').hidden = state.history.length > 0;
}

/* ---------- Jugadas ---------- */

function onSquareClick(i) {
  if (!myTurn()) return;
  const piece = state.board[i];
  const isMine = piece && window.Chess.colorOf(piece) === state.you;

  if (selected !== null) {
    const candidates = legalCache.filter(m => m.from === selected && m.to === i);
    if (candidates.length) {
      if (candidates[0].promotion) {
        pendingPromotion = { from: selected, to: i };
        showPromotion();
      } else {
        sendMove(selected, i, null);
      }
      selected = null;
      renderBoard();
      return;
    }
  }
  selected = isMine ? (selected === i ? null : i) : null;
  renderBoard();
}

async function sendMove(from, to, promotion) {
  if (localGame) { localHumanMove(from, to, promotion); return; }
  try {
    const data = await apiCall(`/api/rooms/${session.code}/move`, {
      token: session.token,
      from: window.Chess.sqName(from),
      to: window.Chess.sqName(to),
      promotion: promotion || undefined,
    });
    applyState(data.state);
  } catch (err) {
    showGameError(err.message);
    // Resincroniza por si el estado local quedó viejo.
    try {
      const res = await fetch(`/api/rooms/${session.code}/state?token=${encodeURIComponent(session.token)}`);
      const data = await res.json();
      if (data.state) applyState(data.state);
    } catch { /* sin conexión; SSE resincronizará */ }
  }
}

function showPromotion() {
  const box = $('promotion-options');
  box.innerHTML = '';
  for (const type of ['q', 'r', 'b', 'n']) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = state.you === 'w' ? 'white' : '';
    btn.textContent = GLYPHS[type];
    btn.setAttribute('aria-label', t('pieces')[type]);
    btn.addEventListener('click', () => {
      $('promotion').hidden = true;
      if (pendingPromotion) sendMove(pendingPromotion.from, pendingPromotion.to, type);
      pendingPromotion = null;
    });
    box.appendChild(btn);
  }
  $('promotion').hidden = false;
}

/* ---------- Partida local contra la computadora ---------- */

function startLocalGame(youColor) {
  if (events) events.close();
  events = null; session = null; selected = null;
  localGame = true;
  localGameId++;
  localYou = youColor || 'w';
  localPlayerName = $('name-input').value.trim();
  if (localPlayerName) store.set('jaquemate-name', localPlayerName);
  localEngine = window.Chess.initialState();
  localHistory = [];
  localLastMove = null;
  localThinking = false;
  history.replaceState(null, '', '/');
  $('home').hidden = true;
  $('game').hidden = false;
  syncLocalState();
  maybeComputerMove();
}

function syncLocalState(finished) {
  const status = window.Chess.gameStatus(localEngine);
  const comp = localYou === 'w' ? 'b' : 'w';
  const players = {};
  players[localYou] = { name: localPlayerName || t('player'), connected: true };
  players[comp] = { name: t('computer'), connected: true };
  applyState({
    code: 'LOCAL', you: localYou, players,
    board: localEngine.board.slice(), turn: localEngine.turn,
    castling: { ...localEngine.castling }, ep: localEngine.ep,
    check: status.check,
    status: finished ? 'finished' : (status.over ? 'finished' : 'playing'),
    result: finished ? finished.result : status.result,
    endReason: finished ? finished.reason : status.reason,
    drawOfferBy: null, rematchOfferBy: null,
    history: localHistory.slice(), lastMove: localLastMove,
  });
}

function localHumanMove(from, to, promotion) {
  if (!localGame || localThinking || localEngine.turn !== localYou) return;
  let applied;
  try {
    applied = window.Chess.applyMove(localEngine, {
      from: window.Chess.sqName(from),
      to: window.Chess.sqName(to),
      promotion: promotion || undefined,
    });
  } catch { return; }
  localEngine = applied.state;
  localHistory.push(applied.san);
  localLastMove = applied.move;
  syncLocalState();
  maybeComputerMove();
}

function maybeComputerMove() {
  if (!localGame || localEngine.turn === localYou) return;
  if (window.Chess.gameStatus(localEngine).over) return;
  const id = localGameId;
  localThinking = true;
  render();
  setTimeout(() => {
    if (!localGame || id !== localGameId) return;
    const move = chooseComputerMove(localEngine);
    localThinking = false;
    if (!move) { syncLocalState(); return; }
    const applied = window.Chess.applyMove(localEngine, {
      from: window.Chess.sqName(move.from),
      to: window.Chess.sqName(move.to),
      promotion: move.promotion || undefined,
    });
    localEngine = applied.state;
    localHistory.push(applied.san);
    localLastMove = applied.move;
    syncLocalState();
  }, 350);
}

function localResign() {
  if (!localGame || state.status !== 'playing') return;
  localThinking = false; localGameId++;
  syncLocalState({ result: localYou === 'w' ? '0-1' : '1-0', reason: 'resign' });
}

function localOfferDraw() {
  if (!localGame || state.status !== 'playing' || localThinking) return;
  // La computadora acepta si no va claramente mejor (eval. desde su lado).
  const comp = localYou === 'w' ? 'b' : 'w';
  const score = evaluateBoard(localEngine) * (comp === 'w' ? 1 : -1);
  if (score <= 80) {
    localGameId++;
    syncLocalState({ result: '1/2-1/2', reason: 'draw-agreement' });
  } else {
    showGameError(t('computerDeclinesDraw'));
  }
}

function localNewGame() {
  // Nueva partida intercambiando colores, como la revancha en línea.
  startLocalGame(localYou === 'w' ? 'b' : 'w');
}

/* Motor sencillo: minimax con poda alfa-beta, profundidad 3. */
const PIECE_VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };
// Tablas posicionales desde el lado blanco (a8..h1); negras se espejan.
const PST = {
  p: [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10,
      5,5,10,25,25,10,5,5, 0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5,
      5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
  n: [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40,
      -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30,
      -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30,
      -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
  b: [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10,
      -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10,
      -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10,
      -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
  r: [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5,
      -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5,
      -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
  q: [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10,
      -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5, 0,0,5,5,5,5,0,-5,
      -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
  k: [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30,
      -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30,
      -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10,
      20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20],
};

function evaluateBoard(engine) {
  let score = 0;
  for (let i = 0; i < 64; i++) {
    const piece = engine.board[i];
    if (!piece) continue;
    const type = piece.toLowerCase();
    if (piece === piece.toUpperCase()) score += PIECE_VALUES[type] + PST[type][i];
    else score -= PIECE_VALUES[type] + PST[type][(7 - Math.floor(i / 8)) * 8 + (i % 8)];
  }
  return score; // positivo = mejor para blancas
}

// Aplica una jugada legal sin generar SAN (rápido, para la búsqueda).
function applyEngineMove(engine, move) {
  const next = window.Chess.cloneState(engine);
  const piece = next.board[move.from];
  const color = window.Chess.colorOf(piece);
  const captured = move.epCapture ? 'p' : next.board[move.to];
  if (move.epCapture) next.board[move.to + (color === 'w' ? 8 : -8)] = null;
  next.board[move.from] = null;
  next.board[move.to] = move.promotion
    ? (color === 'w' ? move.promotion.toUpperCase() : move.promotion)
    : piece;
  if (move.castle) {
    const home = color === 'w' ? 60 : 4;
    if (move.castle === 'K') { next.board[home + 1] = next.board[home + 3]; next.board[home + 3] = null; }
    else { next.board[home - 1] = next.board[home - 4]; next.board[home - 4] = null; }
  }
  if (piece === 'K') { next.castling.K = next.castling.Q = false; }
  if (piece === 'k') { next.castling.k = next.castling.q = false; }
  const rookHomes = { 63: 'K', 56: 'Q', 7: 'k', 0: 'q' };
  if (rookHomes[move.from]) next.castling[rookHomes[move.from]] = false;
  if (rookHomes[move.to]) next.castling[rookHomes[move.to]] = false;
  next.ep = move.double ? (move.from + move.to) / 2 : null;
  next.half = (piece.toLowerCase() === 'p' || captured) ? 0 : engine.half + 1;
  next.full = engine.full + (color === 'b' ? 1 : 0);
  next.turn = window.Chess.opp(color);
  return next;
}

function orderedMoves(engine) {
  const moves = window.Chess.legalMoves(engine, engine.turn);
  // Capturas primero (MVV-LVA simple) para que la poda corte más.
  const scores = new Map(moves.map(m => [m, moveOrderScore(engine, m)]));
  return moves.sort((a, b) => scores.get(b) - scores.get(a));
}
function moveOrderScore(engine, move) {
  const victim = move.epCapture ? 'p' : engine.board[move.to];
  let score = move.promotion ? PIECE_VALUES[move.promotion] : 0;
  if (victim) score += 10 * PIECE_VALUES[victim.toLowerCase()]
    - PIECE_VALUES[engine.board[move.from].toLowerCase()] / 10;
  return score;
}

function minimax(engine, depth, alpha, beta) {
  if (engine.half >= 100) return 0;
  if (depth === 0) {
    // Solo hace falta generar jugadas en la hoja si hay jaque (posible mate).
    if (window.Chess.inCheck(engine, engine.turn)
        && window.Chess.legalMoves(engine, engine.turn).length === 0) {
      return engine.turn === 'w' ? -100000 : 100000;
    }
    return evaluateBoard(engine);
  }
  const moves = orderedMoves(engine);
  if (moves.length === 0) {
    if (window.Chess.inCheck(engine, engine.turn)) {
      // Mate: peor cuanto antes (prefiere mates más rápidos / resistir más).
      return engine.turn === 'w' ? -100000 - depth : 100000 + depth;
    }
    return 0; // rey ahogado
  }
  if (engine.turn === 'w') {
    let best = -Infinity;
    for (const move of moves) {
      best = Math.max(best, minimax(applyEngineMove(engine, move), depth - 1, alpha, beta));
      alpha = Math.max(alpha, best);
      if (beta <= alpha) break;
    }
    return best;
  }
  let best = Infinity;
  for (const move of moves) {
    best = Math.min(best, minimax(applyEngineMove(engine, move), depth - 1, alpha, beta));
    beta = Math.min(beta, best);
    if (beta <= alpha) break;
  }
  return best;
}

function chooseComputerMove(engine) {
  const moves = orderedMoves(engine);
  if (!moves.length) return null;
  const maximizing = engine.turn === 'w';
  const scored = moves.map(move => ({
    move,
    // Pequeña aleatoriedad: no juega perfecto ni siempre igual.
    score: minimax(applyEngineMove(engine, move), 2, -Infinity, Infinity)
      + (Math.random() * 24 - 12),
  }));
  const best = maximizing
    ? Math.max(...scored.map(s => s.score))
    : Math.min(...scored.map(s => s.score));
  const nearBest = scored.filter(s => Math.abs(s.score - best) <= 30);
  return nearBest[Math.floor(Math.random() * nearBest.length)].move;
}

async function roomAction(action) {
  try {
    const data = await apiCall(`/api/rooms/${session.code}/${action}`, { token: session.token });
    applyState(data.state);
  } catch (err) { showGameError(err.message); }
}

/* ---------- Arranque y botones ---------- */

function init() {
  applyLang();
  $('lang-btn').addEventListener('click', () => {
    lang = lang === 'es' ? 'en' : 'es';
    store.set('jaquemate-lang', lang);
    applyLang();
  });
  const savedName = store.get('jaquemate-name') || '';
  $('name-input').value = savedName;

  const params = new URLSearchParams(location.search);
  const pathMatch = location.pathname.match(/^\/sala\/([A-Za-z0-9]+)/);
  const salaParam = (params.get('sala') || (pathMatch && pathMatch[1]) || '').toUpperCase();
  if (salaParam) $('code-input').value = salaParam;

  $('computer-btn').addEventListener('click', () => startLocalGame('w'));
  $('create-btn').addEventListener('click', createRoom);
  $('join-btn').addEventListener('click', () => {
    const code = $('code-input').value.trim().toUpperCase();
    if (!code) return showHomeError(t('needCode'));
    joinRoom(code);
  });
  $('code-input').addEventListener('keydown', e => { if (e.key === 'Enter') $('join-btn').click(); });
  $('name-input').addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    if (salaParam) $('join-btn').click(); else createRoom();
  });

  $('copy-link-btn').addEventListener('click', async () => {
    const link = `${location.origin}/sala/${session.code}`;
    try {
      await navigator.clipboard.writeText(link);
      $('copy-link-btn').textContent = t('copied');
      setTimeout(() => { $('copy-link-btn').textContent = t('copyLink'); }, 2000);
    } catch {
      prompt(t('copyPrompt'), link);
    }
  });
  $('share-btn').addEventListener('click', async () => {
    const link = `${location.origin}/sala/${session.code}`;
    if (navigator.share) {
      try { await navigator.share({ title: 'Jaque Mate', text: t('shareText'), url: link }); } catch { /* cancelado */ }
    } else {
      $('copy-link-btn').click();
    }
  });

  $('resign-btn').addEventListener('click', () => {
    if (!confirm(t('confirmResign'))) return;
    if (localGame) localResign(); else roomAction('resign');
  });
  $('draw-btn').addEventListener('click', () => {
    if (localGame) localOfferDraw(); else roomAction('draw-offer');
  });
  $('draw-accept-btn').addEventListener('click', () => roomAction('draw-accept'));
  $('draw-decline-btn').addEventListener('click', () => roomAction('draw-decline'));
  $('rematch-btn').addEventListener('click', () => {
    if (!localGame) { roomAction('rematch'); return; }
    if (state.status === 'playing' && localHistory.length && !confirm(t('confirmNewGame'))) return;
    localNewGame();
  });
  $('rematch-accept-btn').addEventListener('click', () => roomAction('rematch'));
  $('leave-btn').addEventListener('click', () => {
    if (localGame || confirm(t('confirmLeave'))) leaveRoom();
  });

  // Reconexión automática: si venimos de un enlace de invitación o ya
  // estábamos en una sala, intenta volver a entrar.
  const saved = loadSession();
  if (salaParam) {
    // Enlace de invitación: entrar directo a la sala, sin escribir nada.
    // El nombre guardado se usa si existe; si no, el servidor pone uno.
    joinRoom(salaParam);
  }
}

document.addEventListener('DOMContentLoaded', init);
