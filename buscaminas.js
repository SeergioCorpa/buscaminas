let rows = 9, cols = 9, mines = 10;
let board = [];
let started = false, timerInterval = null, seconds = 0;
let cellsRevealed = 0, flagsUsed = 0, totalSafe = 0;

const boardEl = document.getElementById('board');
const rowsEl = document.getElementById('rows');
const colsEl = document.getElementById('cols');
const minesEl = document.getElementById('mines');
const startBtn = document.getElementById('startBtn');
const resetBtn = document.getElementById('resetBtn');
const minesLeftEl = document.getElementById('minesLeft');
const timerEl = document.getElementById('timer');
const messageEl = document.getElementById('message');

function setStatus(text) {
  messageEl.textContent = 'Estado: ' + text;
}

function startGame() {
  rows = clamp(parseInt(rowsEl.value) || 9, 5, 30);
  cols = clamp(parseInt(colsEl.value) || 9, 5, 30);
  mines = clamp(parseInt(minesEl.value) || 10, 1, Math.max(1, rows * cols - 1));
  totalSafe = rows * cols - mines;

  clearInterval(timerInterval);
  seconds = 0;
  timerEl.textContent = 'Tiempo: 0s';
  started = true;
  cellsRevealed = 0;
  flagsUsed = 0;
  board = [];

  for (let r = 0; r < rows; r++) {
    board[r] = [];
    for (let c = 0; c < cols; c++) {
      board[r][c] = { mine: false, adjacent: 0, revealed: false, flagged: false, el: null, r, c };
    }
  }

  let placed = 0;
  while (placed < mines) {
    const r = Math.floor(Math.random() * rows);
    const c = Math.floor(Math.random() * cols);
    if (!board[r][c].mine) {
      board[r][c].mine = true;
      placed++;
    }
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (board[r][c].mine) continue;
      let count = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr, nc = c + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && board[nr][nc].mine) count++;
        }
      }
      board[r][c].adjacent = count;
    }
  }

  renderBoard();
  minesLeftEl.textContent = 'Minas: ' + (mines - flagsUsed);
  setStatus('Jugando');

  let safeCell;
  do {
    const r = Math.floor(Math.random() * rows);
    const c = Math.floor(Math.random() * cols);
    safeCell = board[r][c];
  } while (safeCell.mine);
  revealCell(safeCell.r, safeCell.c);

  timerInterval = setInterval(() => {
    seconds++;
    timerEl.textContent = 'Tiempo: ' + seconds + 's';
  }, 1000);
}

function renderBoard() {
  boardEl.innerHTML = '';
  boardEl.style.gridTemplateColumns = `repeat(${cols}, auto)`;
  boardEl.style.gap = '6px';

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = board[r][c];
      const el = document.createElement('div');
      el.className = 'cell';
      el.dataset.r = r;
      el.dataset.c = c;
      el.setAttribute('role', 'button');
      el.tabIndex = 0;
      el.textContent = '';

      el.addEventListener('click', onCellClick);
      el.addEventListener('contextmenu', onCellRightClick);
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onCellClick(e);
        }
        if (e.key === 'F' || (e.ctrlKey && e.key === 'f')) {
          e.preventDefault();
          toggleFlag(cell);
        }
      });

      boardEl.appendChild(el);
      cell.el = el;
    }
  }
}

function onCellClick(e) {
  const r = parseInt(e.currentTarget.dataset.r, 10);
  const c = parseInt(e.currentTarget.dataset.c, 10);
  const cell = board[r][c];
  if (!started || cell.revealed || cell.flagged) return;
  revealCell(r, c);
  checkWin();
}

function onCellRightClick(e) {
  e.preventDefault();
  const r = parseInt(e.currentTarget.dataset.r, 10);
  const c = parseInt(e.currentTarget.dataset.c, 10);
  const cell = board[r][c];
  if (cell.revealed) return;
  toggleFlag(cell);
  minesLeftEl.textContent = 'Minas: ' + (mines - flagsUsed);
  checkWin();
}

function toggleFlag(cell) {
  if (cell.revealed) return;
  cell.flagged = !cell.flagged;
  cell.el.classList.toggle('flag', cell.flagged);
  cell.el.textContent = cell.flagged ? '🚩' : '';
  flagsUsed += cell.flagged ? 1 : -1;
  if (flagsUsed < 0) flagsUsed = 0;
}

function revealCell(r, c) {
  const cell = board[r][c];
  if (cell.revealed || cell.flagged) return;
  cell.revealed = true;
  cell.el.classList.add('revealed');

  if (cell.mine) {
    cell.el.classList.add('mine');
    cell.el.textContent = '💣';
    revealAllMines();
    gameOver(false);
    return;
  }

  cellsRevealed++;
  if (cell.adjacent > 0) {
    cell.el.textContent = cell.adjacent;
    cell.el.classList.add('number-' + cell.adjacent);
  } else {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) revealCell(nr, nc);
      }
    }
  }
}

function revealAllMines() {
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = board[r][c];
      if (cell.mine && !cell.revealed) {
        cell.revealed = true;
        cell.el.classList.add('revealed', 'mine');
        cell.el.textContent = '💣';
      }
    }
  }
}

function gameOver(won) {
  started = false;
  clearInterval(timerInterval);
  setStatus(won ? '¡Has ganado! 🎉' : 'Has perdido.');
}

function checkWin() {
  if (cellsRevealed === totalSafe) {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = board[r][c];
        if (cell.mine) {
          cell.el.textContent = '🚩';
          cell.el.classList.add('flag');
        }
      }
    }
    gameOver(true);
  }
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

startBtn.addEventListener('click', startGame);
resetBtn.addEventListener('click', () => {
  if (!started) {
    boardEl.innerHTML = '';
    setStatus('—');
    minesLeftEl.textContent = 'Minas: 0';
    timerEl.textContent = 'Tiempo: 0s';
    return;
  }
  startGame();
});

boardEl.addEventListener('contextmenu', (e) => e.preventDefault());

window.addEventListener('load', () => {
  function adjustMaxMines() {
    const max = Math.max(1, parseInt(rowsEl.value || 9) * parseInt(colsEl.value || 9) - 1);
    minesEl.max = max;
    if (parseInt(minesEl.value) > max) minesEl.value = Math.min(10, max);
  }
  rowsEl.addEventListener('change', adjustMaxMines);
  colsEl.addEventListener('change', adjustMaxMines);
  adjustMaxMines();
  startGame();
});
