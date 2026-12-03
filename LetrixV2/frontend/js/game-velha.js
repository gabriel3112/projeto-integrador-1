/**
 * LETRIX – Lógica do Jogo da Velha Estratégico
 *
 * Modos: 3x3 Fácil, 3x3 Médio (tático), 3x3 Mestre (Minimax) e 4x4 Estratégico (3 em linha com pedras de bloqueio).
 * Suporta partidas contra o Robô Letrix ou 2 Jogadores no mesmo dispositivo.
 */

const VELHA_LEVELS = [
  { name: '⭐ 3×3 Fácil',           size: 3, winLen: 3, stones: 0, aiLevel: 'easy' },
  { name: '⭐⭐ 3×3 Médio',          size: 3, winLen: 3, stones: 0, aiLevel: 'medium' },
  { name: '⭐⭐⭐ 3×3 Mestre',        size: 3, winLen: 3, stones: 0, aiLevel: 'minimax' },
  { name: '⭐⭐⭐⭐ 4×4 Estratégico',  size: 4, winLen: 3, stones: 2, aiLevel: 'strategic4' }
];

let currentVelhaLv = 0;
let vsMode = 'ai'; // 'ai' ou 'pvp'
let board = [];
let winLines = [];
let currentTurn = 'X';
let roundOver = false;
let aiThinking = false;
let wins = 0;
let draws = 0;
let losses = 0;
let elapsedSec = 0;
let timerHandle = null;

/**
 * Gera todas as linhas vencedoras de tamanho `winLen` para um tabuleiro `size x size`
 */
function buildWinLines(size, winLen) {
  const lines = [];
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      for (const [dr, dc] of dirs) {
        const endR = r + dr * (winLen - 1);
        const endC = c + dc * (winLen - 1);
        if (endR >= 0 && endR < size && endC >= 0 && endC < size) {
          const line = [];
          for (let k = 0; k < winLen; k++) {
            line.push((r + dr * k) * size + (c + dc * k));
          }
          lines.push(line);
        }
      }
    }
  }
  return lines;
}

function initVelha() {
  const lv = VELHA_LEVELS[currentVelhaLv] || VELHA_LEVELS[0];
  clearInterval(timerHandle);
  document.getElementById('overlay').classList.remove('show');

  board = new Array(lv.size * lv.size).fill('');
  winLines = buildWinLines(lv.size, lv.winLen);

  // No modo 4x4 Estratégico, posiciona pedras neutras (bloqueios táticos)
  if (lv.stones > 0) {
    const indices = [...Array(board.length).keys()].sort(() => Math.random() - 0.5);
    for (let i = 0; i < lv.stones; i++) {
      board[indices[i]] = 'STONE';
    }
  }

  currentTurn = 'X';
  roundOver = false;
  aiThinking = false;
  elapsedSec = 0;

  document.getElementById('timer-val').textContent = '0';
  document.getElementById('p2-label').textContent = vsMode === 'ai' ? '🤖 Robô' : '⭕ Jogador 2';

  const instrEl = document.getElementById('velha-instruction');
  if (instrEl) {
    instrEl.innerHTML = lv.stones > 0
      ? `Tabuleiro 4×4 com pedras de bloqueio (🪨)! Forme <strong>3 em linha</strong> para vencer!`
      : `Forme <strong>3 em linha</strong> antes do oponente e treine sua antecipação!`;
  }

  updateTurnBanner();
  renderBoard();

  timerHandle = setInterval(() => {
    elapsedSec++;
    document.getElementById('timer-val').textContent = elapsedSec;
  }, 1000);
}

function updateTurnBanner() {
  const el = document.getElementById('turn-pill');
  if (!el) return;
  if (vsMode === 'ai') {
    el.textContent = currentTurn === 'X' ? 'Sua vez: ❌' : 'Robô Letrix pensando: ⭕...';
  } else {
    el.textContent = currentTurn === 'X' ? 'Vez do Jogador 1: ❌' : 'Vez do Jogador 2: ⭕';
  }
}

function renderBoard(winningCombo = null) {
  const lv = VELHA_LEVELS[currentVelhaLv];
  const grid = document.getElementById('velha-grid');
  grid.className = `velha-grid size-${lv.size}`;
  grid.innerHTML = '';

  board.forEach((val, idx) => {
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'v-cell';
    cell.setAttribute('aria-label', `Casa ${idx + 1}`);

    if (val === 'X') {
      cell.textContent = '❌';
    } else if (val === 'O') {
      cell.textContent = '⭕';
    } else if (val === 'STONE') {
      cell.textContent = '🪨';
      cell.classList.add('stone');
    }

    if (winningCombo && winningCombo.includes(idx)) {
      cell.classList.add('win-cell');
    }

    if (val !== '' || roundOver || aiThinking) {
      cell.disabled = true;
    }

    cell.addEventListener('click', () => handleCellClick(idx));
    grid.appendChild(cell);
  });
}

