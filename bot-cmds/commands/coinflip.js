import { creditBalance, debitBalance, getBalance } from '../../core/runtime/storage.js';

export const meta = {
  name: 'coinflip',
  aliases: ['cf', 'flip'],
  version: '1.0.0',
  author: 'SIFAT',
  description: 'Flip a coin against the bot with a stake',
  prefix: 'both',
  category: 'game',
  role: 'normaluser',
  cooldown: 5,
  guide: ['<heads/tails> <amount>', 'Example: .coinflip heads 10k']
};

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

export function flipCoin() {
  return Math.random() < 0.5 ? 'heads' : 'tails';
}

export function normalizeSide(input) {
  const value = String(input ?? '').trim().toLowerCase();
  if (['h', 'head', 'heads'].includes(value)) return 'heads';
  if (['t', 'tail', 'tails'].includes(value)) return 'tails';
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

  const side = normalizeSide(args[0]);
  if (!side) {
    return response.reply('⚠️ Usage: .coinflip <heads/tails> <amount>');
  }

  const balance = await getBalance(userId);
  const bet = parseBetAmount(args[1] ?? '', balance);
  if (!Number.isSafeInteger(bet) || bet <= 0) {
    return response.reply(`⚠️ Invalid amount. Your balance: ${formatMoney(balance)} coins.`);
  }

  try {
    await debitBalance(userId, bet, 'game:coinflip:stake');
  } catch (error) {
    return response.reply(`❌ ${error.message || 'You do not have enough coins.'}`);
  }

  const result = flipCoin();
  const won = result === side;
  const payout = won ? bet * 2 : 0;
  if (won) await creditBalance(userId, payout, 'game:coinflip:payout');

  const coin = result === 'heads' ? '🪙 Heads' : '🪙 Tails';
  return response.reply(
    [
      `${coin} — you called <b>${side}</b>`,
      '',
      won
        ? `🎉 You won <b>${formatMoney(bet)}</b> coins!`
        : '💀 The coin betrayed you.',
      `💼 Balance: <b>${formatMoney(await getBalance(userId))}</b>`
    ].join('\n'),
    { parse_mode: 'HTML' }
  );
}
