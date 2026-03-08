import 'dotenv/config';

import chalk from 'chalk';
import ora from 'ora';
import * as path from 'path';

import { generateTest } from '@/utils/commands/auto/generateTest';
import { healTest } from '@/utils/commands/auto/healTest';
import { runPlaywright } from '@/utils/commands/auto/runPlaywright';
import { expectError } from '@/utils/shared/expectError.js';
import { ensureDir, getSniffPaths, urlToFilename } from '@/utils/shared/filePath.js';
import { loadConfig } from '@/utils/shared/readConfig.js';

export async function runAutoCommand(url: string) {
  if (!url) throw new Error('Usage: sniff auto --url <url>');

  // Config & paths
  const { maxHealAttempts: MAX_HEAL_ATTEMPTS } = loadConfig();
  const sniffPaths = getSniffPaths();
  const filePath = path.join(sniffPaths.TESTS, `${urlToFilename(url)}.spec.ts`);
  ensureDir(sniffPaths.TESTS);

  // Generate test file
  const genSpinner = ora(chalk.cyan(`[1/3] Exploring ${url} and generating tests...`)).start();
  const [genErr] = await expectError(generateTest(url, filePath));
  if (genErr) {
    genSpinner.fail(chalk.red('Failed to generate test.'));
    throw new Error(genErr.message);
  }
  genSpinner.succeed(chalk.green(`[1/3] Test generated → ${filePath}`));

  // Run tests with healing attempts
  for (let attempt = 0; attempt <= MAX_HEAL_ATTEMPTS; attempt++) {
    const isFirstRun = attempt === 0;
    const runLabel = isFirstRun
      ? `[2/3] Running tests...`
      : `[3/3] Re-running after heal ${attempt}/${MAX_HEAL_ATTEMPTS}...`;

    const runSpinner = ora(chalk.cyan(runLabel)).start();
    const { passed, output } = runPlaywright(filePath);
    if (passed) {
      runSpinner.succeed(chalk.bold.green('All tests passed! ✓'));
      console.log(chalk.dim(output));
      return;
    }
    runSpinner.fail(chalk.yellow('Tests failed.'));
    console.log(chalk.dim(output));

    if (attempt === MAX_HEAL_ATTEMPTS) break;

    // Heal broken tests before next retry
    const healSpinner = ora(
      chalk.cyan(`[3/3] Healing broken tests (${attempt + 1}/${MAX_HEAL_ATTEMPTS})...`)
    ).start();
    const [healErr] = await expectError(healTest(filePath, output));
    if (healErr) {
      healSpinner.fail(chalk.red(`Heal failed: ${healErr.message}`));
      process.exit(1);
    }
    healSpinner.succeed(chalk.green('Healed — retrying tests...'));
  }

  // All heal attempts exhausted
  console.error(
    chalk.redBright(`\nCould not fix all tests after ${MAX_HEAL_ATTEMPTS} heal attempts.`)
  );
  console.error(chalk.white(`Test file saved at: ${filePath}`));
  process.exit(1);
}
