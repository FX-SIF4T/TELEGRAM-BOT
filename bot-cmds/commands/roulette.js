import { creditBalance, debitBalance, getBalance } from '../../core/runtime/storage.js';

export const meta = {
  name: 'roulette',
  aliases: ['rl'],
  version: '1.0.0',
  author: 'SIFAT',
  description: 'European roulette: bet on a color or an exact number',
  prefix: 'both',
  category: 'game',
  role: 'normaluser',
  cooldown: 8,
  guide: [
    '<red/black/green> <amount>',
    '<number 0-36> <amount> — pays 36x',
    'Example: .roulette red 50k'
  ]
};

const RED_NUMBERS = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36
]);

function colorOf(n) {
  if (n === 0) return 'green';
  return RED_NUMBERS.has(n) ? 'red' : 'black';
}

export function parseBetAmount(input, balance) {
  if (typeof input !== 'string' || !input.trim()) return Number.NaN;
  const value = input.trim().toLowerCase();
  if (value === 'all' || value === 'max') return balance;
  const number = Number.parseFloat(value);
  if (!Number.isFinite(number)) return Number.NaN;
  if (value.endsWith('k')) return number * 1000;
  if (value.endsWith('m')) return number * 1000000;
  if (value.endsWith('b')) return number * 1000000000;
  return number;
}

export function settleRoulette(pocket, betChoice) {
  const color = colorOf(pocket);
  const choice = String(betChoice).trim().toLowerCase();
  if (choice === 'green' || choice === '0') {
    return { color, won: color === 'green', multiplier: color === 'green' ? 36 : 0 };
  }
  if (/^\d+$/.test(choice)) {
    const picked = Number(choice);
    if (picked < 0 || picked > 36) return null;
    return { color, won: picked === pocket, multiplier: picked === pocket ? 36 : 0 };
  }
  if (choice === 'red' || choice === 'black') {
    return { color, won: color === choice, multiplier: 2 };
  }
  return null;
}

export function formatMoney(amount) {
  if (Math.abs(amount) >= 1.0e9) return (amount / 1.0e9).toFixed(2) + 'B';
  if (Math.abs(amount) >= 1.0e6) return (amount / 1.0e6).toFixed(2) + 'M';
  if (Math.abs(amount) >= 1.0e3) return (amount / 1.0e3).toFixed(2) + 'K';
  return String(Math.round(amount));
}

export async function onStart({ msg, args, response }) {
  const userId = msg?.from?.id;
  if (!userId) return response.reply('❌ Could not identify your account.');

  const balance = await getBalance(userId);
  const bet = parseBetAmount(args[1] ?? '', balance);
  if (!Number.isSafeInteger(bet) || bet <= 0) {
    return response.reply(
      `⚠️ Usage: .roulette <red/black/green|0-36> <amount>\nYour balance: ${formatMoney(balance)} coins.`
    );
  }
  const betChoice = args[0] ?? '';
  if (!betChoice) return response.reply('⚠️ Pick red, black, green or a number 0-36.');

  const settle = settleRoulette(betChoice, bet) ?? settleRoulette(betChoice.toLowerCase(), bet);
  if (settle === null) {
    return response.reply('⚠️ Invalid pick. Use red, black, green or a number between 0 and 36.');
  }

  try {
    await debitBalance(userId, bet, 'game:roulette:stake');
  } catch (error) {
    return response.reply(`❌ ${error.message || 'You do not have enough coins.'}`);
  }

  const pocket = Math.floor(Math.random() * 37);
  const result = settleRoulette(pocket, betChoice) ?? settleRoulette(pocket, betChoice.toLowerCase());
  const winnings = result.won ? bet * result.multiplier : 0;
  if (winnings > 0) await creditBalance(userId, winnings, 'game:roulette:payout');

  const ball = result.color === 'red' ? '🔴' : result.color === 'black' ? '⚫' : '🟢';
  const lines = [
    `🎡 The ball lands on ${ball} <b>${pocket}</b> (${result.color})`,
    '',
    result.won
      ? `🎉 <b>You won ${formatMoney(winnings)} coins!</b> (x${result.multiplier})`
      : `💀 You lost ${formatMoney(bet)} coins. Better luck next spin!`,
    `💼 New balance: <b>${formatMoney(await getBalance(userId))}</b>`
  ];
  return response.reply(lines.join('\n'), { parse_mode: 'HTML' });
}
