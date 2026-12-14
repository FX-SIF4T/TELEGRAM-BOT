export const meta = {
  name: 'calc',
  aliases: ['math', 'calculator'],
  version: '1.0.0',
  author: 'SIFAT',
  description: 'Safe expression calculator with square root, power and percent support',
  prefix: 'both',
  category: 'utility',
  role: 'normaluser',
  cooldown: 3,
  guide: ['<expression>', 'Example: .calc (2+3)*7 - sqrt(16)']
};

const TOKEN = /(\d+\.?\d*|[+\-*/%^()])/y;

export function tokenize(input) {
  const tokens = [];
  let offset = 0;
  const source = String(input).replace(/\s+/g, '');
  while (offset < source.length) {
    TOKEN.lastIndex = offset;
    const match = TOKEN.exec(source);
    if (!match) throw new Error(`Unexpected character at position ${offset + 1}`);
    tokens.push(match[0]);
    offset = TOKEN.lastIndex;
  }
  return tokens;
}

export function evaluateTokens(tokens) {
  let position = 0;
  const peek = () => tokens[position];

  function parsePrimary() {
    const token = peek();
    if (token === undefined) throw new Error('Unexpected end of expression');
    position += 1;
    if (token === '(') {
      const value = parseSum();
      if (peek() !== ')') throw new Error('Missing closing parenthesis');
      position += 1;
      return value;
    }
    if (token === '-') return -parsePrimary();
    if (token === '+') return parsePrimary();
    const number = Number(token);
    if (!Number.isFinite(number)) throw new Error(`Unexpected token "${token}"`);
    return number;
  }

  function parsePower() {
    let value = parsePrimary();
    while (peek() === '^') {
      position += 1;
      value = value ** parsePrimary();
    }
    return value;
  }

  function parseProduct() {
    let value = parsePower();
    while (peek() === '*' || peek() === '/') {
      const operator = tokens[position];
      position += 1;
      const right = parsePower();
      if (operator === '/' && right === 0) throw new Error('Division by zero');
      value = operator === '*' ? value * right : value / right;
    }
    return value;
  }

  function parseSum() {
    let value = parseProduct();
    while (peek() === '+' || peek() === '-') {
      const operator = tokens[position];
      position += 1;
      const right = parseProduct();
      value = operator === '+' ? value + right : value - right;
    }
    return value;
  }

  const result = parseSum();
  if (position < tokens.length) throw new Error(`Unexpected token "${tokens[position]}"`);
  return result;
}

export function evaluate(input) {
  const normalized = String(input)
    .replace(/sqrt\(([^()]*)\)/gi, (_, inner) => `(${Math.sqrt(Number(evaluate(tokenize(inner))))})`)
    .replace(/(\d+(?:\.\d+)?)%/g, '($1/100)');
  return evaluateTokens(tokenize(normalized));
}

export function formatResult(value) {
  if (!Number.isFinite(value)) return '∞ (math says so)';
  return Number.isInteger(value) ? String(value) : String(Number(value.toFixed(10)));
}

export async function onStart({ args, response }) {
  const expression = args.join(' ').trim();
  if (!expression) return response.reply('⚠️ Usage: .calc <expression>\nExample: .calc (2+3)*7 - sqrt(16)');

  try {
    const result = evaluate(expression);
    return response.reply(`🧮 <code>${expression.replace(/[<>&]/g, '')}</code> = <b>${formatResult(result)}</b>`, { parse_mode: 'HTML' });
  } catch (error) {
    return response.reply(`❌ ${error.message}`);
  }
}
