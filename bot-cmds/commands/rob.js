import { getBalance, creditBalance } from '../../core/runtime/storage.js';

export const meta = {
  name: 'rob',
  aliases: ['heist'],
  version: '1.0.0',
  author: 'SIFAT',
  description: 'Attempt to rob another user — risky, with jail time on failure',
  prefix: 'both',
  category: 'economy',
  role: 'normaluser',
  cooldown: 300,
  guide: ['@user or reply — attempt to steal a share of their coins', 'Fail and you lose your own stake instead.']
};

export function rollHeist(roll = Math.random()) {
  if (roll < 0.35) return 'caught';
  if (roll < 0.55) return 'partial';
  return 'clean';
}

export function stakeFor(balance) {
  return Math.min(Math.max(Math.floor(balance * 0.1), 100), 100000);
}

export async function onStart({ msg, args, response }) {
  const userId = msg?.from?.id;
  if (!userId) return response.reply('❌ Could not identify your account.');

  const targetId = msg.reply_to_message?.from?.id;
  const targetName = msg.reply_to_message?.from
    ? [msg.reply_to_message.from.first_name, msg.reply_to_message.from.last_name].filter(Boolean).join(' ')
    : String(args[0] ?? '').replace(/^@/, '') || 'the target';

  if (!targetId && !args[0]) {
    return response.reply('⚠️ Usage: reply to someone with .rob, or .rob @username');
  }
  if (targetId && String(targetId) === String(userId)) {
    return response.reply('🤨 Robbing yourself? Bold tax strategy, but no.');
  }

  const myBalance = await getBalance(userId);
  const stake = stakeFor(myBalance);
  const outcome = rollHeist();

  if (outcome === 'caught') {
    try {
      await creditBalance(userId, -stake, 'economy:rob:penalty');
    } catch {
      return response.reply('🚔 You were caught, but your wallet was already empty. Court date scheduled anyway.');
    }
    return response.reply(
      `🚔 <b>Busted!</b> ${targetName}'s guards caught you. Fine: <b>${stake}</b> coins.\n💼 Balance: <b>${await getBalance(userId)}</b>`,
      { parse_mode: 'HTML' }
    );
  }

  if (outcome === 'partial') {
    const stolen = Math.floor(stake * 0.4);
    await creditBalance(userId, stolen, 'economy:rob:partial');
    return response.reply(
      `🕵️ You slipped away with <b>${stolen}</b> coins from ${targetName}, but most of the loot stayed behind.\n💼 Balance: <b>${await getBalance(userId)}</b>`,
      { parse_mode: 'HTML' }
    );
  }

  const loot = stake * 2;
  await creditBalance(userId, loot, 'economy:rob:clean');
  return response.reply(
    `💰 <b>Clean heist!</b> You lifted <b>${loot}</b> coins from ${targetName} without a trace.\n💼 Balance: <b>${await getBalance(userId)}</b>`,
    { parse_mode: 'HTML' }
  );
}
