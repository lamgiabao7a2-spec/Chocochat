/* ChocoChat Pro – VRM 3D Mini-Game Arcade (7 offline games + live VRM reactions) */
(function () {
  'use strict';

  const STATS_KEY = 'choco_vrm_games_stats_v1';
  const defaultStats = () => ({ points: 0, wins: 0, losses: 0, draws: 0, streak: 0, bestStreak: 0, memBest: null });
  let stats = loadStats();

  function loadStats() {
    try {
      const raw = JSON.parse(localStorage.getItem(STATS_KEY) || 'null');
      return raw ? { ...defaultStats(), ...raw } : defaultStats();
    } catch (_) {
      return defaultStats();
    }
  }
  function saveStats() {
    try { localStorage.setItem(STATS_KEY, JSON.stringify(stats)); } catch (_) {}
    updateStatsBar();
  }
  function recordResult(outcome, pts) {
    if (outcome === 'win') {
      stats.wins++;
      stats.streak++;
      if (stats.streak > stats.bestStreak) stats.bestStreak = stats.streak;
      stats.points += pts || 10;
    } else if (outcome === 'lose') {
      stats.losses++;
      stats.streak = 0;
    } else if (outcome === 'draw') {
      stats.draws++;
      stats.points += Math.round((pts || 10) * 0.3);
    }
    saveStats();
  }

  function botName() {
    return (window.vrm3dBridge && window.vrm3dBridge.getName) ? window.vrm3dBridge.getName() : 'Trợ lý 3D';
  }

  let panel = null;
  let headTitle = null;
  let backBtn = null;
  let bodyEl = null;
  let statsBarEl = null;
  let replyEl = null;
  let activeGame = null;
  let cleanupGame = null;

  const EMO_ICON = {
    neutral: '😐', joy: '😊', laugh: '😆', fun: '😄', proud: '😏',
    shy: '😳', surprised: '😮', confused: '🤔', angry: '😠', sorrow: '😢',
    love: '🥰', wink: '😉', sleepy: '😴'
  };

  function react(emo, msg, action) {
    const ic = EMO_ICON[emo] || '✨';
    if (replyEl) {
      replyEl.innerHTML = '';
      const eSpan = document.createElement('span');
      eSpan.className = 'vg-reply-emo';
      eSpan.textContent = ic;
      const tSpan = document.createElement('span');
      tSpan.textContent = msg;
      replyEl.append(eSpan, tSpan);
    }
    if (window.vrm3dBridge && window.vrm3dBridge.react) {
      window.vrm3dBridge.react(emo, msg, action || null, 4500);
    }
  }

  function updateStatsBar() {
    if (!statsBarEl) return;
    statsBarEl.innerHTML =
      `<span>🪙 <b>${stats.points}</b> điểm</span>` +
      `<span>🏆 <b>${stats.wins}</b>T / ${stats.losses}B / ${stats.draws}H</span>` +
      `<span>🔥 Chuỗi: <b>${stats.streak}</b></span>`;
  }

  function buildPanel() {
    if (panel) return panel;
    panel = document.createElement('div');
    panel.id = 'vrmGamesPanel';
    panel.hidden = true;

    const head = document.createElement('div');
    head.className = 'vg-head';
    backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.className = 'vg-icon-btn';
    backBtn.textContent = '‹';
    backBtn.title = 'Quay lại danh sách game';
    backBtn.hidden = true;
    backBtn.onclick = () => showHub();

    headTitle = document.createElement('div');
    headTitle.className = 'vg-head-title';
    headTitle.textContent = '🎮 Mini-Game 3D';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'vg-icon-btn';
    closeBtn.textContent = '×';
    closeBtn.title = 'Đóng bảng game';
    closeBtn.onclick = () => closePanel();

    head.append(backBtn, headTitle, closeBtn);

    statsBarEl = document.createElement('div');
    statsBarEl.className = 'vg-stats-bar';

    bodyEl = document.createElement('div');
    bodyEl.className = 'vg-body';

    panel.append(head, statsBarEl, bodyEl);
    document.body.appendChild(panel);
    updateStatsBar();
    return panel;
  }

  function makeReplyBox(initialEmo, initialText) {
    replyEl = document.createElement('div');
    replyEl.className = 'vg-reply';
    bodyEl.appendChild(replyEl);
    react(initialEmo, initialText);
  }

  function closePanel() {
    if (cleanupGame) { cleanupGame(); cleanupGame = null; }
    if (panel) panel.hidden = true;
  }

  function showHub() {
    if (cleanupGame) { cleanupGame(); cleanupGame = null; }
    activeGame = null;
    backBtn.hidden = true;
    headTitle.textContent = `🎮 Chơi cùng ${botName()}`;
    bodyEl.innerHTML = '';
    makeReplyBox('fun', `Chọn một trò chơi đi, ${botName()} sẵn sàng so tài với bạn rồi đây!`);

    const games = [
      { id: 'chess', ic: '♟', name: 'Cờ Vua (AI)', desc: 'Đầy đủ luật cờ vua, nhập thành, phong hậu, 2 mức độ & hoàn tác', wide: true },
      { id: 'rps', ic: '✊', name: 'Oẳn Tù Tì', desc: 'So kéo búa bao cực nhanh, giữ chuỗi thắng!' },
      { id: 'riddle', ic: '🧩', name: 'Giải Đố', desc: 'Đố mẹo & đố dân gian tiếng Việt có gợi ý' },
      { id: 'caro', ic: '❌', name: 'Cờ Caro', desc: 'Chế độ 3×3 bất bại & 5×5 (4 ô thắng)' },
      { id: 'memory', ic: '🧠', name: 'Lật Thẻ', desc: 'Tìm cặp emoji giống nhau, đua kỷ lục lượt' },
      { id: 'guess', ic: '🎯', name: 'Đoán Số', desc: 'Đọc suy nghĩ với thanh nóng / lạnh' },
      { id: 'scramble', ic: '🔤', name: 'Xáo Chữ', desc: 'Sắp xếp lại chữ cái thành từ tiếng Việt' }
    ];

    const grid = document.createElement('div');
    grid.className = 'vg-hub-grid';
    games.forEach(g => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'vg-game-card' + (g.wide ? ' wide' : '');
      card.innerHTML = `<span class="vg-game-ic">${g.ic}</span><div><div class="vg-game-name">${g.name}</div><div class="vg-game-desc">${g.desc}</div></div>`;
      card.onclick = () => launchGame(g.id, g.ic + ' ' + g.name);
      grid.appendChild(card);
    });
    bodyEl.appendChild(grid);
  }

  function launchGame(id, title) {
    if (cleanupGame) { cleanupGame(); cleanupGame = null; }
    activeGame = id;
    backBtn.hidden = false;
    headTitle.textContent = title;
    bodyEl.innerHTML = '';
    if (id === 'rps') renderRps();
    else if (id === 'chess') renderChess();
    else if (id === 'riddle') renderRiddle();
    else if (id === 'caro') renderCaro();
    else if (id === 'memory') renderMemory();
    else if (id === 'guess') renderGuess();
    else if (id === 'scramble') renderScramble();
  }

  window.openVrm3dGames = function (gameId) {
    buildPanel();
    panel.hidden = false;
    updateStatsBar();
    if (gameId) launchGame(gameId, gameId);
    else showHub();
  };

  /* ===================== 1. OẲN TÙ TÌ ===================== */
  function renderRps() {
    makeReplyBox('wink', 'Chọn Kéo, Búa hoặc Bao đi! Đừng để mình đoán được nhé~');
    const items = [
      { id: 'rock', ic: '✊', label: 'Búa', beats: 'scissors' },
      { id: 'paper', ic: '✋', label: 'Bao', beats: 'rock' },
      { id: 'scissors', ic: '✌', label: 'Kéo', beats: 'paper' }
    ];
    let localW = 0, localL = 0;

    const scoreEl = document.createElement('div');
    scoreEl.className = 'vg-row';
    scoreEl.style.justifyContent = 'center';
    scoreEl.style.fontSize = '12.5px';
    const updScore = () => {
      scoreEl.innerHTML = `<span>Bạn: <b style="color:#7dd3fc">${localW}</b></span><span>—</span><span>${botName()}: <b style="color:#f9a8d4">${localL}</b></span>`;
    };
    updScore();

    const arena = document.createElement('div');
    arena.className = 'vg-rps-arena';
    const youIcon = document.createElement('div'); youIcon.className = 'vg-rps-big'; youIcon.textContent = '❔';
    const botIcon = document.createElement('div'); botIcon.className = 'vg-rps-big'; botIcon.textContent = '❔';
    arena.innerHTML = '';
    const s1 = document.createElement('div'); s1.className = 'vg-rps-slot'; s1.append(youIcon, Object.assign(document.createElement('span'), { textContent: 'Bạn' }));
    const vs = document.createElement('b'); vs.style.color = '#f2b880'; vs.textContent = 'VS';
    const s2 = document.createElement('div'); s2.className = 'vg-rps-slot'; s2.append(botIcon, Object.assign(document.createElement('span'), { textContent: botName() }));
    arena.append(s1, vs, s2);

    const choices = document.createElement('div');
    choices.className = 'vg-rps-choices';
    let busy = false;
    items.forEach(it => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'vg-rps-btn';
      b.innerHTML = `<span>${it.ic}</span><span>${it.label}</span>`;
      b.onclick = () => {
        if (busy) return;
        busy = true;
        youIcon.textContent = '✊'; botIcon.textContent = '✊';
        youIcon.classList.add('shake'); botIcon.classList.add('shake');
        setTimeout(() => {
          youIcon.classList.remove('shake'); botIcon.classList.remove('shake');
          const bot = items[Math.floor(Math.random() * 3)];
          youIcon.textContent = it.ic;
          botIcon.textContent = bot.ic;
          if (it.id === bot.id) {
            recordResult('draw', 6);
            react('surprised', `Hòa rồi! Cả hai đều ra ${it.label}! Chơi tiếp nào.`);
          } else if (it.beats === bot.id) {
            localW++;
            recordResult('win', 10);
            react('shy', `Á! ${it.label} thắng ${bot.label}... Bạn hên quá đó! (+10đ)`);
          } else {
            localL++;
            recordResult('lose', 0);
            react('proud', `Hehe! ${bot.label} thắng ${it.label}! Mình thắng ván này nha~`);
          }
          updScore();
          busy = false;
        }, 420);
      };
      choices.appendChild(b);
    });

    bodyEl.append(scoreEl, arena, choices);
  }

  /* ===================== 2. CỜ VUA (FULL PURE-JS CHESS) ===================== */
  function renderChess() {
    makeReplyBox('confused', 'Bạn cầm quân Trắng đi trước nhé! Chạm quân rồi chạm ô muốn đi.');

    const GLYPH = {
      K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙',
      k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟'
    };
    const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };
    const isW = p => p && p === p.toUpperCase();
    const isB = p => p && p === p.toLowerCase();
    const colorOf = p => !p ? null : (isW(p) ? 'w' : 'b');

    let board, turn, castle, ep, history, selected, legalMoves, lastMove, difficulty = 'normal', gameOver, thinking;

    function initGame() {
      board = [
        ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'],
        ['p', 'p', 'p', 'p', 'p', 'p', 'p', 'p'],
        [null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null],
        ['P', 'P', 'P', 'P', 'P', 'P', 'P', 'P'],
        ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R']
      ];
      turn = 'w';
      castle = { K: true, Q: true, k: true, q: true };
      ep = null;
      history = [];
      selected = null;
      legalMoves = [];
      lastMove = null;
      gameOver = false;
      thinking = false;
    }

    const cloneBoard = b => b.map(r => r.slice());
    const inB = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;

    function findKing(b, side) {
      const target = side === 'w' ? 'K' : 'k';
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (b[r][c] === target) return [r, c];
      return null;
    }

    function isAttacked(b, tr, tc, bySide) {
      // pawns
      const pr = bySide === 'w' ? tr + 1 : tr - 1;
      const pChar = bySide === 'w' ? 'P' : 'p';
      if (inB(pr, tc - 1) && b[pr][tc - 1] === pChar) return true;
      if (inB(pr, tc + 1) && b[pr][tc + 1] === pChar) return true;
      // knights
      const nChar = bySide === 'w' ? 'N' : 'n';
      for (const [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) {
        const r = tr + dr, c = tc + dc;
        if (inB(r, c) && b[r][c] === nChar) return true;
      }
      // king
      const kChar = bySide === 'w' ? 'K' : 'k';
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const r = tr + dr, c = tc + dc;
        if (inB(r, c) && b[r][c] === kChar) return true;
      }
      // orthogonal (R/Q)
      const rSet = bySide === 'w' ? ['R', 'Q'] : ['r', 'q'];
      for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
        let r = tr + dr, c = tc + dc;
        while (inB(r, c)) {
          if (b[r][c]) { if (rSet.includes(b[r][c])) return true; break; }
          r += dr; c += dc;
        }
      }
      // diagonal (B/Q)
      const bSet = bySide === 'w' ? ['B', 'Q'] : ['b', 'q'];
      for (const [dr, dc] of [[-1,-1],[-1,1],[1,-1],[1,1]]) {
        let r = tr + dr, c = tc + dc;
        while (inB(r, c)) {
          if (b[r][c]) { if (bSet.includes(b[r][c])) return true; break; }
          r += dr; c += dc;
        }
      }
      return false;
    }

    function inCheck(b, side) {
      const k = findKing(b, side);
      if (!k) return false;
      return isAttacked(b, k[0], k[1], side === 'w' ? 'b' : 'w');
    }

    function pseudoMoves(b, side, cas, epSq) {
      const res = [];
      const opp = side === 'w' ? 'b' : 'w';
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = b[r][c];
          if (!p || colorOf(p) !== side) continue;
          const t = p.toLowerCase();
          if (t === 'p') {
            const dir = side === 'w' ? -1 : 1;
            const start = side === 'w' ? 6 : 1;
            if (inB(r + dir, c) && !b[r + dir][c]) {
              res.push({ fr: r, fc: c, tr: r + dir, tc: c });
              if (r === start && !b[r + 2 * dir][c]) res.push({ fr: r, fc: c, tr: r + 2 * dir, tc: c, dbl: true });
            }
            for (const dc of [-1, 1]) {
              const nr = r + dir, nc = c + dc;
              if (!inB(nr, nc)) continue;
              if (b[nr][nc] && colorOf(b[nr][nc]) === opp) res.push({ fr: r, fc: c, tr: nr, tc: nc, cap: true });
              else if (epSq && epSq[0] === nr && epSq[1] === nc) res.push({ fr: r, fc: c, tr: nr, tc: nc, ep: true, cap: true });
            }
          } else if (t === 'n') {
            for (const [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) {
              const nr = r + dr, nc = c + dc;
              if (inB(nr, nc) && colorOf(b[nr][nc]) !== side) res.push({ fr: r, fc: c, tr: nr, tc: nc, cap: !!b[nr][nc] });
            }
          } else if (t === 'b' || t === 'r' || t === 'q') {
            const dirs = [];
            if (t !== 'r') dirs.push([-1,-1],[-1,1],[1,-1],[1,1]);
            if (t !== 'b') dirs.push([-1,0],[1,0],[0,-1],[0,1]);
            for (const [dr, dc] of dirs) {
              let nr = r + dr, nc = c + dc;
              while (inB(nr, nc)) {
                if (!b[nr][nc]) res.push({ fr: r, fc: c, tr: nr, tc: nc });
                else {
                  if (colorOf(b[nr][nc]) === opp) res.push({ fr: r, fc: c, tr: nr, tc: nc, cap: true });
                  break;
                }
                nr += dr; nc += dc;
              }
            }
          } else if (t === 'k') {
            for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
              if (!dr && !dc) continue;
              const nr = r + dr, nc = c + dc;
              if (inB(nr, nc) && colorOf(b[nr][nc]) !== side) res.push({ fr: r, fc: c, tr: nr, tc: nc, cap: !!b[nr][nc] });
            }
            if (side === 'w' && r === 7 && c === 4 && !inCheck(b, 'w')) {
              if (cas.K && !b[7][5] && !b[7][6] && !isAttacked(b, 7, 5, 'b') && !isAttacked(b, 7, 6, 'b')) res.push({ fr: 7, fc: 4, tr: 7, tc: 6, castle: 'K' });
              if (cas.Q && !b[7][3] && !b[7][2] && !b[7][1] && !isAttacked(b, 7, 3, 'b') && !isAttacked(b, 7, 2, 'b')) res.push({ fr: 7, fc: 4, tr: 7, tc: 2, castle: 'Q' });
            } else if (side === 'b' && r === 0 && c === 4 && !inCheck(b, 'b')) {
              if (cas.k && !b[0][5] && !b[0][6] && !isAttacked(b, 0, 5, 'w') && !isAttacked(b, 0, 6, 'w')) res.push({ fr: 0, fc: 4, tr: 0, tc: 6, castle: 'k' });
              if (cas.q && !b[0][3] && !b[0][2] && !b[0][1] && !isAttacked(b, 0, 3, 'w') && !isAttacked(b, 0, 2, 'w')) res.push({ fr: 0, fc: 4, tr: 0, tc: 2, castle: 'q' });
            }
          }
        }
      }
      return res;
    }

    function applyMove(b, cas, mv) {
      const nb = cloneBoard(b);
      const nc = { ...cas };
      const p = nb[mv.fr][mv.fc];
      const captured = mv.ep ? nb[mv.fr][mv.tc] : nb[mv.tr][mv.tc];
      nb[mv.tr][mv.tc] = p;
      nb[mv.fr][mv.fc] = null;
      if (mv.ep) nb[mv.fr][mv.tc] = null;
      if (mv.castle === 'K') { nb[7][5] = 'R'; nb[7][7] = null; }
      if (mv.castle === 'Q') { nb[7][3] = 'R'; nb[7][0] = null; }
      if (mv.castle === 'k') { nb[0][5] = 'r'; nb[0][7] = null; }
      if (mv.castle === 'q') { nb[0][3] = 'r'; nb[0][0] = null; }
      // Auto-promote to queen
      if (p === 'P' && mv.tr === 0) nb[mv.tr][mv.tc] = 'Q';
      if (p === 'p' && mv.tr === 7) nb[mv.tr][mv.tc] = 'q';
      if (p === 'K') { nc.K = false; nc.Q = false; }
      if (p === 'k') { nc.k = false; nc.q = false; }
      if (mv.fr === 7 && mv.fc === 7) nc.K = false;
      if (mv.fr === 7 && mv.fc === 0) nc.Q = false;
      if (mv.fr === 0 && mv.fc === 7) nc.k = false;
      if (mv.fr === 0 && mv.fc === 0) nc.q = false;
      if (mv.tr === 7 && mv.tc === 7) nc.K = false;
      if (mv.tr === 7 && mv.tc === 0) nc.Q = false;
      if (mv.tr === 0 && mv.tc === 7) nc.k = false;
      if (mv.tr === 0 && mv.tc === 0) nc.q = false;
      const nep = mv.dbl ? [(mv.fr + mv.tr) / 2, mv.fc] : null;
      return { nb, nc, nep, captured };
    }

    function getLegalMoves(b, side, cas, epSq) {
      return pseudoMoves(b, side, cas, epSq).filter(mv => {
        const { nb } = applyMove(b, cas, mv);
        return !inCheck(nb, side);
      });
    }

    function evalBoard(b) {
      let score = 0;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = b[r][c];
          if (!p) continue;
          const v = VAL[p.toLowerCase()];
          const centerBonus = (3.5 - Math.abs(3.5 - r)) * 4 + (3.5 - Math.abs(3.5 - c)) * 4;
          const pawnPush = p === 'P' ? (6 - r) * 8 : (p === 'p' ? (r - 1) * 8 : 0);
          score += isW(p) ? (v + centerBonus + pawnPush) : -(v + centerBonus + pawnPush);
        }
      }
      return score;
    }

    function minimax(b, cas, epSq, depth, alpha, beta, maximizing) {
      const side = maximizing ? 'w' : 'b';
      const moves = getLegalMoves(b, side, cas, epSq);
      if (!moves.length) {
        if (inCheck(b, side)) return maximizing ? -99999 - depth : 99999 + depth;
        return 0;
      }
      if (depth === 0) return evalBoard(b);
      moves.sort((a, z) => (z.cap ? 1 : 0) - (a.cap ? 1 : 0));
      if (maximizing) {
        let best = -Infinity;
        for (const mv of moves) {
          const { nb, nc, nep } = applyMove(b, cas, mv);
          const s = minimax(nb, nc, nep, depth - 1, alpha, beta, false);
          if (s > best) best = s;
          if (best > alpha) alpha = best;
          if (beta <= alpha) break;
        }
        return best;
      } else {
        let best = Infinity;
        for (const mv of moves) {
          const { nb, nc, nep } = applyMove(b, cas, mv);
          const s = minimax(nb, nc, nep, depth - 1, alpha, beta, true);
          if (s < best) best = s;
          if (best < beta) beta = best;
          if (beta <= alpha) break;
        }
        return best;
      }
    }

    function pickAiMove() {
      const moves = getLegalMoves(board, 'b', castle, ep);
      if (!moves.length) return null;
      if (difficulty === 'easy') {
        const caps = moves.filter(m => m.cap);
        if (caps.length && Math.random() < 0.65) return caps[Math.floor(Math.random() * caps.length)];
        return moves[Math.floor(Math.random() * moves.length)];
      }
      let bestScore = Infinity, bestMoves = [];
      for (const mv of moves) {
        const { nb, nc, nep } = applyMove(board, castle, mv);
        const s = minimax(nb, nc, nep, 1, -Infinity, Infinity, true) + (Math.random() * 14 - 7);
        if (s < bestScore) { bestScore = s; bestMoves = [mv]; }
        else if (s === bestScore) bestMoves.push(mv);
      }
      return bestMoves[Math.floor(Math.random() * bestMoves.length)];
    }

    function checkEnd() {
      const moves = getLegalMoves(board, turn, castle, ep);
      if (!moves.length) {
        gameOver = true;
        if (inCheck(board, turn)) {
          if (turn === 'b') {
            recordResult('win', 40);
            react('surprised', `Chiếu hết rồi!! Bạn giỏi quá đi, ${botName()} thua tâm phục khẩu phục! (+40đ)`);
          } else {
            recordResult('lose', 0);
            react('proud', `Chiếu hết! Ván này ${botName()} thắng nhé~ Làm ván mới phục thù không?`);
          }
        } else {
          recordResult('draw', 20);
          react('confused', 'Hòa cờ (hết nước đi)! Căng thẳng thật sự.');
        }
        return true;
      }
      return false;
    }

    function makeMove(mv, isUser) {
      history.push({ board: cloneBoard(board), castle: { ...castle }, ep: ep ? ep.slice() : null, turn, lastMove });
      const { nb, nc, nep, captured } = applyMove(board, castle, mv);
      board = nb; castle = nc; ep = nep;
      lastMove = [mv.fr, mv.fc, mv.tr, mv.tc];
      turn = turn === 'w' ? 'b' : 'w';
      selected = null; legalMoves = [];
      paint();
      if (checkEnd()) return;
      if (inCheck(board, turn)) {
        react(isUser ? 'surprised' : 'wink', isUser ? 'Á! Chiếu tướng kìa, để mình nghĩ cách đỡ...' : 'Chiếu tướng nhé! Cẩn thận đó~');
      } else if (captured) {
        react(isUser ? 'shy' : 'proud', isUser ? 'Huhu mất quân rồi!' : `Mình ăn được ${GLYPH[captured]} nha!`);
      }
    }

    const ctrl = document.createElement('div');
    ctrl.className = 'vg-row';
    const bEasy = document.createElement('button'); bEasy.type = 'button'; bEasy.className = 'vg-btn'; bEasy.textContent = 'Dễ';
    const bNorm = document.createElement('button'); bNorm.type = 'button'; bNorm.className = 'vg-btn active'; bNorm.textContent = 'Thường';
    const bUndo = document.createElement('button'); bUndo.type = 'button'; bUndo.className = 'vg-btn'; bUndo.textContent = '↶ Hoàn tác';
    const bNew = document.createElement('button'); bNew.type = 'button'; bNew.className = 'vg-btn primary'; bNew.textContent = 'Ván mới';
    bEasy.onclick = () => { difficulty = 'easy'; bEasy.classList.add('active'); bNorm.classList.remove('active'); };
    bNorm.onclick = () => { difficulty = 'normal'; bNorm.classList.add('active'); bEasy.classList.remove('active'); };
    bUndo.onclick = () => {
      if (thinking || history.length < 2) {
        if (!thinking && history.length === 1) {
          const st = history.pop();
          board = st.board; castle = st.castle; ep = st.ep; turn = st.turn; lastMove = st.lastMove; gameOver = false; selected = null; legalMoves = []; paint();
        }
        return;
      }
      history.pop();
      const st = history.pop();
      board = st.board; castle = st.castle; ep = st.ep; turn = st.turn; lastMove = st.lastMove; gameOver = false; selected = null; legalMoves = [];
      react('fun', 'Cho bạn đi lại nước đó nha~');
      paint();
    };
    bNew.onclick = () => { initGame(); react('fun', 'Ván cờ mới bắt đầu! Bạn đi trước nhé.'); paint(); };
    ctrl.append(bEasy, bNorm, bUndo, bNew);

    const statusLine = document.createElement('div');
    statusLine.className = 'vg-chess-meta';
    const boardEl = document.createElement('div');
    boardEl.className = 'vg-chess-board';

    function paint() {
      const checkedKing = inCheck(board, turn) ? findKing(board, turn) : null;
      statusLine.innerHTML = `<span>${gameOver ? '🏁 Ván cờ kết thúc' : (turn === 'w' ? '⬜ Lượt của Bạn' : '⬛ ' + botName() + ' đang nghĩ...')}</span><span>${checkedKing ? '⚠ CHIẾU!' : ''}</span>`;
      boardEl.innerHTML = '';
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const sq = document.createElement('div');
          const p = board[r][c];
          sq.className = 'vg-sq ' + ((r + c) % 2 === 0 ? 'light' : 'dark');
          if (selected && selected[0] === r && selected[1] === c) sq.classList.add('sel');
          if (lastMove && ((lastMove[0] === r && lastMove[1] === c) || (lastMove[2] === r && lastMove[3] === c))) sq.classList.add('last');
          if (checkedKing && checkedKing[0] === r && checkedKing[1] === c) sq.classList.add('check');
          const mvHint = legalMoves.find(m => m.tr === r && m.tc === c);
          if (mvHint) sq.classList.add(mvHint.cap ? 'hint-cap' : 'hint');
          if (p) {
            const sp = document.createElement('span');
            sp.className = isW(p) ? 'vg-piece-w' : 'vg-piece-b';
            sp.textContent = GLYPH[p];
            sq.appendChild(sp);
          }
          sq.onclick = () => {
            if (gameOver || thinking || turn !== 'w') return;
            const mv = legalMoves.find(m => m.tr === r && m.tc === c);
            if (mv) {
              makeMove(mv, true);
              if (!gameOver && turn === 'b') {
                thinking = true;
                paint();
                setTimeout(() => {
                  const ai = pickAiMove();
                  thinking = false;
                  if (ai) makeMove(ai, false);
                  else checkEnd();
                }, 380);
              }
              return;
            }
            if (p && isW(p)) {
              selected = [r, c];
              legalMoves = getLegalMoves(board, 'w', castle, ep).filter(m => m.fr === r && m.fc === c);
              paint();
            } else {
              selected = null; legalMoves = []; paint();
            }
          };
          boardEl.appendChild(sq);
        }
      }
    }

    initGame();
    bodyEl.append(ctrl, statusLine, boardEl);
    paint();
  }

  /* ===================== 3. GIẢI ĐỐ TIẾNG VIỆT ===================== */
  const RIDDLES = [
    { q: 'Con gì càng to càng nhỏ?', a: ['con cua', 'cua'], h: 'Sống ở biển hoặc đồng ruộng, có 2 cái càng.' },
    { q: 'Cái gì của bạn nhưng người khác dùng nhiều hơn bạn?', a: ['ten', 'tên', 'ten cua ban', 'tên của bạn'], h: 'Ai gặp bạn cũng gọi nó.' },
    { q: 'Bỏ ngoài nướng trong, ăn ngoài bỏ trong là thứ gì?', a: ['bap', 'bắp', 'ngo', 'ngô', 'bap nuong', 'bắp nướng'], h: 'Món ăn vặt thơm lừng buổi tối.' },
    { q: 'Con gì không có chân nhưng đi khắp thế gian?', a: ['con duong', 'con đường', 'duong', 'đường'], h: 'Xe cộ chạy trên nó mỗi ngày.' },
    { q: 'Cái gì càng lau càng ướt?', a: ['khan', 'khăn', 'khan tam', 'khăn tắm', 'khan lau'], h: 'Bạn dùng sau khi tắm xong.' },
    { q: 'Tháng nào ngắn nhất trong năm?', a: ['thang 2', 'tháng 2', 'thang hai', 'tháng hai'], h: 'Chỉ có 28 hoặc 29 ngày.' },
    { q: 'Cái gì có răng mà không bao giờ cắn?', a: ['cai luoc', 'cái lược', 'luoc', 'lược', 'cua', 'cưa'], h: 'Dùng để chải tóc mỗi sáng.' },
    { q: 'Cái gì có cổ nhưng không có đầu?', a: ['cai ao', 'cái áo', 'ao', 'áo', 'cai chai', 'cái chai'], h: 'Bạn mặc lên người mỗi ngày.' },
    { q: 'Cái gì đập thì sống, không đập thì chết?', a: ['tim', 'trai tim', 'trái tim', 'qua tim', 'quả tim'], h: 'Nằm trong lồng ngực bạn.' },
    { q: 'Con gì mang được cả miếng gỗ lớn nhưng không mang nổi hòn sỏi?', a: ['con song', 'con sông', 'song', 'sông'], h: 'Nước chảy ra biển.' },
    { q: 'Cây gì có nhiều mắt nhất?', a: ['cay dua', 'cây dứa', 'dua', 'dứa', 'cay tre', 'cây tre', 'thom', 'thơm'], h: 'Trái cây chua ngọt màu vàng.' },
    { q: 'Cái gì đi lên nhưng không bao giờ đi xuống?', a: ['tuoi', 'tuổi', 'tuoi tac', 'tuổi tác'], h: 'Mỗi sinh nhật lại tăng thêm 1.' },
    { q: 'Cái gì càng chia nhiều càng đầy?', a: ['tinh yeu', 'tình yêu', 'niem vui', 'niềm vui', 'kiến thức', 'kien thuc'], h: 'Liên quan đến cảm xúc tích cực.' },
    { q: 'Sáng bốn chân, trưa hai chân, chiều ba chân là gì?', a: ['con nguoi', 'con người', 'nguoi', 'người'], h: 'Câu đố nổi tiếng của Nhân sư!' }
  ];

  function normVi(s) {
    return String(s || '').toLowerCase().trim()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/\s+/g, ' ');
  }

  function renderRiddle() {
    let idx = Math.floor(Math.random() * RIDDLES.length);
    makeReplyBox('fun', 'Thử sức với câu đố tiếng Việt này xem bạn thông minh cỡ nào nào~');

    const box = document.createElement('div'); box.className = 'vg-quiz-box';
    const qEl = document.createElement('div'); qEl.style.fontWeight = '600';
    const hintEl = document.createElement('div'); hintEl.className = 'vg-hint'; hintEl.hidden = true;
    box.append(qEl, hintEl);

    const inp = document.createElement('input');
    inp.className = 'vg-input';
    inp.placeholder = 'Gõ đáp án của bạn...';
    inp.style.marginBottom = '8px';

    const row = document.createElement('div'); row.className = 'vg-row';
    const bCheck = document.createElement('button'); bCheck.type = 'button'; bCheck.className = 'vg-btn primary'; bCheck.textContent = 'Trả lời';
    const bHint = document.createElement('button'); bHint.type = 'button'; bHint.className = 'vg-btn'; bHint.textContent = '💡 Gợi ý';
    const bSkip = document.createElement('button'); bSkip.type = 'button'; bSkip.className = 'vg-btn'; bSkip.textContent = 'Đổi câu →';
    row.append(bCheck, bHint, bSkip);

    const show = () => {
      const r = RIDDLES[idx];
      qEl.textContent = `❓ ${r.q}`;
      hintEl.textContent = `💡 Gợi ý: ${r.h}`;
      hintEl.hidden = true;
      inp.value = '';
      inp.focus();
    };
    const next = () => { idx = (idx + 1) % RIDDLES.length; show(); };
    const check = () => {
      const val = normVi(inp.value);
      if (!val) return;
      const r = RIDDLES[idx];
      if (r.a.some(ans => val === normVi(ans) || val.includes(normVi(ans)))) {
        recordResult('win', 15);
        react('laugh', `Chuẩn quá trời luôn!! Đáp án là "${r.a[0]}". (+15đ)`);
        setTimeout(next, 900);
      } else {
        react('confused', 'Chưa đúng rồi~ Thử nghĩ mẹo thêm chút hoặc bấm Gợi ý nhé!');
      }
    };
    bCheck.onclick = check;
    inp.onkeydown = e => { if (e.key === 'Enter') check(); };
    bHint.onclick = () => { hintEl.hidden = false; react('wink', 'Bật mí một chút thôi đó nha~'); };
    bSkip.onclick = () => { react('neutral', `Đáp án là "${RIDDLES[idx].a[0]}" đó! Sang câu khác nhé.`); next(); };

    bodyEl.append(box, inp, row);
    show();
  }

  /* ===================== 4. CỜ CARO (3×3 & 5×5) ===================== */
  function renderCaro() {
    let size = 3, need = 3, cells = [], over = false;
    makeReplyBox('fun', 'Chọn bàn 3×3 (siêu khó) hoặc 5×5 (4 ô thẳng hàng) nhé!');

    const row = document.createElement('div'); row.className = 'vg-row';
    const b3 = document.createElement('button'); b3.type = 'button'; b3.className = 'vg-btn active'; b3.textContent = '3×3';
    const b5 = document.createElement('button'); b5.type = 'button'; b5.className = 'vg-btn'; b5.textContent = '5×5 (4 ô)';
    const bReset = document.createElement('button'); bReset.type = 'button'; bReset.className = 'vg-btn primary'; bReset.textContent = 'Ván mới';
    row.append(b3, b5, bReset);

    const grid = document.createElement('div'); grid.className = 'vg-ttt-grid';

    function checkWin(arr, n, k, sym) {
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
        for (const [dr, dc] of [[0,1],[1,0],[1,1],[1,-1]]) {
          const line = [];
          for (let i = 0; i < k; i++) {
            const nr = r + dr * i, nc = c + dc * i;
            if (nr >= 0 && nr < n && nc >= 0 && nc < n && arr[nr * n + nc] === sym) line.push(nr * n + nc);
            else break;
          }
          if (line.length === k) return line;
        }
      }
      return null;
    }

    function mm3(arr, isBot) {
      if (checkWin(arr, 3, 3, 'O')) return 10;
      if (checkWin(arr, 3, 3, 'X')) return -10;
      if (!arr.includes('')) return 0;
      let best = isBot ? -Infinity : Infinity;
      for (let i = 0; i < 9; i++) {
        if (arr[i]) continue;
        arr[i] = isBot ? 'O' : 'X';
        const s = mm3(arr, !isBot);
        arr[i] = '';
        best = isBot ? Math.max(best, s) : Math.min(best, s);
      }
      return best;
    }

    function botMove() {
      const empties = cells.map((v, i) => v ? -1 : i).filter(i => i >= 0);
      if (!empties.length) return -1;
      if (size === 3) {
        let best = -Infinity, pick = empties[0];
        for (const i of empties) {
          cells[i] = 'O';
          const s = mm3(cells, false);
          cells[i] = '';
          if (s > best) { best = s; pick = i; }
        }
        return pick;
      }
      // 5x5 tactical: win -> block -> center
      for (const i of empties) { cells[i] = 'O'; const w = checkWin(cells, size, need, 'O'); cells[i] = ''; if (w) return i; }
      for (const i of empties) { cells[i] = 'X'; const w = checkWin(cells, size, need, 'X'); cells[i] = ''; if (w) return i; }
      const center = Math.floor((size * size) / 2);
      if (!cells[center]) return center;
      return empties[Math.floor(Math.random() * empties.length)];
    }

    function paint(winLine) {
      grid.className = 'vg-ttt-grid' + (size === 5 ? ' g5' : '');
      grid.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
      grid.innerHTML = '';
      cells.forEach((v, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'vg-ttt-cell' + (v === 'X' ? ' x' : (v === 'O' ? ' o' : '')) + (winLine && winLine.includes(i) ? ' win' : '');
        b.textContent = v;
        b.onclick = () => {
          if (over || cells[i]) return;
          cells[i] = 'X';
          let wl = checkWin(cells, size, need, 'X');
          if (wl) { over = true; recordResult('win', size === 5 ? 20 : 25); react('surprised', 'Ái chà! Bạn thắng cờ Caro rồi!!'); paint(wl); return; }
          if (!cells.includes('')) { over = true; recordResult('draw', 10); react('fun', 'Hòa rồi! Ngang tài ngang sức quá~'); paint(); return; }
          const bi = botMove();
          if (bi >= 0) cells[bi] = 'O';
          wl = checkWin(cells, size, need, 'O');
          if (wl) { over = true; recordResult('lose', 0); react('proud', 'Hehe! Mình nối đủ hàng rồi nhé~'); paint(wl); return; }
          if (!cells.includes('')) { over = true; recordResult('draw', 10); react('fun', 'Hòa rồi! Làm ván mới không?'); paint(); return; }
          paint();
        };
        grid.appendChild(b);
      });
    }

    const reset = (n) => {
      size = n; need = n === 3 ? 3 : 4;
      cells = Array(size * size).fill('');
      over = false;
      b3.classList.toggle('active', n === 3);
      b5.classList.toggle('active', n === 5);
      paint();
    };
    b3.onclick = () => reset(3);
    b5.onclick = () => reset(5);
    bReset.onclick = () => { react('wink', 'Chơi lại nào!'); reset(size); };

    bodyEl.append(row, grid);
    reset(3);
  }

  /* ===================== 5. LẬT THẺ TRÍ NHỚ ===================== */
  function renderMemory() {
    const emojis = ['🍫', '🌙', '🌸', '🐱', '⭐', '🎵', '💎', '🍵'];
    let deck = [], open = [], matched = 0, moves = 0, lock = false;
    makeReplyBox('fun', 'Tìm đủ 8 cặp emoji giống nhau ít lượt nhất có thể nhé!');

    const meta = document.createElement('div'); meta.className = 'vg-row'; meta.style.justifyContent = 'space-between'; meta.style.fontSize = '12.5px';
    const bNew = document.createElement('button'); bNew.type = 'button'; bNew.className = 'vg-btn primary'; bNew.textContent = 'Chơi lại';
    const grid = document.createElement('div'); grid.className = 'vg-mem-grid';

    const updMeta = () => {
      meta.innerHTML = `<span>Lượt lật: <b>${moves}</b></span><span>Đã ghép: <b>${matched}/8</b></span>` + (stats.memBest ? `<span>Kỷ lục: <b>${stats.memBest}</b></span>` : '');
    };

    function start() {
      deck = [...emojis, ...emojis].sort(() => Math.random() - 0.5).map((ic, i) => ({ i, ic, done: false, open: false }));
      open = []; matched = 0; moves = 0; lock = false;
      updMeta();
      paint();
    }

    function paint() {
      grid.innerHTML = '';
      deck.forEach(c => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'vg-mem-card' + (c.open ? ' open' : '') + (c.done ? ' done' : '');
        b.textContent = (c.open || c.done) ? c.ic : '✦';
        b.onclick = () => {
          if (lock || c.open || c.done) return;
          c.open = true;
          open.push(c);
          paint();
          if (open.length === 2) {
            moves++;
            const [a, z] = open;
            if (a.ic === z.ic) {
              a.done = z.done = true; open = []; matched++;
              if (matched === 8) {
                const isBest = !stats.memBest || moves < stats.memBest;
                if (isBest) stats.memBest = moves;
                recordResult('win', 25);
                react('laugh', isBest ? `Kỷ lục mới ${moves} lượt!! Trí nhớ đỉnh thật sự! (+25đ)` : `Tuyệt vời! Bạn xong trong ${moves} lượt! (+25đ)`);
              } else {
                react('joy', `Ghép đúng cặp ${a.ic} rồi! Tiếp tục nào!`);
              }
              updMeta(); paint();
            } else {
              lock = true;
              setTimeout(() => {
                a.open = z.open = false; open = []; lock = false; updMeta(); paint();
              }, 620);
            }
          }
        };
        grid.appendChild(b);
      });
    }

    bNew.onclick = () => { react('wink', 'Xáo lại thẻ rồi nè!'); start(); };
    bodyEl.append(meta, grid, bNew);
    start();
  }

  /* ===================== 6. ĐOÁN SỐ TÂM LINH ===================== */
  function renderGuess() {
    let maxN = 100, secret = 0, triesLeft = 7, logs = [], over = false;
    makeReplyBox('wink', 'Mình đang nghĩ tới một con số bí mật. Bạn đoán thử xem!');

    const row = document.createElement('div'); row.className = 'vg-row';
    const b50 = document.createElement('button'); b50.type = 'button'; b50.className = 'vg-btn'; b50.textContent = '1–50';
    const b100 = document.createElement('button'); b100.type = 'button'; b100.className = 'vg-btn active'; b100.textContent = '1–100';
    const b500 = document.createElement('button'); b500.type = 'button'; b500.className = 'vg-btn'; b500.textContent = '1–500';
    const bNew = document.createElement('button'); bNew.type = 'button'; bNew.className = 'vg-btn primary'; bNew.textContent = 'Số mới';
    row.append(b50, b100, b500, bNew);

    const info = document.createElement('div'); info.style.cssText = 'font-size:12.5px;color:#d6d0e6';
    const meter = document.createElement('div'); meter.className = 'vg-meter';
    const fill = document.createElement('div'); fill.className = 'vg-meter-fill'; fill.style.width = '10%';
    meter.appendChild(fill);

    const inp = document.createElement('input'); inp.type = 'number'; inp.className = 'vg-input'; inp.placeholder = 'Nhập số bạn đoán...'; inp.style.marginBottom = '8px';
    const go = document.createElement('button'); go.type = 'button'; go.className = 'vg-btn primary'; go.textContent = 'Đoán!'; go.style.width = '100%';
    const logEl = document.createElement('div'); logEl.className = 'vg-guess-log';

    function start(m) {
      maxN = m;
      secret = Math.floor(Math.random() * maxN) + 1;
      triesLeft = m === 50 ? 6 : (m === 100 ? 7 : 9);
      logs = []; over = false;
      b50.classList.toggle('active', m === 50);
      b100.classList.toggle('active', m === 100);
      b500.classList.toggle('active', m === 500);
      fill.style.width = '8%';
      info.textContent = `Khoảng 1–${maxN} · Còn ${triesLeft} lượt đoán.`;
      logEl.innerHTML = ''; inp.value = ''; inp.focus();
    }

    function submit() {
      if (over) return;
      const n = parseInt(inp.value, 10);
      if (!Number.isFinite(n) || n < 1 || n > maxN) return react('confused', `Nhập số từ 1 đến ${maxN} nhé!`);
      triesLeft--;
      const diff = Math.abs(n - secret);
      const heat = Math.max(8, Math.round((1 - diff / maxN) * 100));
      fill.style.width = heat + '%';
      const arrow = n < secret ? '↑' : (n > secret ? '↓' : '✓');
      const pill = document.createElement('span'); pill.className = 'vg-guess-pill'; pill.textContent = `${n} ${arrow}`;
      logEl.appendChild(pill);
      if (n === secret) {
        over = true;
        recordResult('win', maxN === 500 ? 30 : 15);
        react('laugh', `Trúng phóc số ${secret} luôn!! Bạn đọc suy nghĩ mình hả?`);
        info.textContent = `🎉 Chính xác! Số bí mật là ${secret}.`;
      } else if (triesLeft <= 0) {
        over = true;
        recordResult('lose', 0);
        react('proud', `Hết lượt rồi~ Số bí mật là ${secret} nha!`);
        info.textContent = `Hết lượt! Đáp án là ${secret}.`;
      } else {
        const hint = n < secret ? 'lớn hơn' : 'nhỏ hơn';
        const temp = diff <= Math.ceil(maxN * 0.06) ? '🔥 Sát rồi đó!' : (diff <= Math.ceil(maxN * 0.18) ? '🌡 Khá gần!' : '❄️ Hơi xa!');
        react(diff <= maxN * 0.1 ? 'surprised' : 'confused', `${temp} Số bí mật ${hint} ${n}.`);
        info.textContent = `Khoảng 1–${maxN} · Còn ${triesLeft} lượt đoán.`;
      }
      inp.value = ''; inp.focus();
    }

    b50.onclick = () => start(50);
    b100.onclick = () => start(100);
    b500.onclick = () => start(500);
    bNew.onclick = () => { react('fun', 'Đổi sang số bí mật mới rồi nè!'); start(maxN); };
    go.onclick = submit;
    inp.onkeydown = e => { if (e.key === 'Enter') submit(); };

    bodyEl.append(row, info, meter, inp, go, logEl);
    start(100);
  }

  /* ===================== 7. XÁO CHỮ TIẾNG VIỆT ===================== */
  const WORDS = [
    { w: 'CHOCOCHAT', h: 'Tên ứng dụng chat bạn đang dùng!' },
    { w: 'CÀ PHÊ', h: 'Đồ uống buổi sáng cho tỉnh táo.' },
    { w: 'MẶT TRĂNG', h: 'Chiếu sáng trên bầu trời đêm.' },
    { w: 'TRÀ SỮA', h: 'Món uống quốc dân có trân châu.' },
    { w: 'CẦU VỒNG', h: 'Hiện ra sau cơn mưa, có 7 sắc.' },
    { w: 'THƯ VIỆN', h: 'Nơi có rất nhiều sách để đọc.' },
    { w: 'BẦU TRỜI', h: 'Màu xanh ban ngày, nhiều sao ban đêm.' },
    { w: 'NHẠC CỤ', h: 'Ví dụ: đàn guitar, piano, violin.' },
    { w: 'ĐÈN LỒNG', h: 'Vật trang trí quen thuộc dịp Trung thu.' },
    { w: 'BÁNH MÌ', h: 'Món ăn sáng nổi tiếng của Việt Nam.' },
    { w: 'GIẤC MƠ', h: 'Thứ bạn thấy khi đang ngủ.' },
    { w: 'CON MÈO', h: 'Thú cưng thích kêu meo meo.' }
  ];

  function scrambleText(str) {
    const clean = str.replace(/\s+/g, '').split('');
    for (let i = clean.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [clean[i], clean[j]] = [clean[j], clean[i]];
    }
    return clean.join(' ');
  }

  function renderScramble() {
    let idx = Math.floor(Math.random() * WORDS.length);
    makeReplyBox('fun', 'Sắp xếp lại các chữ cái để tìm từ gốc tiếng Việt nhé!');

    const box = document.createElement('div'); box.className = 'vg-quiz-box';
    const wEl = document.createElement('div'); wEl.className = 'vg-scramble-word';
    const hintEl = document.createElement('div'); hintEl.className = 'vg-hint'; hintEl.hidden = true;
    box.append(wEl, hintEl);

    const inp = document.createElement('input'); inp.className = 'vg-input'; inp.placeholder = 'Gõ từ đúng...'; inp.style.marginBottom = '8px';
    const row = document.createElement('div'); row.className = 'vg-row';
    const bCheck = document.createElement('button'); bCheck.type = 'button'; bCheck.className = 'vg-btn primary'; bCheck.textContent = 'Kiểm tra';
    const bHint = document.createElement('button'); bHint.type = 'button'; bHint.className = 'vg-btn'; bHint.textContent = '💡 Gợi ý';
    const bSkip = document.createElement('button'); bSkip.type = 'button'; bSkip.className = 'vg-btn'; bSkip.textContent = 'Từ khác →';
    row.append(bCheck, bHint, bSkip);

    const show = () => {
      const item = WORDS[idx];
      wEl.textContent = scrambleText(item.w);
      hintEl.textContent = `💡 Gợi ý: ${item.h}`;
      hintEl.hidden = true;
      inp.value = ''; inp.focus();
    };
    const next = () => { idx = (idx + 1) % WORDS.length; show(); };
    const check = () => {
      const item = WORDS[idx];
      if (!inp.value.trim()) return;
      if (normVi(inp.value).replace(/\s+/g, '') === normVi(item.w).replace(/\s+/g, '')) {
        recordResult('win', 15);
        react('joy', `Đúng rồi! Từ gốc là "${item.w}"! (+15đ)`);
        setTimeout(next, 900);
      } else {
        react('confused', 'Chưa khớp đâu~ Thử đảo lại các chữ cái nhé!');
      }
    };
    bCheck.onclick = check;
    inp.onkeydown = e => { if (e.key === 'Enter') check(); };
    bHint.onclick = () => { hintEl.hidden = false; react('wink', 'Gợi ý nhỏ cho bạn nè!'); };
    bSkip.onclick = () => { react('neutral', `Từ đó là "${WORDS[idx].w}"! Qua từ mới nha.`); next(); };

    bodyEl.append(box, inp, row);
    show();
  }
})();
