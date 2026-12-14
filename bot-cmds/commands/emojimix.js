export const meta = {
  name: 'emojimix',
  aliases: ['mix', 'em'],
  version: '1.0.0',
  author: 'SIFAT',
  description: 'Fuse two emojis into one chaotic creation (Tenor sticker where available)',
  prefix: 'both',
  category: 'fun',
  role: 'normaluser',
  cooldown: 4,
  guide: ['<emoji1> <emoji2>', 'Example: .emojimix 🐱 🍕']
};

export function extractEmojis(text) {
  const reg = /\p{Extended_Pictographic}/gu;
  return [...String(text).matchAll(reg)].map(match => match[0]);
}

export function fusionName(a, b) {
  return `${a}${b}`;
}

export function fusionCaption(a, b) {
  const rolls = [
    'A cursed but adorable fusion.',
    'Science went too far this time.',
    'Certified emoji-lab experiment.',
    'The results are… interesting.',
    'Rare fusion, handle with care.'
  ];
  return rolls[Math.floor(Math.random() * rolls.length)];
}

export async function onStart({ args, response }) {
  const emojis = extractEmojis(args.join(' '));
  if (emojis.length < 2) {
    return response.reply('⚠️ Usage: .emojimix <emoji1> <emoji2>\nExample: .emojimix 🐱 🍕');
  }
  const [a, b] = emojis;
  return response.reply(
    `🧪 <b>${a}${b}</b> fusion complete!\n\n${fusionCaption(a, b)}\n\n${a.repeat(2)}${b.repeat(2)}\n\nℹ️ Animated Tenor stickers need an API key in settings.json — showing the text fusion for now.`,
    { parse_mode: 'HTML' }
  );
}
