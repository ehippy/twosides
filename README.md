# Twosides 🏛️

A CLI tool that harnesses two LLMs to hold structured debates on any topic.

## Overview

Twosides orchestrates an AI-powered debate between two language models, assigning them opposing stances on a given topic. The models argue back and forth in multiple rounds, then an impartial judge deliberates and declares a winner.

### How It Works

1. **Topic Input** - You provide a debate topic
2. **Side Assignment** - An LLM assigns one-line stances to "Side A" (Pro) and "Side B" (Con)
3. **Argument Rounds** - Models take turns presenting arguments, responding to each other's points
4. **Closing Statements** - Each side delivers a final summary
5. **Verdict** - A judge LLM evaluates both sides and declares a winner with reasoning

## Features

- ✅ Configurable number of argument rounds (2-10)
- ✅ Automatic side assignment by AI
- ✅ Turn-based debate format with memory of previous arguments
- ✅ Closing statements for both sides
- ✅ Impartial judging with detailed reasoning
- ✅ Color-coded terminal output for easy reading

## Installation

```bash
git clone https://github.com/yourusername/twosides.git
cd twosides
npm install
```

## Configuration

Edit the constants at the top of `index.js`:

```javascript
const NEURALFORGE = 'http://neuralforge:13305/v1';  // Your OpenAI-compatible API endpoint
const MODEL = 'Qwen3.6-35B-A3B-GGUF';               // Model name
```

## Usage

```bash
node index.js
```

### Example Session

```
🎤  Enter a debate topic (or "topic / 3" to set rounds): Should social media be banned for teens?

⚖️  Assigning sides...
```

The tool will then display:

```
🏛️  TWOSIDES DEBATE 🏛️
═══════════════════════════════════════════════════════════════════════
  Topic: "Should social media be banned for teens?"
  4 argument round(s)  •  1 closing per side  •  6 total turns
  🔵 Side A: Teens need protection from harm   vs   🟠 Side B: Teens need digital literacy skills
  🪙 Coin flip: Side A goes first!
═══════════════════════════════════════════════════════════════════════

🔵 [1/6] Side A Arg 1...
[Side A presents opening argument]

🟠 [2/6] Side B Arg 1...
[Side B responds]

... (continues for all rounds)

📢  CLOSING STATEMENTS  📢

🔵 [5/6] Side A Closing...
[Final summary]

🟠 [6/6] Side B Closing...
[Final summary]

🏛️  THE VERDICT 🏛️
─────────────────────────────────────────────────────────────────────

  🔵  Side A takes the win!

👨‍⚖️  Judge's reasoning:
  Side A presented stronger evidence about mental health risks...
```

## Customization

### Change the Number of Rounds

Enter your topic with a slash and number:

```
🎤  Enter a debate topic (or "topic / 3" to set rounds): Topic / 5
```

The number is clamped between 2-10 rounds.

### Modify Colors

Edit the ANSI color constants at the top of `index.js`:

```javascript
const BLUE = '\x1b[34m';
const ORANGE = '\x1b[38;5;208m';
// etc.
```

## Dependencies

- `openai` (v7.4.0) - API client for LLM interactions
- `chalk` (v6.0.0) - Terminal styling

## Requirements

- Node.js (v16+)
- Access to an OpenAI-compatible API endpoint (e.g., NeuralForge, vLLM, OpenAI API)

## License

MIT © fj
