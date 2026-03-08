import 'dotenv/config';

import chalk from 'chalk';
import * as fs from 'fs';
import ora from 'ora';

import { createLangchainAgent } from '@/services/ai.js';
import { createMcpClient } from '@/services/mcp.js';
import { expectError } from '@/utils/shared/expectError.js';
import { formatErrors } from '@/utils/shared/formatErrors';
import { runPlaywright } from '@/utils/shared/runPlaywright.js';

const MAX_HEAL_ATTEMPTS = 5;

export async function runHealCommand(file: string) {
  const spinner = ora(chalk.cyan(`Validating test file ${file}`)).start();

  if (!file) {
    spinner.fail(chalk.red('No test file specified'));
    throw new Error('Usage: sniff heal <file>');
  }
  if (!fs.existsSync(file)) {
    spinner.fail(chalk.red('Specified test file does not exist'));
    throw new Error(`Test file "${file}" does not exist.`);
  }

  spinner.text = 'Establishing connection to Playwright MCP';
  const [mcpErr, mcp] = await expectError(createMcpClient());
  if (mcpErr) {
    spinner.fail(chalk.red('Unable to establish connection to Playwright MCP'));
    throw new Error(mcpErr.message);
  }

  const { client, tools } = mcp;
  spinner.text = 'Initialising AI test healing agent';
  const agent = createLangchainAgent(tools);
  let attempt = 0;
  while (attempt < MAX_HEAL_ATTEMPTS) {
    spinner.text = `Executing Playwright test run ${attempt + 1}`;
    const { passed, report } = runPlaywright(file);
    if (passed) {
      spinner.succeed(chalk.green(`Playwright test completed successfully for ${file}`));
      await client.close();
      return;
    }

    const formattedErrors = formatErrors(report);
    spinner.warn(
      chalk.yellow(`Test execution failed. Initiating automated healing attempt ${attempt + 1}`)
    );

    console.log(chalk.dim(formattedErrors));

    const brokenCode = fs.readFileSync(file, 'utf-8');

    const prompt = `
You are a Playwright debugging expert with access to a live browser via MCP.

Goal: Fix the failing Playwright test without changing its intent.

Process:

1. Read the BROKEN SCRIPT and the FAILURE DETAILS to understand the error.
2. Use MCP browser tools to open the real page and inspect the DOM.
3. Fix selectors or interaction steps that no longer match the UI.

Rules:

Preserve intent
- Do not remove tests
- Do not change assertions unless they are logically impossible

Selector rules
Prefer:
1. getByRole
2. getByLabel
3. getByPlaceholder
4. getByText
5. CSS

Never generate:
- aria/... selectors
- XPath
- DOM snapshot references (ref=...)

Stability rules
- Ensure the test creates required state before asserting
- Replace fragile selectors
- Use web-first assertions only

Never use:
- waitForSelector
- waitForTimeout
- locator.count()

Output:
Return the FULL corrected file.

BROKEN SCRIPT:
${brokenCode}

FAILURE DETAILS:
${formattedErrors}

Return raw TypeScript only. No markdown fences, no explanations, no commentary. Just the code.
`;

    spinner.text = `Applying automated healing attempt ${attempt + 1}`;
    const [invokeErr, response] = await expectError(
      agent.invoke({
        messages: [{ role: 'user', content: prompt }],
      })
    );
    if (invokeErr) {
      spinner.fail(chalk.red('AI agent failed to generate a corrected test'));
      await client.close();
      throw new Error(invokeErr.message);
    }

    const res = String(response.messages.at(-1)?.content ?? '');

    const code = res
      .replace(/```typescript/g, '')
      .replace(/```ts/g, '')
      .replace(/```/g, '')
      .trim();

    fs.writeFileSync(file, code);

    console.log(
      chalk.cyan(`Updated test file written. Re-running Playwright test to verify the fix`)
    );
    attempt++;
  }

  spinner.fail(chalk.red(`Automated healing was unsuccessful after ${MAX_HEAL_ATTEMPTS} attempts`));

  await client.close();
}
