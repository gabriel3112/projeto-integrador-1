/**
 * LETRIX – Lógica do Jogo Sudoku Infantil
 *
 * Gera tabuleiros válidos e de solução única (4x4 com figuras, 4x4 números e 6x6 números),
 * verifica conflitos por linha/coluna/sub-bloco, oferece dicas e registra estatísticas.
 */

const EMOJI_THEMES = [
  ['🐶', '🐱', '🐰', '🦊'],
  ['🍎', '🍌', '🍇', '🍓'],
  ['☀️', '🌙', '⭐', '☁️'],
  ['🚗', '🚀', '⛵', '🚲']
];

const SUDOKU_LEVELS = [
  { name: '⭐ 4×4 Figuras',    size: 4, boxR: 2, boxC: 2, clues: 10, mode: 'emoji' },
  { name: '⭐⭐ 4×4 Números',   size: 4, boxR: 2, boxC: 2, clues: 8,  mode: 'number' },
  { name: '⭐⭐⭐ 6×6 Fácil',   size: 6, boxR: 2, boxC: 3, clues: 20, mode: 'number' },
  { name: '⭐⭐⭐⭐ 6×6 Desafio', size: 6, boxR: 2, boxC: 3, clues: 15, mode: 'number' }
];

let currentSudokuLv = 0;
let solutionBoard = [];
let puzzleBoard = [];
let userBoard = [];
let fixedMask = [];
let hintedMask = [];
let symbols = [];
let selectedCell = null; // { r, c }
let mistakes = 0;
let hintsLeft = 3;
let elapsedSec = 0;
let timerHandle = null;
let gameWon = false;

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Gera uma grade Sudoku completa válida via padrão de deslocamento + permutações válidas
 */
function generateFullBoard(size, boxR, boxC) {
  // Padrão base válido para qualquer grid size = boxR * boxC
  const pattern = (r, c) => (boxC * (r % boxR) + Math.floor(r / boxR) + c) % size;

  const rBase = [...Array(boxR).keys()];
  const bandBase = [...Array(size / boxR).keys()];
  const cBase = [...Array(boxC).keys()];
  const stackBase = [...Array(size / boxC).keys()];

  const rows = [];
  shuffleArray(bandBase).forEach(b => {
    shuffleArray(rBase).forEach(r => rows.push(b * boxR + r));
  });

  const cols = [];
  shuffleArray(stackBase).forEach(s => {
    shuffleArray(cBase).forEach(c => cols.push(s * boxC + c));
  });

  const nums = shuffleArray([...Array(size).keys()]);

  const board = [];
  for (let r = 0; r < size; r++) {
    const row = [];
    for (let c = 0; c < size; c++) {
      row.push(nums[pattern(rows[r], cols[c])]);
    }
    board.push(row);
  }
  return board;
}

/**
 * Verifica se é válido inserir `val` na posição (r, c) do tabuleiro parcial
 */
function isPlacementValid(board, size, boxR, boxC, r, c, val) {
  for (let i = 0; i < size; i++) {
    if (i !== c && board[r][i] === val) return false;
    if (i !== r && board[i][c] === val) return false;
  }
  const br = Math.floor(r / boxR) * boxR;
  const bc = Math.floor(c / boxC) * boxC;
  for (let rr = br; rr < br + boxR; rr++) {
    for (let cc = bc; cc < bc + boxC; cc++) {
      if ((rr !== r || cc !== c) && board[rr][cc] === val) return false;
    }
  }
  return true;
}

/**
 * Conta soluções até `limit` para garantir tabuleiro com solução única
 */
function countSolutions(board, size, boxR, boxC, limit = 2) {
  let emptyPos = null;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (board[r][c] === -1) {
        emptyPos = [r, c];
        break;
      }
    }
    if (emptyPos) break;
  }
  if (!emptyPos) return 1;

  const [r, c] = emptyPos;
  let total = 0;
  for (let val = 0; val < size; val++) {
    if (isPlacementValid(board, size, boxR, boxC, r, c, val)) {
      board[r][c] = val;
      total += countSolutions(board, size, boxR, boxC, limit);
      board[r][c] = -1;
      if (total >= limit) return total;
    }
  }
  return total;
}