function checkWinner(state) {
  for (const line of winLines) {
    const first = state[line[0]];
    if (first !== 'X' && first !== 'O') continue;
    if (line.every(pos => state[pos] === first)) {
      return { winner: first, line };
    }
  }
  if (state.every(cell => cell !== '')) {
    return { winner: 'DRAW', line: null };
  }
  return null;
}

function handleCellClick(idx) {
  if (roundOver || aiThinking || board[idx] !== '') return;

  board[idx] = currentTurn;
  const result = checkWinner(board);

  if (result) {
    finishRound(result);
    return;
  }

  currentTurn = currentTurn === 'X' ? 'O' : 'X';
  updateTurnBanner();
  renderBoard();

  if (vsMode === 'ai' && currentTurn === 'O') {
    aiThinking = true;
    renderBoard();
    setTimeout(() => {
      const moveIdx = chooseAiMove();
      aiThinking = false;
      if (moveIdx !== -1 && !roundOver) {
        board[moveIdx] = 'O';
        const aiResult = checkWinner(board);
        if (aiResult) {
          finishRound(aiResult);
          return;
        }
        currentTurn = 'X';
        updateTurnBanner();
        renderBoard();
      }
    }, 360);
  }
}

function getEmptyIndices(state) {
  const res = [];
  for (let i = 0; i < state.length; i++) {
    if (state[i] === '') res.push(i);
  }
  return res;
}

function findImmediateWinningMove(state, player) {
  for (const idx of getEmptyIndices(state)) {
    state[idx] = player;
    const res = checkWinner(state);
    state[idx] = '';
    if (res && res.winner === player) return idx;
  }
  return -1;
}

function chooseAiMove() {
  const lv = VELHA_LEVELS[currentVelhaLv];
  const empty = getEmptyIndices(board);
  if (empty.length === 0) return -1;

  // Fácil: 35% chance de bloquear, senão aleatório
  if (lv.aiLevel === 'easy') {
    if (Math.random() < 0.35) {
      const block = findImmediateWinningMove(board, 'X');
      if (block !== -1) return block;
    }
    return empty[Math.floor(Math.random() * empty.length)];
  }

  // Médio: vence se puder, bloqueia se precisar, senão prioriza centro
  if (lv.aiLevel === 'medium') {
    const winNow = findImmediateWinningMove(board, 'O');
    if (winNow !== -1) return winNow;
    const blockNow = findImmediateWinningMove(board, 'X');
    if (blockNow !== -1) return blockNow;
    if (board[4] === '') return 4;
    return empty[Math.floor(Math.random() * empty.length)];
  }

  // Mestre 3x3: Minimax completo
  if (lv.aiLevel === 'minimax') {
    let bestScore = -Infinity;
    let bestMove = empty[0];
    for (const idx of empty) {
      board[idx] = 'O';
      const score = minimax(board, 0, false);
      board[idx] = '';
      if (score > bestScore) {
        bestScore = score;
        bestMove = idx;
      }
    }
    return bestMove;
  }

  // Estratégico 4x4: vence -> bloqueia -> heurística de linhas abertas e centro
  const win4 = findImmediateWinningMove(board, 'O');
  if (win4 !== -1) return win4;
  const block4 = findImmediateWinningMove(board, 'X');
  if (block4 !== -1) return block4;

  let bestScore = -Infinity;
  let bestMove = empty[0];
  for (const idx of empty) {
    let score = 0;
    // Bônus para casas centrais do 4x4 (5, 6, 9, 10)
    if ([5, 6, 9, 10].includes(idx)) score += 3;
    board[idx] = 'O';
    for (const line of winLines) {
      if (!line.includes(idx)) continue;
      const vals = line.map(p => board[p]);
      if (vals.includes('STONE') || vals.includes('X')) continue;
      const oCount = vals.filter(v => v === 'O').length;
      score += oCount * 4;
    }
    board[idx] = '';
    if (score > bestScore) {
      bestScore = score;
      bestMove = idx;
    }
  }
  return bestMove;
}

function minimax(state, depth, isMaximizing) {
  const res = checkWinner(state);
  if (res) {
    if (res.winner === 'O') return 10 - depth;
    if (res.winner === 'X') return depth - 10;
    return 0;
  }

  const empty = getEmptyIndices(state);
  if (isMaximizing) {
    let best = -Infinity;
    for (const idx of empty) {
      state[idx] = 'O';
      best = Math.max(best, minimax(state, depth + 1, false));
      state[idx] = '';
    }
    return best;
  } else {
    let best = Infinity;
    for (const idx of empty) {
      state[idx] = 'X';
      best = Math.min(best, minimax(state, depth + 1, true));
      state[idx] = '';
    }
    return best;
  }
}

