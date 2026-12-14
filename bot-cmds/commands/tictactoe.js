export const meta = {
  name: 'tictactoe',
  aliases: ['ttt', 'xo'],
  version: '1.0.0',
  author: 'SIFAT',
  description: 'Play tic-tac-toe against an AI that never loses on easy mode either',
  prefix: 'both',
  category: 'game',
  role: 'normaluser',
  cooldown: 5,
  guide: ['<cell 1-9> — play your move against the AI', 'Board cells are numbered 1-9 left to right.']
};

const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6]
];

export function winnerOf(board) {
  for (const [a, b, c] of LINES) {
    if (board[a] && board[a] === board[b] && board[b] === board[c]) return board[a];
  }
  return board.every(Boolean) ? 'draw' : null;
}

export function minimax(board, isBot, depth = 0) {
  const winner = winnerOf(board);
  if (winner === 'O') return { score: 10 - depth };
  if (winner === 'X') return { score: depth - 10 };
  if (winner === 'draw') return { score: 0 };

  let best = { score: isBot ? -Infinity : Infinity, move: -1 };
  for (let cell = 0; cell < 9; cell += 1) {
    if (board[cell]) continue;
    board[cell] = isBot ? 'O' : 'X';
    const { score } = minimax(board, !isBot, depth + 1);
    board[cell] = null;
    if (isBot ? score > best.score : score < best.score) best = { score, move: cell };
  }
  return best;
}

export function chooseBotMove(board, difficulty = 'hard') {
  const empty = board.map((cell, index) => (cell ? null : index)).filter(Number.isInteger);
  if (difficulty !== 'hard' && Math.random() < 0.35) {
    return empty[Math.floor(Math.random() * empty.length)];
  }
  const working = [...board];
  return minimax(working, true).move;
}

export function renderBoard(board) {
  const rows = [];
  for (let row = 0; row < 3; row += 1) {
    const cells = [];
    for (let col = 0; col < 3; col += 1) {
      const index = row * 3 + col;
      cells.push(board[index] ?? String(index + 1));
    }
    rows.push(cells.join(' | '));
  }
  return `<code>${rows.join('\n')}</code>`;
}

export async function onStart({ msg, args, response }) {
  const pick = parseInt(args[0] ?? '', 10);
  if (!Number.isInteger(pick) || pick < 1 || pick > 9) {
    return response.reply('⚠️ Usage: .tictactoe <cell 1-9>\nCells are numbered 1-9, left to right, top to bottom.');
  }

  const board = Array(9).fill(null);
  board[pick - 1] = 'X';
  let result = winnerOf(board);
  let commentary = '';

  if (!result) {
    const botMove = chooseBotMove(board, 'hard');
    if (Number.isInteger(botMove) && botMove >= 0) {
      board[botMove] = 'O';
      commentary = `🤖 AI plays cell <b>${botMove + 1}</b>.`;
    }
    result = winnerOf(board);
  }

  const lines = ['🎮 <b>Tic-Tac-Toe</b>', '', renderBoard(board)];
  if (result === 'X') lines.push('', '🏆 <b>You win!</b> (Impossible... unless the AI blinked.)');
  else if (result === 'O') lines.push('', `🤖 <b>AI wins.</b> ${commentary}`);
  else if (result === 'draw') lines.push('', '🤝 Draw. The AI respects the effort.');
  else lines.push('', `⏳ ${commentary || 'Your move.'} Reply with another cell number.`);
  lines.push('', 'ℹ️ Full-match mode with move threading arrives in a future update — single-move duels work now.');

  return response.reply(lines.join('\n'), { parse_mode: 'HTML' });
}