/**
 * Cria o puzzle removendo células preservando solução única
 */
function createUniquePuzzle(fullBoard, size, boxR, boxC, targetClues) {
  const puzzle = fullBoard.map(row => [...row]);
  const positions = shuffleArray(
    Array.from({ length: size * size }, (_, idx) => [Math.floor(idx / size), idx % size])
  );

  let remaining = size * size;
  for (const [r, c] of positions) {
    if (remaining <= targetClues) break;
    const backup = puzzle[r][c];
    puzzle[r][c] = -1;

    const testCopy = puzzle.map(row => [...row]);
    if (countSolutions(testCopy, size, boxR, boxC, 2) !== 1) {
      puzzle[r][c] = backup;
    } else {
      remaining--;
    }
  }
  return puzzle;
}

/**
 * Inicia ou reinicia uma partida de Sudoku
 */
function initSudoku() {
  const lv = SUDOKU_LEVELS[currentSudokuLv] || SUDOKU_LEVELS[0];
  clearInterval(timerHandle);
  document.getElementById('overlay').classList.remove('show');

  gameWon = false;
  mistakes = 0;
  hintsLeft = 3;
  elapsedSec = 0;
  selectedCell = null;

  if (lv.mode === 'emoji') {
    symbols = [...EMOJI_THEMES[Math.floor(Math.random() * EMOJI_THEMES.length)]];
  } else {
    symbols = Array.from({ length: lv.size }, (_, i) => String(i + 1));
  }

  solutionBoard = generateFullBoard(lv.size, lv.boxR, lv.boxC);
  puzzleBoard = createUniquePuzzle(solutionBoard, lv.size, lv.boxR, lv.boxC, lv.clues);
  userBoard = puzzleBoard.map(row => [...row]);
  fixedMask = puzzleBoard.map(row => row.map(v => v !== -1));
  hintedMask = puzzleBoard.map(row => row.map(() => false));

  const instrEl = document.getElementById('sudoku-instruction');
  if (instrEl) {
    instrEl.innerHTML = lv.mode === 'emoji'
      ? `Complete cada <strong>linha</strong>, <strong>coluna</strong> e <strong>bloco 2×2</strong> sem repetir figuras!`
      : `Complete cada <strong>linha</strong>, <strong>coluna</strong> e <strong>bloco ${lv.boxR}×${lv.boxC}</strong> com números de <strong>1 a ${lv.size}</strong> sem repetir!`;
  }

  updateStatsStrip();
  renderBoard();
  renderPalette();

  timerHandle = setInterval(() => {
    elapsedSec++;
    document.getElementById('timer-val').textContent = elapsedSec;
  }, 1000);
}

function updateStatsStrip() {
  document.getElementById('timer-val').textContent = elapsedSec;
  document.getElementById('errors-val').textContent = mistakes;
  document.getElementById('hints-val').textContent = hintsLeft;
  document.getElementById('hint-btn-count').textContent = hintsLeft;
  document.getElementById('btn-hint').disabled = hintsLeft <= 0 || gameWon;
}

