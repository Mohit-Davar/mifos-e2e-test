import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function runPlaywright(filePath: string): { passed: boolean; report: any } {
  const relPath = path.relative(process.cwd(), filePath).replace(/\\/g, '/');
  const reportPath = path.join(process.cwd(), 'sniff-report.json');

  spawnSync('npx', ['playwright', 'test', relPath, `--reporter=json`, `--output=${reportPath}`], {
    encoding: 'utf-8',
    cwd: process.cwd(),
    shell: process.platform === 'win32',
  });

  try {
    if (!fs.existsSync(reportPath)) {
      throw new Error('Playwright report file was not generated.');
    }
    const reportContent = fs.readFileSync(reportPath, 'utf-8');
    const report = JSON.parse(reportContent);
    const passed = report.stats.failures === 0;
    return { passed, report };
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e);
    return {
      passed: false,
      report: {
        stats: { failures: 1 },
        errors: [{ message: 'Failed to run tests or parse report.', value: error }],
      },
    };
  }
}
