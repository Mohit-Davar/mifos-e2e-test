import chalk from 'chalk';
import { Command } from 'commander';

const program = new Command();

program.name('sniff').description('E2E tests using Playwright MCP').version('1.0.0');

program
  .command('plan')
  .description('Explore a URL and generate a BDD Gherkin (.feature) test plan')
  .requiredOption('-u, --url <url>', 'The target URL to explore')
  .action(async (options) => {
    try {
      const { runPlanCommand } = await import('@/commands/plan.js');
      await runPlanCommand(options.url);
    } catch (error: any) {
      console.error(chalk.redBright('\nError:'), chalk.white(error.message));
      process.exit(1);
    }
  });

program
  .command('generate')
  .description('Generate a Playwright test script from a Gherkin test plan (.feature)')
  .requiredOption('-p, --plan <path>', 'Path to the .feature plan')
  .action(async (options) => {
    try {
      const { runGenerateCommand } = await import('@/commands/generate.js');
      await runGenerateCommand(options.plan);
    } catch (error: any) {
      console.error(chalk.redBright('\nError:'), chalk.white(error.message));
      process.exit(1);
    }
  });

program
  .command('heal')
  .description('Heal a broken Playwright test script')
  .requiredOption('-p, --test <path>', 'Path to the test script')
  .action(async (options) => {
    try {
      const { runHealCommand } = await import('@/commands/heal.js');
      await runHealCommand(options.test);
    } catch (error: any) {
      console.error(chalk.redBright('\nError:'), chalk.white(error.message));
      process.exit(1);
    }
  });

program
  .command('auto')
  .description('Browse a URL, generate tests, run them, and self-heal until they pass')
  .requiredOption('-u, --url <url>', 'The target URL to test')
  .action(async (options) => {
    try {
      const { runAutoCommand } = await import('@/commands/auto.js');
      await runAutoCommand(options.url);
    } catch (error: any) {
      console.error(chalk.redBright('\nError:'), chalk.white(error.message));
      process.exit(1);
    }
  });

program.parse(process.argv);
