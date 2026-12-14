export const meta = {
  name: 'qr',
  aliases: ['qrcode'],
  version: '1.0.0',
  author: 'SIFAT',
  network: true,
  description: 'Generate a QR code for any text or link',
  prefix: 'both',
  category: 'utility',
  role: 'normaluser',
  cooldown: 4,
  guide: ['<text or link>', 'Example: .qr https://github.com']
};

export function buildQrUrl(text, size = 500) {
  const clean = String(text).trim();
  if (!clean) throw new Error('Empty text.');
  if (clean.length > 1000) throw new Error('Text too long (max 1000 characters).');
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(clean)}`;
}

export async function onStart({ args, response }) {
  const text = args.join(' ').trim();
  if (!text) return response.reply('⚠️ Usage: .qr <text or link>\nExample: .qr https://github.com');

  try {
    const url = buildQrUrl(text);
    return response.photo(url).catch(async () => {
      await response.reply(`✅ QR code (preview failed, open the link): ${url}`);
    });
  } catch (error) {
    return response.reply(`❌ ${error.message}`);
  }
}
