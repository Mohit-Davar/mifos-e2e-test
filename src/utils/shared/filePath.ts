import * as fs from 'fs';
import * as path from 'path';

import { loadConfig } from '@/utils/shared/readConfig';

export function ensureDir(dirPath: string) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

export function urlToFilename(url: string): string {
  try {
    const { hostname, pathname } = new URL(url);
    const host = hostname.replace(/^www\./, '').replace(/\./g, '-');
    let path = pathname.replace(/\/$/, '').replace(/\//g, '-');

    if (path === '' || path === '/') return host;
    if (path.startsWith('-')) {
      path = path.substring(1); // Remove leading dash if present
    }
    return `${host}-${path}`;
  } catch {
    return url.replace(/[^a-z0-9]/gi, '-').toLowerCase();
  }
}

export function getSniffPaths() {
  const config = loadConfig();
  return {
    PLANS: path.join(process.cwd(), config.outputDir, config.planDir),
    TESTS: path.join(process.cwd(), config.outputDir, config.testDir),
    OUTPUT_DIR: config.outputDir,
    PLAN_DIR: config.planDir,
    TEST_DIR: config.testDir,
  };
}
