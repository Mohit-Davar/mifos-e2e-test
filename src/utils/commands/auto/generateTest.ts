import * as fs from 'fs';

import { createLangchainAgent } from '@/services/ai';
import { createMcpClient } from '@/services/mcp';
import { expectError } from '@/utils/shared/expectError';

export async function generateTest(url: string, filePath: string): Promise<void> {
  const [mcpErr, mcp] = await expectError(createMcpClient());
  if (mcpErr) throw new Error('Failed to connect to Playwright MCP.');

  const { client, tools } = mcp;
  const agent = createLangchainAgent(tools);

  const prompt = `
You are an autonomous Playwright QA engineer.

Goal: explore ${url} using Playwright MCP tools and generate a complete Playwright TypeScript .spec.ts test file.

EXPLORE FIRST
Interact with the app to discover real workflows:
- navigate to ${url}
- type in inputs and submit
- click buttons/links
- hover elements for hidden actions
- double-click editable text
Observe text changes, element counts, visibility, URL changes, and UI state.

TEST DESIGN
Write tests for the core workflows you discover.
Each test must be independent and create its own state.

CODE RULES
- import { test, expect } from '@playwright/test'
- one test.describe block
- test.beforeEach → page.goto("${url}")
- locator priority: getByRole > getByPlaceholder > getByLabel > getByText > CSS
- web-first assertions only:
  await expect(locator).toBeVisible()
  await expect(locator).toHaveCount()
  await expect(locator).toHaveText()
  await expect(locator).toHaveClass()
- never use page.waitForSelector, waitForTimeout, locator.count(), or { force: true }

Output: raw TypeScript only — no markdown fences, no prose.
`;

  const [invokeErr, response] = await expectError(
    agent.invoke({ messages: [{ role: 'user', content: prompt }] })
  );
  await client.close();
  if (invokeErr) throw new Error('Agent failed to generate test code.');

  const res = String(response.messages.at(-1)?.content ?? '');
  const code = res
    .replace(/```typescript/g, '')
    .replace(/```ts/g, '')
    .replace(/```/g, '')
    .trim();

  if (!code) throw new Error('Agent returned empty code.');
  fs.writeFileSync(filePath, code);
}
