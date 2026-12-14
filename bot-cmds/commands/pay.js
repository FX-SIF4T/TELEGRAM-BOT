import { getBalance, creditBalance, debitBalance } from '../../core/runtime/storage.js';

export const meta = {
  name: 'pay',
  aliases: ['transfer', 'send'],
  version: '1.0.0',
  author: 'SIFAT',
  description: 'Send coins to another user instantly',
  prefix: 'both',
  category: 'economy',
  role: 'normaluser',
  cooldown: 5,
  guide: ['@user or reply — send coins', 'Example: .pay @friend 5k']
};

export function parseAmount(input, balance) {
  if (typeof input !== 'string' || !input.trim()) return Number.NaN;
  const value = input.trim().toLowerCase();
  if (value === 'all' || value === 'max') return balance;
  const number = Number.parseFloat(value);
  if (!Number.isFinite(number)) return Number.NaN;
  if (value.endsWith('k')) return number * 1000;
  if (value.endsWith('m')) return number * 1000000;
  return Math.round(number);
}

export function resolveTargetId(msg, args) {
  if (msg.reply_to_message?.from?.id) return msg.reply_to_message.from.id;
  const mentionEntity = msg.entities?.find(entity => entity.type === 'mention');
  if (mentionEntity) {
    const username = msg.text.slice(mentionEntity.offset + 1, mentionEntity.offset + mentionEntity.length);
    return { username };
  }
  const textMention = msg.text?.match(/^@\w+/);
  if (textMention) return { username: textMention[0].slice(1) };
  return null;
}

export async function onStart({ msg, args, response }) {
  const userId = msg?.from?.id;
  if (!userId) return response.reply('❌ Could not identify your account.');

  const target = resolveTargetId(msg, args);
  const amountInput = [...args].reverse().find(arg => /^[\d.]+[kmb]?$/i.test(arg)) ?? args[1] ?? args[0];
  const balance = await getBalance(userId);
  const amount = parseAmount(amountInput, balance);

  if (!Number.isSafeInteger(amount) || amount <= 0) {
    return response.reply(`⚠️ Usage: .pay @user <amount>\nYour balance: ${balance} coins.`);
  }
  if (!target) return response.reply('⚠️ Reply to a user or mention them: .pay @user 500');

  try {
    await debitBalance(userId, amount, 'economy:pay:out');
  } catch (error) {
    return response.reply(`❌ ${error.message || 'Insufficient balance.'}`);
  }
  await creditBalance(target.id ?? target.username, amount, 'economy:pay:in');
  const who = target.username ? `@${target.username}` : 'the user';
  return response.reply(
    `✅ Sent <b>${amount}</b> coins to <b>${who}</b>.\n💼 Your balance: <b>${await getBalance(userId)}</b>`,
    { parse_mode: 'HTML' }
  );
}
