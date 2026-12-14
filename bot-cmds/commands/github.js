export const meta = {
  name: 'github',
  aliases: ['repo', 'gh'],
  version: '1.0.0',
  author: 'SIFAT',
  network: true,
  description: 'GitHub repository lookup: stars, forks, issues and owner info',
  prefix: 'both',
  category: 'utility',
  role: 'normaluser',
  cooldown: 5,
  guide: ['<owner/repo>', 'Example: .github vercel/next.js']
};

export function formatRepo(repo) {
  const updated = repo.pushed_at ? repo.pushed_at.slice(0, 10) : 'unknown';
  return [
    `🐙 <b>${repo.full_name}</b>`,
    repo.description ? `\n📝 ${repo.description.replace(/[<>&]/g, '')}` : '',
    '',
    `⭐ Stars: <b>${repo.stargazers_count.toLocaleString()}</b>`,
    `🍴 Forks: <b>${repo.forks_count.toLocaleString()}</b>`,
    `🐛 Open issues: <b>${repo.open_issues_count.toLocaleString()}</b>`,
    `👁️ Watchers: <b>${repo.subscribers_count?.toLocaleString?.() ?? repo.watchers_count}</b>`,
    `🧑‍💻 Language: ${repo.language ?? 'unknown'}`,
    `📅 Last push: ${updated}`,
    repo.license?.spdx_id && repo.license.spdx_id !== 'NOASSERTION' ? `⚖️ License: ${repo.license.spdx_id}` : '',
    repo.html_url ? `\n🔗 ${repo.html_url}` : ''
  ].filter(Boolean).join('\n');
}

export async function fetchRepo(slug, fetchImpl = fetch) {
  const match = String(slug).trim().match(/^([\w.-]+)\/([\w.-]+)$/);
  if (!match) throw new Error('Use the owner/repo format, e.g. .github vercel/next.js');
  const res = await fetchImpl(`https://api.github.com/repos/${match[1]}/${match[2]}`);
  if (res.status === 404) throw new Error('Repository not found (or private).');
  if (res.status === 403) throw new Error('GitHub API rate limit reached. Try again later.');
  if (!res.ok) throw new Error(`GitHub API error (${res.status})`);
  return res.json();
}

export async function onStart({ args, response }) {
  const slug = args.join(' ').replace(/\.git$/, '').replace(/^https?:\/\/github\.com\//i, '').trim();
  if (!slug) return response.reply('⚠️ Usage: .github <owner/repo>\nExample: .github vercel/next.js');

  try {
    const repo = await fetchRepo(slug);
    return response.reply(formatRepo(repo), { parse_mode: 'HTML' });
  } catch (error) {
    return response.reply(`❌ ${error.message}`);
  }
}
