import { creditBalance, debitBalance, getBalance } from '../../core/runtime/storage.js';

export const meta = {
  name: 'rps',
  aliases: ['rockpaperscissors'],
  version: '1.0.0',
  author: 'SIFAT',
  description: 'Best-of-N rock paper scissors against the bot for coins',
  prefix: 'both',
  category: 'game',
  role: 'normaluser',
  cooldown: 6,
  guide: ['<rock/paper/scissors> [rounds] [amount]', 'Example: .rps rock 5 10k']
};

const BEATS = { rock: 'scissors', paper: 'rock', scissors: 'paper' };
const EMOJI = { rock: '🪨', paper: '📄', scissors: '✂️' };

export function normalizeThrow(input) {
  const value = String(input ?? '').trim().toLowerCase();
  if (['r', 'rock', '🪨'].includes(value)) return 'rock';
  if (['p', 'paper', '📄'].includes(value)) return 'paper';
  if (['s', 'scissors', 'sci', '✂️'].includes(value)) return 'scissors';
  return null;
}

export function playRound(playerThrow, botThrow) {
  if (playerThrow === botThrow) return 'draw';
  return BEATS[playerThrow] === botThrow ? 'win' : 'lose';
}

export function playMatch(playerThrow, rounds) {
  let wins = 0;
  let losses = 0;
  let draws = 0;
  const log = [];
  for (let round = 0; round < rounds; round += 1) {
    const botThrow = ['rock', 'paper', 'scissors'][Math.floor(Math.random() * 3)];
    const outcome = playRound(playerThrow, botThrow);
    if (outcome === 'win') wins += 1;
    else if (outcome === 'lose') losses += 1;
    else draws += 1;
    log.push({ playerThrow, botThrow, outcome });
  }
  return { wins, losses, draws, log, netWins: wins - losses };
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

  const playerThrow = normalizeThrow(args[0]);
  if (!playerThrow) {
    return response.reply('⚠️ Usage: .rps <rock/paper/scissors> [rounds] [amount]');
  }

  const balance = await getBalance(userId);
  const bet = args[2] !== undefined ? parseBetAmount(args[2], balance) : 0;
  if (Number.isNaN(bet)) return response.reply('⚠️ Invalid bet amount.');
  const rounds = Math.min(Math.max(parseInt(args[1] ?? '1', 10) || 1, 1), 9);

  if (bet > 0) {
    try {
      await debitBalance(userId, bet, 'game:rps:stake');
    } catch (error) {
      return response.reply(`❌ ${error.message || 'You do not have enough coins.'}`);
    }
  }

  const match = playMatch(playerThrow, rounds);
  const payout = bet > 0 ? Math.floor(bet * (1 + match.netWins * 0.5)) : 0;
  if (payout > bet) await creditBalance(userId, payout, 'game:rps:payout');

  const verdict = match.netWins > 0 ? '🏆 You took the match!' : match.netWins < 0 ? '💀 The bot wins the match.' : '🤝 Dead even.';
  const logLines = match.log.map(
    (entry, index) => `R${index + 1}: ${EMOJI[entry.playerThrow]} vs ${EMOJI[entry.botThrow]} — ${entry.outcome}`
  );

  const lines = [
    `🎮 Best of ${rounds}: <b>${match.wins}W / ${match.losses}L / ${match.draws}D</b>`,
    ...logLines,
    '',
    verdict
  ];
  if (bet > 0) {
    lines.push(
      payout > bet
        ? `🎉 You won <b>${formatMoney(payout - bet)}</b> coins net!`
        : payout === bet
          ? '↔️ Stake returned.'
          : `💀 You lost <b>${formatMoney(bet - payout)}</b> coins net.`,
      `💼 Balance: <b>${formatMoney(await getBalance(userId))}</b>`
    );
  }
  return response.reply(lines.join('\n'), { parse_mode: 'HTML' });
}
