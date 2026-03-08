import 'dotenv/config';

import chalk from 'chalk';
import * as fs from 'fs';
import ora from 'ora';
import * as path from 'path';

import { createLangchainAgent } from '@/services/ai.js';
import { createMcpClient } from '@/services/mcp.js';
import { expectError } from '@/utils/shared/expectError.js';
import { ensureDir, getSniffPaths, urlToFilename } from '@/utils/shared/filePath.js';

export async function runPlanCommand(url: string) {
  const sniffPaths = getSniffPaths();
  const spinner = ora(chalk.cyan('Exploring website and generating test plan...')).start();

  if (!url) {
    spinner.fail(chalk.red('No URL provided.'));
    throw new Error('Usage: sniff plan --url <url>');
  }

  const [mcpErr, mcp] = await expectError(createMcpClient()); // Connect MCP
  if (mcpErr) {
    spinner.fail(chalk.red('Failed to connect to Playwright MCP.'));
    throw new Error(mcpErr.message);
  }

  const { client, tools } = mcp;
  const agent = createLangchainAgent(tools);
  const prompt = `
You are a Senior QA Automation Engineer.Your job is to thoroughly explore ${url} and output a BDD test plan in Gherkin(.feature) format.

CRITICAL INSTRUCTIONS FOR EXPLORING THE APP:
You CANNOT just look at the DOM and guess what the app does.You MUST interact with it physically using the Playwright MCP tools:
1. Navigate to the page.
2. ACTUALLY type into inputs and press Enter / Click submit to see what happens.
3. ACTUALLY click buttons to see how the UI changes.
4. ACTUALLY hover over new elements to see if hidden buttons(like 'delete' or 'edit' icons) appear.
5. ACTUALLY double - click text to see if it turns into an editable input.
6. Map out and test the primary business logic. For example: if it's an e-commerce site, try adding items to a cart; if it's a content platform, try searching or reading; if it requires auth, try logging in.

ONLY AFTER you have physically tested every feature, write the test plan.Map every distinct user workflow you discovered and output ONLY a single \`\`\`gherkin block. Use standard Gherkin keywords (Feature, Background, Scenario, Given, When, Then, And).

Provide concrete, explicit values in your steps:

\`\`\`gherkin
Feature: Core functionality of ${url}
  As a user I want to interact with the main features

  Background:
    Given the user navigates to "${url}"

  Scenario: User Login
    When the user fills the "Email" field with "user@example.com"
    And the user fills the "Password" field with "password123"
    And the user clicks the "Login" button
    Then the user should see the "Dashboard" heading
    And the URL should contain "/dashboard"

  Scenario: Search for a product
    When the user fills the "Search" placeholder with "Wireless Headphones"
    And the user presses the "Enter" key
    Then a list of search results should be visible
    And at least 1 result should be visible
\`\`\`

Rules:
1. Every Scenario must be independent. Use 'Given' steps to set up required state (e.g., logging in before visiting a profile page).
2. Use exact literal values from the real page (e.g., actual placeholder text, exact labels) wrapped in quotes.
3. Make assertions ('Then' steps) specific: mention expected counts, visibility, or specific text/URL changes.
`;

  const [invokeErr, response] = await expectError(
    agent.invoke({
      messages: [{ role: 'user', content: prompt }],
    })
  );
  if (invokeErr) {
    spinner.fail(chalk.red('Failed to generate test plan.'));
    await client.close();
    throw new Error(invokeErr.message);
  }

  const res = String(response.messages.at(-1)?.content ?? '');

  // Extract strictly the Gherkin content from markdown code blocks
  const match = res.match(/```(?:gherkin|feature)\s*([\s\S]*?)```/);
  const gherkin = match && match[1] ? match[1].trim() : res.trim();

  if (!gherkin) {
    spinner.fail(chalk.red('Failed to extract Gherkin from agent response.'));
    await client.close();
    throw new Error('Invalid format returned by agent.');
  }

  ensureDir(sniffPaths.PLANS);
  const baseName = urlToFilename(url);
  const fileName = `${baseName}.feature`;
  const filePath = path.join(sniffPaths.PLANS, fileName);

  fs.writeFileSync(filePath, gherkin);
  spinner.succeed(
    chalk.bold.green(
      `Test plan generated successfully → ${sniffPaths.OUTPUT_DIR}/${sniffPaths.PLAN_DIR}/${fileName}`
    )
  );
  await client.close();
}
