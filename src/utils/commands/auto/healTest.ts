import * as fs from 'fs';

import { createLangchainAgent } from '@/services/ai';
import { createMcpClient } from '@/services/mcp';
import { expectError } from '@/utils/shared/expectError';

export async function healTest(filePath: string, errorOutput: string): Promise<void> {
  const brokenCode = fs.readFileSync(filePath, 'utf-8');

  const [mcpErr, mcp] = await expectError(createMcpClient());
  if (mcpErr) throw new Error('Failed to connect to Playwright MCP.');

  const { client, tools } = mcp;
  const agent = createLangchainAgent(tools);

  const prompt = `
You are a Playwright debugging expert with access to a live browser via MCP tools.

Task: Repair the broken Playwright test below. Fix technical failures (broken selectors, DOM changes) without altering the test's original intent.

Process:
1. Analyse the BROKEN SCRIPT to understand what each test is verifying.
2. Use Playwright MCP tools to navigate to the relevant pages and inspect the REAL DOM to find the correct selectors/locators.
3. Fix the failing parts.
4. Do not change what the test is verifying or remove any tests.
5. Use web-first assertions: await expect(locator).toHaveCount(), .toBeVisible(), .toHaveText(). NEVER use page.waitForSelector or locator.count().

Return the entire, complete, fixed test file. The output will overwrite the original file, so the full, corrected is required.
Output: raw TypeScript only — no markdown fences, no prose.

BROKEN SCRIPT:
${brokenCode}

FAILURE DETAILS:
${errorOutput}
`;

  const [invokeErr, response] = await expectError(
    agent.invoke({ messages: [{ role: 'user', content: prompt }] })
  );
  await client.close();
  if (invokeErr) throw new Error(`Heal agent failed: ${invokeErr.message}`);

  const res = String(response.messages.at(-1)?.content ?? '');
  const code = res
    .replace(/```typescript/g, '')
    .replace(/```ts/g, '')
    .replace(/```/g, '')
    .trim();

  fs.writeFileSync(filePath, code);
}
