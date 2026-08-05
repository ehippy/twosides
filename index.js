const { OpenAI } = require('openai');

const NEURALFORGE = 'http://neuralforge:13305/v1';
const MODEL = 'Qwen3.6-35B-A3B-GGUF';

const RESET = '\x1b[0m';
const BOLD = '\x1b[1m';
const DIM = '\x1b[2m';
const BLUE = '\x1b[34m';
const ORANGE = '\x1b[38;5;208m';
const YELLOW = '\x1b[33m';
const RED = '\x1b[31m';
const CYAN = '\x1b[36m';

function b(s) { return BOLD + s + RESET; }
function d(s) { return DIM + s + RESET; }
function dim(s) { return DIM + s + RESET; }
function bl(s) { return BLUE + s + RESET; }
function o(s) { return ORANGE + s + RESET; }
function y(s) { return YELLOW + s + RESET; }
function r(s) { return RED + s + RESET; }
function c(s) { return CYAN + s + RESET; }

function flipCoin() { return Math.random() < 0.5; }
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// ── 1. Get topic ─────────────────────────────────────────────────────
function getTopicAndRounds() {
  const rl = require('readline').createInterface({ input: process.stdin, output: process.stdout });
  return new Promise(resolve => {
    rl.question(b('\n🎤  Enter a debate topic (or "topic / 3" to set rounds): '), t => {
      rl.close();
      t = t.trim();
      if (!t) return resolve({ topic: '', rounds: 0 });
      const parts = t.split('/');
      const topic = parts[0].trim();
      const rounds = Math.min(Math.max(parseInt(parts[1]) || 4, 2), 10);
      return resolve({ topic, rounds });
    });
  });
}
async function assignSides(topic) {
  const resp = await openai.chat.completions.create({
    model: MODEL,
    messages: [{
      role: 'system',
      content: 'You are an impartial moderator. Given a topic, assign "Side A" a stance and "Side B" the opposing stance. Reply in this exact format:\nSide A: [one-line stance]\nSide B: [one-line stance]\nDo not add anything else.',
    }, { role: 'user', content: topic }],
  });
  const text = resp.choices[0].message.content.trim();
  const lines = text.split('\n').filter(l => l.startsWith('Side'));
  const sideA = lines[0]?.replace(/^Side A:\s*/, '').trim() || 'Pro';
  const sideB = lines[1]?.replace(/^Side B:\s*/, '').trim() || 'Con';
  return { sideA, sideB };
}

// ── 3. Build per-side prompt ─────────────────────────────────────────
function buildPrompt(sideName, topic, sideStance, history, isClosing) {
  const hist = history.map(m => {
    const p = m.role === 'a' ? '🔵' : '🟠';
    const label = m.isClosing ? '[CLOSING]' : `[${m.turn}]`;
    return `${p} ${label} [${m.side}]: ${m.text}`;
  }).join('\n');

  const modeLabel = isClosing ? 'closing statement' : 'argument';
  const modePrompt = isClosing
    ? `Your final closing statement. Summarize your strongest points, rebut the other side's key claims, and leave the judge with a compelling reason to vote for you. Keep it to 3-5 sentences.`
    : `- Present a clear, persuasive argument for your side.\n- Directly respond to the previous speaker's points.\n- Be confident and articulate, but not rude.\n- Keep your turn to 2-4 sentences.`;

  return `
You are in a debate. Details:
  Topic: "${topic}"
  Your side: ${sideName} — "${sideStance}"

This is your ${modeLabel}.
${modePrompt}

${hist ? '--- Full debate so far ---\n' + hist : 'You go first. Present your opening argument.'}
${hist ? '\nNow make your ' + modeLabel + ':' : ''}
`;
}

// ── 4. Generate a turn ───────────────────────────────────────────────
async function generateTurn(sideName, topic, sideStance, history, isClosing) {
  const resp = await openai.chat.completions.create({
    model: MODEL,
    messages: [{ role: 'user', content: buildPrompt(sideName, topic, sideStance, history, isClosing) }],
  });
  return resp.choices[0].message.content.trim();
}

