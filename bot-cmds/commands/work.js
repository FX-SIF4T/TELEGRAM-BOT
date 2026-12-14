import { creditBalance, getBalance } from '../../core/runtime/storage.js';

export const meta = {
  name: 'work',
  aliases: ['job'],
  version: '1.0.0',
  author: 'SIFAT',
  description: 'Earn coins with an hourly shift and random workplace events',
  prefix: 'both',
  category: 'economy',
  role: 'normaluser',
  cooldown: 3600,
  guide: ['(no args) — work one hourly shift']
};

const JOBS = Object.freeze([
  { title: 'Delivery rider', pay: [400, 900] },
  { title: 'Barista', pay: [350, 800] },
  { title: 'Crypto trader', pay: [-200, 2400] },
  { title: 'Night security', pay: [500, 1000] },
  { title: 'Freelance coder', pay: [800, 2200] },
  { title: 'Meme reseller', pay: [-100, 1800] },
  { title: 'Taxi driver', pay: [450, 1100] },
  { title: 'Street food chef', pay: [600, 1500] }
]);

const BONUSES = Object.freeze([
  { text: 'A satisfied customer tipped you extra.', bonus: 250 },
  { text: 'You found a wallet and returned it — reward received.', bonus: 400 },
  { text: 'Your boss praised your shift and added a bonus.', bonus: 600 }
]);

export function pickJob(jobs = JOBS) {
  return jobs[Math.floor(Math.random() * jobs.length)];
}

export function rollShift(job) {
  const [min, max] = job.pay;
  const earnings = min + Math.floor(Math.random() * (max - min + 1));
  const bonus = Math.random() < 0.15 ? BONUSES[Math.floor(Math.random() * BONUSES.length)] : null;
  return { earnings, bonus };
}

export async function onStart({ msg, response }) {
  const userId = msg?.from?.id;
  if (!userId) return response.reply('❌ Could not identify your account.');

  const job = pickJob();
  const { earnings, bonus } = rollShift(job);
  const total = earnings + (bonus?.bonus ?? 0);

  if (total > 0) await creditBalance(userId, total, 'economy:work:shift');
  const balance = await getBalance(userId);

  const lines = [
    `🧰 <b>${job.title}</b> shift complete.`,
    total > 0
      ? `💰 You earned <b>${total}</b> coins.`
      : '📉 Rough shift — you paid out of pocket this time.',
    bonus ? `✨ ${bonus.text} <b>+${bonus.bonus}</b>` : null,
    `💼 Balance: <b>${balance}</b>`
  ].filter(Boolean);

  return response.reply(lines.join('\n'), { parse_mode: 'HTML' });
}