function renderBoard() {
  const lv = SUDOKU_LEVELS[currentSudokuLv];
  const gridEl = document.getElementById('sudoku-grid');
  gridEl.className = `sudoku-grid size-${lv.size}`;
  gridEl.innerHTML = '';

  const selVal = selectedCell ? userBoard[selectedCell.r][selectedCell.c] : -1;

  for (let r = 0; r < lv.size; r++) {
    for (let c = 0; c < lv.size; c++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cell';
      btn.setAttribute('aria-label', `Linha ${r + 1}, Coluna ${c + 1}`);

      if ((c + 1) % lv.boxC === 0 && c < lv.size - 1) btn.classList.add('box-right');
      if ((r + 1) % lv.boxR === 0 && r < lv.size - 1) btn.classList.add('box-bottom');

      const val = userBoard[r][c];
      btn.textContent = val !== -1 ? symbols[val] : '';

      if (fixedMask[r][c]) btn.classList.add('fixed');
      if (hintedMask[r][c]) btn.classList.add('hinted');

      if (selectedCell) {
        const sameBox =
          Math.floor(r / lv.boxR) === Math.floor(selectedCell.r / lv.boxR) &&
          Math.floor(c / lv.boxC) === Math.floor(selectedCell.c / lv.boxC);
        if (r === selectedCell.r && c === selectedCell.c) {
          btn.classList.add('selected');
        } else if (r === selectedCell.r || c === selectedCell.c || sameBox) {
          btn.classList.add('peer-highlight');
        }
        if (selVal !== -1 && val === selVal) {
          btn.classList.add('same-value');
        }
      }

      if (val !== -1 && !isPlacementValid(userBoard, lv.size, lv.boxR, lv.boxC, r, c, val)) {
        btn.classList.add('conflict');
      }

      btn.addEventListener('click', () => {
        if (gameWon) return;
        selectedCell = { r, c };
        renderBoard();
      });

      gridEl.appendChild(btn);
    }
  }
}

function renderPalette() {
  const lv = SUDOKU_LEVELS[currentSudokuLv];
  const paletteEl = document.getElementById('palette');
  paletteEl.innerHTML = '';

  const counts = new Array(lv.size).fill(0);
  for (let r = 0; r < lv.size; r++) {
    for (let c = 0; c < lv.size; c++) {
      const v = userBoard[r][c];
      if (v !== -1) counts[v]++;
    }
  }

  symbols.forEach((sym, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pal-btn' + (counts[idx] >= lv.size ? ' completed' : '');
    btn.textContent = sym;
    btn.addEventListener('click', () => placeValue(idx));
    paletteEl.appendChild(btn);
  });
}

function placeValue(valIdx) {
  if (gameWon || !selectedCell) return;
  const { r, c } = selectedCell;
  if (fixedMask[r][c]) return;

  const lv = SUDOKU_LEVELS[currentSudokuLv];
  userBoard[r][c] = valIdx;

  if (valIdx !== -1 && !isPlacementValid(userBoard, lv.size, lv.boxR, lv.boxC, r, c, valIdx)) {
    mistakes++;
  }

  updateStatsStrip();
  renderBoard();
  renderPalette();
  checkVictory();
}

function giveHint() {
  if (gameWon || hintsLeft <= 0) return;
  const lv = SUDOKU_LEVELS[currentSudokuLv];

  // Prioriza célula selecionada vazia/incorreta; senão busca qualquer vazia
  let target = null;
  if (selectedCell && !fixedMask[selectedCell.r][selectedCell.c] &&
      userBoard[selectedCell.r][selectedCell.c] !== solutionBoard[selectedCell.r][selectedCell.c]) {
    target = selectedCell;
  } else {
    const candidates = [];
    for (let r = 0; r < lv.size; r++) {
      for (let c = 0; c < lv.size; c++) {
        if (!fixedMask[r][c] && userBoard[r][c] !== solutionBoard[r][c]) {
          candidates.push({ r, c });
        }
      }
    }
    if (candidates.length > 0) {
      target = candidates[Math.floor(Math.random() * candidates.length)];
    }
  }

  if (!target) return;
  hintsLeft--;
  userBoard[target.r][target.c] = solutionBoard[target.r][target.c];
  hintedMask[target.r][target.c] = true;
  selectedCell = target;

  updateStatsStrip();
  renderBoard();
  renderPalette();
  checkVictory();
}

