export const meta = {
  name: 'ship',
  aliases: ['compat', 'match'],
  version: '1.0.0',
  author: 'SIFAT',
  description: 'Compatibility meter for two users — deterministic and merciless',
  prefix: 'both',
  category: 'fun',
  role: 'normaluser',
  cooldown: 4,
  guide: ['@user1 @user2 — or just reply to someone', 'Same names always give the same score.']
};

export function hashNames(a, b) {
  const key = [a, b].map(name => String(name).trim().toLowerCase()).sort().join('|');
  let hash = 5381;
  for (let index = 0; index < key.length; index += 1) {
    hash = ((hash << 5) + hash + key.charCodeAt(index)) | 0;
  }
  return Math.abs(hash);
}

export function compatibility(a, b) {
  return hashNames(a, b) % 101;
}

export function verdictFor(score) {
  if (score >= 90) return '💍 Wedding invitation is in the mail.';
  if (score >= 70) return '💞 Strong match energy.';
  if (score >= 40) return '🤔 Worth a second date.';
  if (score >= 20) return '😬 Chemistry is on life support.';
  return '🚫 Do not sit within 3 meters of each other.';
}

export function resolveName(msg, arg) {
  if (!arg) return null;
  const stripped = String(arg).replace(/^@/, '').trim();
  return stripped || null;
}

export async function onStart({ msg, args, response }) {
  const replyName = msg.reply_to_message?.from
    ? [msg.reply_to_message.from.first_name, msg.reply_to_message.from.username]
        .filter(Boolean)[0]
    : null;

  const a = resolveName(msg, args[0]) ?? replyName ?? (msg.from?.username || msg.from?.first_name);
  const b = resolveName(msg, args[1]) ?? (args[0] && replyName ? null : null) ?? (replyName ? (msg.from?.username || msg.from?.first_name) : null);

  if (!a || !b) {
    return response.reply('⚠️ Usage: .ship @user1 @user2 — or reply to someone with .ship');
  }

  const score = compatibility(a, b);
  const hearts = '❤️'.repeat(Math.round(score / 20)) || '🖤';
  return response.reply(
    [
      '💘 <b>Compatibility Meter</b>',
      '',
      `<b>${a}</b> × <b>${b}</b>`,
      `${hearts} <b>${score}%</b>`,
      '',
      verdictFor(score)
    ].join('\n'),
    { parse_mode: 'HTML' }
  );
}
