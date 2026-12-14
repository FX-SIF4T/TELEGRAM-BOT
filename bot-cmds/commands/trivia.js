import { creditBalance, getBalance, debitBalance } from '../../core/runtime/storage.js';

export const meta = {
  name: 'trivia',
  aliases: ['quiz', 'tr'],
  version: '1.0.0',
  author: 'SIFAT',
  description: 'Answer trivia questions and earn coins for correct answers',
  prefix: 'both',
  category: 'game',
  role: 'normaluser',
  cooldown: 5,
  guide: ['[a/b/c/d] — answer the question', 'Correct answers pay 1000 coins, wrong ones cost 200.']
};

export const QUESTION_BANK = Object.freeze([
  { q: 'What is the capital of Japan?', options: ['Osaka', 'Kyoto', 'Tokyo', 'Seoul'], answer: 2 },
  { q: 'Which planet is known as the Red Planet?', options: ['Venus', 'Mars', 'Jupiter', 'Mercury'], answer: 1 },
  { q: 'Who wrote "Romeo and Juliet"?', options: ['Dickens', 'Shakespeare', 'Tolstoy', 'Chaucer'], answer: 1 },
  { q: 'What does HTTP stand for?', options: ['HyperText Transfer Protocol', 'High Transfer Text Protocol', 'HyperText Transit Protocol', 'Hyper Transfer Type Protocol'], answer: 0 },
  { q: 'The largest ocean on Earth is the…', options: ['Atlantic', 'Indian', 'Arctic', 'Pacific'], answer: 3 },
  { q: 'Which language has the most native speakers?', options: ['English', 'Hindi', 'Mandarin Chinese', 'Spanish'], answer: 2 },
  { q: 'In which year did the first iPhone launch?', options: ['2005', '2007', '2009', '2010'], answer: 1 },
  { q: 'What is the smallest prime number?', options: ['0', '1', '2', '3'], answer: 2 },
  { q: 'Mount Everest lies on the border of Nepal and…', options: ['India', 'China', 'Bhutan', 'Pakistan'], answer: 1 },
  { q: 'Which gas do plants absorb from the air?', options: ['Oxygen', 'Nitrogen', 'Carbon dioxide', 'Hydrogen'], answer: 2 },
  { q: 'What is 7 × 8?', options: ['54', '56', '58', '64'], answer: 1 },
  { q: 'The currency of Bangladesh is the…', options: ['Rupee', 'Taka', 'Rupiah', 'Ringgit'], answer: 1 },
  { q: 'Which data structure uses FIFO order?', options: ['Stack', 'Queue', 'Tree', 'Graph'], answer: 1 },
  { q: 'Who painted the Mona Lisa?', options: ['Van Gogh', 'Picasso', 'Da Vinci', 'Rembrandt'], answer: 2 },
  { q: 'What does CPU stand for?', options: ['Central Process Unit', 'Central Processing Unit', 'Computer Personal Unit', 'Central Program Unit'], answer: 1 },
  { q: 'Which is the longest river in the world?', options: ['Amazon', 'Nile', 'Yangtze', 'Ganges'], answer: 1 },
  { q: 'In football, how many players are on the field per team?', options: ['9', '10', '11', '12'], answer: 2 },
  { q: 'Which company developed the Android OS?', options: ['Apple', 'Google', 'Microsoft', 'Samsung'], answer: 1 },
  { q: 'What is the chemical symbol for gold?', options: ['Go', 'Gd', 'Au', 'Ag'], answer: 2 },
  { q: 'How many continents are there?', options: ['5', '6', '7', '8'], answer: 2 },
  { q: 'Which HTML tag creates a hyperlink?', options: ['<link>', '<a>', '<href>', '<url>'], answer: 1 },
  { q: 'The speed of light is about…', options: ['300,000 km/s', '150,000 km/s', '500,000 km/s', '1,000,000 km/s'], answer: 0 },
  { q: 'Which planet has the most moons?', options: ['Jupiter', 'Saturn', 'Uranus', 'Neptune'], answer: 1 },
  { q: 'What is the largest mammal?', options: ['Elephant', 'Blue whale', 'Giraffe', 'Orca'], answer: 1 },
  { q: 'Which programming language runs natively in browsers?', options: ['Python', 'JavaScript', 'C++', 'Ruby'], answer: 1 }
]);

const LETTERS = ['A', 'B', 'C', 'D'];
const REWARD = 1000;
const PENALTY = 200;

export function pickQuestion(bank = QUESTION_BANK) {
  return bank[Math.floor(Math.random() * bank.length)];
}

export function gradeAnswer(question, choice) {
  const index = LETTERS.indexOf(String(choice ?? '').trim().toUpperCase());
  if (index < 0) return null;
  return index === question.answer;
}

export function renderQuestion(question) {
  const options = question.options.map((option, index) => `${LETTERS[index]}. ${option}`).join('\n');
  return `🧠 <b>Trivia</b>\n\n${question.q}\n\n<code>${options}</code>\n\nReply with <b>a</b>, <b>b</b>, <b>c</b> or <b>d</b>.`;
}

export async function onStart({ msg, args, response }) {
  const userId = msg?.from?.id;
  if (!userId) return response.reply('❌ Could not identify your account.');

  const question = pickQuestion();
  const given = args[0];

  if (!given) return response.reply(renderQuestion(question), { parse_mode: 'HTML' });

  const correct = gradeAnswer(question, given);
  if (correct === null) {
    return response.reply('⚠️ Reply with a, b, c or d. Example: .trivia c');
  }

  if (correct) {
    await creditBalance(userId, REWARD, 'game:trivia:reward');
    return response.reply(
      `🎉 <b>Correct!</b> +${REWARD} coins.\n💼 Balance: <b>${await getBalance(userId)}</b>`,
      { parse_mode: 'HTML' }
    );
  }

  try {
    await debitBalance(userId, PENALTY, 'game:trivia:penalty');
  } catch {
    return response.reply(`❌ The answer was <b>${LETTERS[question.answer]}</b> (${question.options[question.answer]}). No coins to penalize.`, { parse_mode: 'HTML' });
  }
  return response.reply(
    `❌ Wrong! The answer was <b>${LETTERS[question.answer]}</b> (${question.options[question.answer]}). -${PENALTY} coins.`,
    { parse_mode: 'HTML' }
  );
}