function checkVictory() {
  const lv = SUDOKU_LEVELS[currentSudokuLv];
  for (let r = 0; r < lv.size; r++) {
    for (let c = 0; c < lv.size; c++) {
      const val = userBoard[r][c];
      if (val === -1) return;
      if (!isPlacementValid(userBoard, lv.size, lv.boxR, lv.boxC, r, c, val)) return;
    }
  }

  gameWon = true;
  clearInterval(timerHandle);
  updateStatsStrip();

  const hintsUsedCount = 3 - hintsLeft;
  const finalScore = Math.max(100 - mistakes * 10 - hintsUsedCount * 10, 20);
  const patientName = localStorage.getItem('letrix_user') || 'Convidado';
  let fixedCount = 0;
  for (let r = 0; r < lv.size; r++) {
    for (let c = 0; c < lv.size; c++) {
      if (fixedMask[r][c]) fixedCount++;
    }
  }
  const cellsSolvedByUser = Math.max(1, (lv.size * lv.size) - fixedCount - hintsUsedCount);

  if (typeof trackSudokuAttempt === 'function') {
    trackSudokuAttempt(true, mistakes, elapsedSec, lv.name, hintsUsedCount);
  }
  if (typeof salvarPartida === 'function') {
    salvarPartida({
      user: patientName,
      jogo: 'Letrix Sudoku',
      resultado: 'Vitória',
      pontos: finalScore,
      tempo: elapsedSec,
      acertos: cellsSolvedByUser,
      erros: mistakes,
      dicas: hintsUsedCount,
      detalhes: `Nível: ${lv.name} | Erros: ${mistakes} | Dicas usadas: ${hintsUsedCount}`
    });
  } else if (typeof salvarResultadoAPI === 'function') {
    salvarResultadoAPI(patientName, 'Letrix Sudoku', finalScore, elapsedSec);
  }

  setTimeout(() => {
    launchConfetti();
    showWinOverlay(lv);
  }, 350);
}

function showWinOverlay(lv) {
  document.getElementById('ov-emoji').textContent = '🧩';
  document.getElementById('ov-title').textContent = 'Sudoku Resolvido!';
  document.getElementById('ov-sub').textContent = `Você completou ${lv.name} com ${mistakes} erro(s)!`;
  document.getElementById('ov-status').textContent = `Tempo: ${elapsedSec}s`;

  const btn = document.getElementById('btn-next');
  if (currentSudokuLv < SUDOKU_LEVELS.length - 1) {
    btn.textContent = '🚀 Próxima Fase ➜';
    btn.onclick = () => {
      currentSudokuLv++;
      document.querySelectorAll('.lv-chip').forEach((chip, idx) => {
        chip.classList.toggle('active', idx === currentSudokuLv);
      });
      initSudoku();
    };
  } else {
    btn.textContent = '🔄 Jogar Novamente';
    btn.onclick = () => initSudoku();
  }
  document.getElementById('overlay').classList.add('show');
}

function launchConfetti() {
  const wrap = document.getElementById('confetti-wrap');
  if (!wrap) return;
  wrap.innerHTML = '';
  const colors = ['#FF6B6B', '#55EFC4', '#FDCB6E', '#A29BFE', '#74B9FF', '#FD79A8'];
  for (let i = 0; i < 45; i++) {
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
      currentSudokuLv = parseInt(chip.dataset.lv, 10) || 0;
      initSudoku();
    });
  });

  document.getElementById('btn-erase').addEventListener('click', () => placeValue(-1));
  document.getElementById('btn-hint').addEventListener('click', giveHint);
  document.getElementById('btn-new').addEventListener('click', initSudoku);

  document.addEventListener('keydown', e => {
    if (gameWon || !selectedCell) return;
    const lv = SUDOKU_LEVELS[currentSudokuLv];
    if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
      placeValue(-1);
    } else if (/^[1-6]$/.test(e.key)) {
      const idx = parseInt(e.key, 10) - 1;
      if (idx < lv.size) placeValue(idx);
    }
  });

  initSudoku();
});
