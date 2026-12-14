export const meta = {
  name: 'define',
  aliases: ['dictionary', 'meaning'],
  version: '1.0.0',
  author: 'SIFAT',
  network: true,
  description: 'Dictionary definitions, phonetics and examples for any word',
  prefix: 'both',
  category: 'utility',
  role: 'normaluser',
  cooldown: 4,
  guide: ['<word>', 'Example: .define serendipity']
};

export function pickEntry(data) {
  const entry = data?.[0];
  if (!entry) return null;
  const meaning = entry.meanings?.[0];
  const definition = meaning?.definitions?.[0];
  if (!meaning || !definition) return null;
  return {
    word: entry.word,
    phonetic: entry.phonetic || entry.phonetics?.find(item => item.text)?.text || '',
    partOfSpeech: meaning.partOfSpeech,
    definition: definition.definition,
    example: definition.example || ''
  };
}

export function formatEntry(result) {
  const lines = [
    `📖 <b>${result.word}</b>${result.phonetic ? ` <i>${result.phonetic}</i>` : ''}`,
    `<i>${result.partOfSpeech}</i>`,
    '',
    result.definition
  ];
  if (result.example) lines.push('', `💬 "<i>${result.example.replace(/[<>&]/g, '')}</i>"`);
  return lines.join('\n');
}

export async function fetchDefinition(word, fetchImpl = fetch) {
  const res = await fetchImpl(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`);
  if (res.status === 404) throw new Error(`No dictionary entry for "${word}".`);
  if (!res.ok) throw new Error(`Dictionary service error (${res.status})`);
  const data = await res.json();
  const entry = pickEntry(data);
  if (!entry) throw new Error(`No usable definition found for "${word}".`);
  return entry;
}

export async function onStart({ args, response }) {
  const word = args.join(' ').trim();
  if (!word) return response.reply('⚠️ Usage: .define <word>\nExample: .define serendipity');

  try {
    const result = await fetchDefinition(word);
    return response.reply(formatEntry(result), { parse_mode: 'HTML' });
  } catch (error) {
    return response.reply(`❌ ${error.message}`);
  }
}
