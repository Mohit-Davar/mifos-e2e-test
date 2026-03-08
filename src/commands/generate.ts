import 'dotenv/config';

import chalk from 'chalk';
import * as fs from 'fs';
import ora from 'ora';
import * as path from 'path';

import { callLLM } from '@/services/ai.js';
import { expectError } from '@/utils/shared/expectError.js';
import { ensureDir, getSniffPaths } from '@/utils/shared/filePath.js';

export async function runGenerateCommand(planPath: string) {
  const sniffPaths = getSniffPaths();
  const spinner = ora(chalk.cyan(`Reading test plan ${planPath}...`)).start();

  if (!fs.existsSync(planPath)) {
    spinner.fail(chalk.red('Plan file not found.'));
    throw new Error(`Plan file "${planPath}" does not exist.`);
  }

  const planFileContent = fs.readFileSync(planPath, 'utf-8');

  const prompt = `
Convert the Gherkin test plan into one Playwright TypeScript .spec.ts file.

Rules:

Structure
- One test.describe block
- Background steps → test.beforeEach()
- Each Scenario → test()

Selectors (strict priority)
1. page.getByRole()
2. page.getByLabel()
3. page.getByPlaceholder()
4. page.getByText()
5. CSS locator

Never generate:
- aria/... selectors
- DOM snapshot refs (ref=e23)
- XPath

Assertions
- Use Playwright web-first assertions only
- await expect(locator).toBeVisible()
- await expect(locator).toHaveText()
- await expect(locator).toHaveCount()

Never use:
- page.waitForSelector
- waitForTimeout
- locator.count()

Test stability
1. Every test must create the state it needs (items, search results, etc).
2. Never assume data already exists.
3. After performing actions, assert the visible result.

Output:
Raw TypeScript only. No markdown fences, no explanations, no commentary. Just the code.

GHERKIN:
${planFileContent}
`;

  spinner.text = chalk.cyan('AI is generating Playwright test from plan...');
  const [invokeErr, res] = await expectError(callLLM(prompt));
  if (invokeErr) {
    spinner.fail(chalk.red('Failed to generate test code.'));
    throw new Error(invokeErr.message);
  }
  // Extract code from markdown fences if present, otherwise use raw response
  const match = res.match(/```(?:typescript|ts)\s*([\s\S]*?)```/);
  const code =
    match && match[1]
      ? match[1].trim()
      : res
          .replace(/```typescript/g, '')
          .replace(/```ts/g, '')
          .replace(/```/g, '')
          .trim();

  ensureDir(sniffPaths.TESTS);

  // Use the plan filename as base, but ensure it goes into sniff/tests
  const planBaseName = path.basename(planPath, '.feature');
  const fileName = `${planBaseName}.spec.ts`;
  const filePath = path.join(sniffPaths.TESTS, fileName);

  fs.writeFileSync(filePath, code);
  spinner.succeed(
    chalk.bold.green(
      `Generated the test file → ${sniffPaths.OUTPUT_DIR}/${sniffPaths.TEST_DIR}/${fileName}`
    )
  );
}
