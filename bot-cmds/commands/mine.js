import { getBalance, creditBalance } from '../../core/runtime/storage.js';

export const meta = {
  name: 'mine',
  aliases: ['dig'],
  version: '1.0.0',
  author: 'SIFAT',
  description: 'Dig for coins, gems — and occasionally dynamite',
  prefix: 'both',
  category: 'economy',
  role: 'normaluser',
  cooldown: 120,
  guide: ['(no args) — swing the pickaxe every 2 minutes']
};

const FINDS = Object.freeze([
  { item: '🪨 plain rock', value: 0 },
  { item: '🪙 small coin pouch', value: 150 },
  { item: '🪙 dusty coins', value: 300 },
  { item: '💎 tiny gem', value: 800 },
  { item: '💎 flawless diamond', value: 2500 },
  { item: '🧨 dynamite', value: -500 },
  { item: '🏺 ancient vase', value: 1800 },
  { item: '🥇 gold nugget', value: 1200 }
]);

export function rollFind(table = FINDS, roll = Math.random()) {
  const weighted = [
    { weight: 25, index: 0 },
    { weight: 25, index: 1 },
    { weight: 18, index: 2 },
    { weight: 10, index: 3 },
    { weight: 3, index: 4 },
    { weight: 7, index: 5 },
    { weight: 5, index: 6 },
    { weight: 7, index: 7 }
  ];
  const total = weighted.reduce((sum, entry) => sum + entry.weight, 0);
  let cursor = roll * total;
  for (const entry of weighted) {
    cursor -= entry.weight;
    if (cursor <= 0) return table[entry.index];
  }
  return table[0];
}

export async function onStart({ msg, response }) {
  const userId = msg?.from?.id;
  if (!userId) return response.reply('❌ Could not identify your account.');

  const find = rollFind();
  if (find.value !== 0) {
    await creditBalance(userId, find.value, 'economy:mine');
  }
  const balance = await getBalance(userId);
  const line = find.value > 0
    ? `💰 You found ${find.item} worth <b>+${find.value}</b> coins!`
    : find.value < 0
      ? `💥 You dug up ${find.item}! Repair bill: <b>${find.value}</b> coins.`
      : '🪨 Just a plain rock. The mine keeps its secrets.';

  return response.reply(
    `⛏️ <b>Mining</b>\n\n${line}\n💼 Balance: <b>${balance}</b>`,
    { parse_mode: 'HTML' }
  );
}
