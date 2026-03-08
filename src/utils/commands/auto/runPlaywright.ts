import { spawnSync } from 'child_process';
import * as path from 'path';

export function runPlaywright(filePath: string): { passed: boolean; output: string } {
  const relPath = path.relative(process.cwd(), filePath).replace(/\\/g, '/');
  const result = spawnSync('npx', ['playwright', 'test', relPath, '--reporter=list'], {
    encoding: 'utf-8',
    cwd: process.cwd(),
    shell: process.platform === 'win32',
  });

  const output = [result.stdout, result.stderr].filter(Boolean).join('\n');
  const passed = result.status === 0;
  return { passed, output };
}
