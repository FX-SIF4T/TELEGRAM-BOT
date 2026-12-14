export const meta = {
  name: 'songlyrics',
  aliases: ['lyrics'],
  version: '1.0.0',
  author: 'SIFAT',
  network: true,
  description: 'Fetch lyrics for any song via lyrics.ovh (no key needed)',
  prefix: 'both',
  category: 'utility',
  role: 'normaluser',
  cooldown: 6,
  guide: ['<artist> | <title>', 'Example: .lyrics Arijit Singh | Tum Hi Ho']
};

export function parseQuery(args) {
  const raw = args.join(' ');
  const parts = raw.split('|').map(part => part.trim()).filter(Boolean);
  if (parts.length >= 2) return { artist: parts[0], title: parts.slice(1).join(' ') };
  const byDash = raw.split(/\s[-–]\s/).map(part => part.trim()).filter(Boolean);
  if (byDash.length >= 2) return { artist: byDash[0], title: byDash.slice(1).join(' - ') };
  return null;
}

export function trimLyrics(lyrics, maxChars = 3500) {
  if (lyrics.length <= maxChars) return lyrics;
  const cut = lyrics.slice(0, maxChars);
  return `${cut.slice(0, cut.lastIndexOf('\n'))}\n\n…(truncated)`;
}

export async function fetchLyrics(artist, title, fetchImpl = fetch) {
  const url = `https://api.lyrics.ovh/v1/${encodeURIComponent(artist)}/${encodeURIComponent(title)}`;
  const res = await fetchImpl(url);
  if (res.status === 404) throw new Error('Lyrics not found. Check artist and title.');
  if (!res.ok) throw new Error(`Lyrics service error (${res.status})`);
  const data = await res.json();
  if (!data?.lyrics) throw new Error('No lyrics returned for this song.');
  return data.lyrics;
}

export async function onStart({ args, response }) {
  const query = parseQuery(args);
  if (!query) {
    return response.reply('⚠️ Usage: .lyrics <artist> | <title>\nExample: .lyrics Arijit Singh | Tum Hi Ho');
  }

  try {
    const lyrics = await fetchLyrics(query.artist, query.title);
    return response.reply(
      `🎵 <b>${query.title}</b> — ${query.artist}\n\n<pre>${trimLyrics(lyrics.replace(/[<>&]/g, ''))}</pre>`,
      { parse_mode: 'HTML' }
    );
  } catch (error) {
    return response.reply(`❌ ${error.message}`);
  }
}
