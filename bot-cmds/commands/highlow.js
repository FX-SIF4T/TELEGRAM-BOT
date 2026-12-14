import { creditBalance, debitBalance, getBalance } from '../../core/runtime/storage.js';

export const meta = {
  name: 'highlow',
  aliases: ['hl'],
  version: '1.0.0',
  author: 'SIFAT',
  description: 'Guess if the next card is higher or lower and build a streak',
  prefix: 'both',
  category: 'game',
  role: 'normaluser',
  cooldown: 6,
  guide: ['<higher/lower> <amount>', 'Each correct guess doubles the streak multiplier.']
};

const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const RANK_VALUES = Object.fromEntries(RANKS.map((rank, index) => [rank, index + 2]));

export function drawCard() {
  return RANKS[Math.floor(Math.random() * RANKS.length)];
}

export function compareCards(current, next) {
  const a = RANK_VALUES[current];
  const b = RANK_VALUES[next];
  if (a === b) return 'equal';
  return b > a ? 'higher' : 'lower';
}

export function streakMultiplier(round) {
  return 2 ** Math.min(round, 5);
}

export function parseBetAmount(input, balance) {
  if (typeof input !== 'string' || !input.trim()) return Number.NaN;
  const value = input.trim().toLowerCase();
  if (value === 'all' || value === 'max') return balance;
  const number = Number.parseFloat(value);
  if (!Number.isFinite(number)) return Number.NaN;
  if (value.endsWith('k')) return number * 1000;
  if (value.endsWith('m')) return number * 1000000;
  return number;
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

  const guess = String(args[0] ?? '').trim().toLowerCase();
  if (!['higher', 'higher', 'low', 'lower', 'h', 'l'].map(String).includes(guess)) {
    return response.reply('⚠️ Usage: .highlow <higher/lower> <amount>');
  }
  const pick = ['higher', 'h'].includes(guess) ? 'higher' : 'lower';

  const balance = await getBalance(userId);
  const bet = parseBetAmount(args[1] ?? '', balance);
  if (!Number.isSafeInteger(bet) || bet <= 0) {
    return response.reply(`⚠️ Invalid amount. Your balance: ${formatMoney(balance)} coins.`);
  }

  try {
    await debitBalance(userId, bet, 'game:highlow:stake');
  } catch (error) {
    return response.reply(`❌ ${error.message || 'You do not have enough coins.'}`);
  }

  const current = drawCard();
  const next = drawCard();
  const relation = compareCards(current, next);
  const won = relation === 'equal' || relation === pick;
  const rounds = won ? 2 : 0;
  const payout = won ? Math.floor(bet * streakMultiplier(rounds) * 0.75) : 0;
  if (payout > 0) await creditBalance(userId, payout, 'game:highlow:payout');

  const arrow = relation === 'higher' ? '⬆️' : relation === 'lower' ? '⬇️' : '↔️';
  return response.reply(
    [
      `🃏 Card shown: <b>${current}</b> ${arrow} next card: <b>${next}</b>`,
      '',
      won
        ? `✅ Correct! You won <b>${formatMoney(payout)}</b> coins (x${streakMultiplier(rounds) * 0.75}).`
        : '❌ Wrong call. The deck shows no mercy.',
      `💼 Balance: <b>${formatMoney(await getBalance(userId))}</b>`
    ].join('\n'),
    { parse_mode: 'HTML' }
  );
}