// ── 5. Print header ──────────────────────────────────────────────────
function printHeader(topic, sideA, sideB, rounds) {
  console.log(b('\n🏛️  TWOSIDES DEBATE 🏛️'));
  console.log(d('═'.repeat(65)));
  console.log(b(`  Topic: "${topic}"`));
  console.log(d(`  ${rounds} argument round(s)  •  1 closing round  •  ${rounds * 2} total turns`));
  console.log(`  ${bl('🔵 Side A:')} ${sideA}   vs   ${o('🟠 Side B:')} ${sideB}`);

  const firstSide = flipCoin() ? sideA : sideB;
  console.log(y(`  🪙 Coin flip: ${firstSide} goes first!`));
  console.log(d('═'.repeat(65) + '\n'));
  return firstSide;
}

// ── 6. Judge ─────────────────────────────────────────────────────────
async function judge(topic, sideA, sideB, history) {
  console.log(y('⚖️  Judge is deliberating...'));

  const allDebate = history.map(m => {
    const p = m.role === 'a' ? '🔵' : '🟠';
    return `${p} [${m.isClosing ? 'CLOSING' : m.turn}] ${m.side}:\n${m.text}`;
  }).join('\n\n');

  const resp = await openai.chat.completions.create({
    model: MODEL,
    messages: [{
      role: 'system',
      content: `You are an impartial judge. You will hear a debate between two sides on a topic. Decide the winner based on:
- Strength of arguments and reasoning
- Responsiveness to the opponent's points
- Clarity and persuasion

Reply in this exact format:
WINNER: [Side A or Side B name]
REASON: [2-3 sentences explaining why]

Do not declare a tie. Pick a clear winner.`,
    }, {
      role: 'user',
      content: `Topic: "${topic}"

🔵 Side A: ${sideA}
🟠 Side B: ${sideB}

--- Debate transcript ---
${allDebate}

Please deliver your verdict.`,
    }],
  });

  const verdict = resp.choices[0].message.content.trim();
  const winnerLine = verdict.match(/WINNER:\s*(.+)$/m);
  const reasonLine = verdict.match(/REASON:\s*(.+)$/m);

  // Try to match the winner: could be "Side A", "Side B", or the full stance text
  const raw = winnerLine ? winnerLine[1].trim() : '';
  let winner = raw;
  if (raw === 'Side A') winner = sideA;
  else if (raw === 'Side B') winner = sideB;

  return {
    winner,
    reason: reasonLine ? reasonLine[1].trim() : verdict,
  };
}

// ── Main ─────────────────────────────────────────────────────────────
const openai = new OpenAI({ baseURL: NEURALFORGE, apiKey: 'neuralforge' });

async function main() {
  const { topic, rounds } = await getTopicAndRounds();
  if (!topic) { console.log(r('No topic entered. Bye!')); return; }

  console.log(y('⚖️  Assigning sides...'));
  const { sideA, sideB } = await assignSides(topic);
  const firstSide = printHeader(topic, sideA, sideB, rounds);

  const history = [];
  let current = firstSide;

  // Argument rounds, then 1 closing round
  for (let turn = 1; turn <= rounds + 1; turn++) {
    const name = current === sideA ? sideA : sideB;
    const stance = current === sideA ? sideA : sideB;
    const marker = current === sideA ? '🔵' : '🟠';
    const col = current === sideA ? bl : o;
    const isClosing = turn === rounds + 1;
    const total = rounds + 1;

    if (isClosing) {
      console.log(y('\n📢  CLOSING STATEMENTS  📢\n'));
    }
    const label = isClosing ? 'Closing' : `Arg ${turn}`;
    console.log(`${marker} [${turn}/${total}] ${col(name)} ${label}...`);

    const text = await generateTurn(name, topic, stance, history, isClosing);
    const responseLabel = isClosing ? 'Closing' : `Argument`;
    console.log(`${marker} [${turn}/${total}] ${col(name)} ${responseLabel}:\n${text}\n`);

    history.push({
      role: current === sideA ? 'a' : 'b',
      side: name,
      text,
      turn,
      isClosing,
    });

    current = current === sideA ? sideB : sideA;
    await sleep(800);
  }

  // Judge
  const verdict = await judge(topic, sideA, sideB, history);
  const isA = verdict.winner === sideA;
  const winCol = isA ? bl : o;
  const winMarker = isA ? '🔵' : '🟠';

  console.log(b('\n🏛️  THE VERDICT 🏛️'));
  console.log(d('─'.repeat(65)));
  console.log(`\n  ${winMarker}  ${winCol(b(verdict.winner))} takes the win!\n`);
  console.log(d('👨‍⚖️  Judge\'s reasoning:'));
  console.log(`  ${dim(verdict.reason)}\n`);
  console.log(d('─'.repeat(65) + '\n'));
}

main().catch(console.error);
