# Sniff: E2E Testing Agent

**Sniff is a command-line agent that autonomously writes, runs, and heals end-to-end tests for your web applications. Give it a URL, and it delivers a robust Playwright test suite.**

It leverages LLMs and the Playwright MCP to act as a QA engineer, capable of understanding application behavior, designing test cases, and fixing broken tests on the fly.

---

## Demo:
![Sniff Demo](./sniff/photos/demo.png)
### Example Generated files

- Test Plan: [`sniff/plans/demo-playwright-dev-todomvc.feature`](./sniff/plans/demo-playwright-dev-todomvc.feature)
- Playwright Test → [`sniff/test/demo-playwright-dev-todomvc.spec.ts`](./sniff/tests/demo-playwright-dev-todomvc.spec.ts)

---

## Features

- **`plan` mode:** The AI explores your application and outputs a detailed test plan in Gherkin (`.feature`) format, providing a human-readable document of the intended test coverage.
- **`generate` mode:** Automatically convert a Gherkin test plan into a fully functional Playwright test script (`.spec.ts`).
- **`heal` mode:** Point the agent at a broken Playwright test file. It automatically runs the test, analyses the structured JSON error report, and enters a loop until the test is fully stabilised.
- **`auto` mode:** Provide a URL and let the AI agent explore the application, generate Playwright tests, and loop through running and healing them until they pass.
- **Browser Interaction via MCP:** Uses the Multi-Agent Collaboration Protocol (MCP) to give the AI agent direct, real-time control over a Playwright browser instance for intelligent exploration and debugging.
- **Configurable:** Configure the AI model, output directories, and healing attempts via a `sniff.config.json` file.

---

## Architecture

Sniff operates as a bridge between an AI Agent and a live browser instance.

### The Data Flow

When you run a command, here is what happens under the hood:

#### 1. `sniff plan`

- **Input:** A target URL.
- **Process:** The LangChain agent connects to the Playwright MCP server. It physically navigates to the URL, types in inputs, and clicks buttons to reveal hidden states.
- **Output:** After exploring, it maps the business logic into a human-readable Gherkin \`.feature\` file saved to your \`plans/\` directory.

#### 2. `sniff generate`

- **Input:** A Gherkin \`.feature\` file.
- **Process:** The agent reads the BDD steps and converts them directly into resilient Playwright TypeScript code, specifically prioritizing web-first assertions (e.g., \`toHaveCount\`).
- **Output:** A standalone Playwright \`.spec.ts\` file saved to your \`tests/\` directory.

#### 3. `sniff heal`

- **Input:** A broken \`.spec.ts\` file and the error output from the Playwright test runner.
- **Process:** The agent uses Playwright MCP to connect to a live browser, navigates to the failing page, and inspects the _real DOM_ to find the correct locators to replace the broken ones.
- **Output:** The agent overwrites the broken \`.spec.ts\` file with the corrected code.

#### 4. `sniff auto`

- **Input:** A target URL.
- **Process (Orchestrator):**
  1. **Explore & Generate:** The agent uses MCP to explore the page and autonomously generates a full \`.spec.ts\` file.
  2. **Execute:** It runs \`playwright test\` as a background process and captures any errors.
  3. **Heal Loop:** If tests fail, it feeds the error log back into the agent (with MCP live DOM access) to fix the code. This Run ↔ Heal loop continues up to \`MAX_HEAL_ATTEMPTS\`.
- **Output:** A highly resilient, passing Playwright \`.spec.ts\` file.

---

## Getting Started

### Prerequisites

- [Bun](https://bun.sh/)
- An OpenAI API key

### Installation

Clone the repository and install the dependencies:

```sh
git clone https://github.com/your-repo/sniff.git
cd sniff
bun install
```

### Configuration

Create a `.env` file in the root of the project and add your OpenAI API key:

```env
OPENAI_API_KEY="sk-..."
```

You can also create a `sniff.config.json` file in the root of your project to customize Sniff's behavior.

**`sniff.config.json` (optional):**

```json
{
  "model": "gpt-4o",
  "outputDir": "sniff",
  "planDir": "plans",
  "testDir": "tests",
  "maxHealAttempts": 5
}
```

### Running the MCP Server

Sniff requires the Playwright MCP server to be running in a separate terminal. This server acts as the bridge between the AI agent and the browser.

```sh
bunx @playwright/mcp@latest --port 8931
```

---

## Usage

```sh
bun link
```

### `auto`

```sh
sniff auto --url <your-url>
```

### `heal`

```sh
sniff heal --test sniff/tests/broken-test.spec.ts
```

### `plan`

```sh
sniff plan --url <your-url>
```

### `generate`

```sh
sniff generate --plan sniff/plans/example.feature
```

---