function finishRound(result) {
  roundOver = true;
  clearInterval(timerHandle);
  renderBoard(result.line);

  const lv = VELHA_LEVELS[currentVelhaLv];
  let outcomeKey = 'draw';
  let resultLabel = 'Empate';
  let points = 50;

  if (result.winner === 'X') {
    wins++;
    outcomeKey = 'win';
    resultLabel = 'Vitória';
    points = 100;
  } else if (result.winner === 'O') {
    losses++;
    outcomeKey = 'loss';
    resultLabel = vsMode === 'ai' ? 'Derrota' : 'Vitória Jogador 2';
    points = 20;
  } else {
    draws++;
  }

  document.getElementById('wins-val').textContent = wins;
  document.getElementById('draws-val').textContent = draws;
  document.getElementById('losses-val').textContent = losses;

  const patientName = localStorage.getItem('letrix_user') || 'Convidado';
  if (typeof trackVelhaAttempt === 'function') {
    trackVelhaAttempt(outcomeKey, lv.name, elapsedSec);
  }
  if (typeof salvarPartida === 'function') {
    salvarPartida({
      user: patientName,
      jogo: 'Letrix Velha',
      resultado: resultLabel,
      pontos: points,
      tempo: elapsedSec,
      acertos: outcomeKey === 'win' ? 1 : 0,
      erros: outcomeKey === 'loss' ? 1 : 0,
      empates: outcomeKey === 'draw' ? 1 : 0,
      dicas: 0,
      detalhes: `${lv.name} (${vsMode === 'ai' ? 'vs Robô' : '2 Jogadores'})`
    });
  } else if (typeof salvarResultadoAPI === 'function') {
    salvarResultadoAPI(patientName, 'Letrix Velha', points, elapsedSec);
  }

  setTimeout(() => {
    if (result.winner === 'X' || (vsMode === 'pvp' && result.winner === 'O')) {
      launchConfetti();
    }
    showEndOverlay(result.winner, lv);
  }, 420);
}

function showEndOverlay(winner, lv) {
  const emojiEl = document.getElementById('ov-emoji');
  const titleEl = document.getElementById('ov-title');
  const subEl = document.getElementById('ov-sub');
  const statusEl = document.getElementById('ov-status');
  const btn = document.getElementById('btn-next');

  if (winner === 'X') {
    emojiEl.textContent = '🏆';
    titleEl.textContent = vsMode === 'ai' ? 'Você Venceu!' : 'Jogador 1 (❌) Venceu!';
    subEl.textContent = `Excelente leitura estratégica em ${lv.name}!`;
    statusEl.className = 'overlay-status ok';
    btn.className = 'btn-next ok';
  } else if (winner === 'O') {
    emojiEl.textContent = vsMode === 'ai' ? '🤖' : '🎉';
    titleEl.textContent = vsMode === 'ai' ? 'O Robô Venceu!' : 'Jogador 2 (⭕) Venceu!';
    subEl.textContent = vsMode === 'ai'
      ? 'Observe os cantos e tente bloquear antes da próxima!'
      : `Parabéns pela estratégia em ${lv.name}!`;
    statusEl.className = vsMode === 'ai' ? 'overlay-status fail' : 'overlay-status ok';
    btn.className = vsMode === 'ai' ? 'btn-next fail' : 'btn-next ok';
  } else {
    emojiEl.textContent = '🤝';
    titleEl.textContent = 'Deu Velha (Empate)!';
    subEl.textContent = 'Equilíbrio total na defesa e no ataque!';
    statusEl.className = 'overlay-status draw';
    btn.className = 'btn-next fail';
  }

  statusEl.textContent = `Tempo: ${elapsedSec}s`;
  btn.textContent = '🔄 Jogar Outra Rodada';
  btn.onclick = () => initVelha();
  document.getElementById('overlay').classList.add('show');
}

function launchConfetti() {
  const wrap = document.getElementById('confetti-wrap');
  if (!wrap) return;
  wrap.innerHTML = '';
  const colors = ['#FF6B6B', '#55EFC4', '#FDCB6E', '#A29BFE', '#74B9FF', '#FD79A8'];
  for (let i = 0; i < 40; i++) {
    const c = document.createElement('div');
    c.className = 'conf';
    c.style.left = Math.random() * 100 + '%';
    c.style.background = colors[Math.floor(Math.random() * colors.length)];
    c.style.width = (7 + Math.random() * 7) + 'px';
    c.style.height = (9 + Math.random() * 9) + 'px';
    c.style.animationDelay = (Math.random() * 0.5) + 's';
    wrap.appendChild(c);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.lv-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.lv-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      currentVelhaLv = parseInt(chip.dataset.lv, 10) || 0;
      initVelha();
    });
  });

  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      vsMode = btn.dataset.mode;
      initVelha();
    });
  });

  document.getElementById('btn-restart').addEventListener('click', initVelha);
  initVelha();
});
