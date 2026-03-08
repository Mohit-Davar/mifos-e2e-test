import * as fs from 'fs';
import * as path from 'path';

export interface SniffConfig {
  model: string;
  outputDir: string;
  planDir: string;
  testDir: string;
  maxHealAttempts: number;
}

const DEFAULT_CONFIG: SniffConfig = {
  model: 'gpt-4o',
  outputDir: 'sniff',
  planDir: 'plans',
  testDir: 'tests',
  maxHealAttempts: 5,
};

export function loadConfig(): SniffConfig {
  const configPath = path.join(process.cwd(), 'sniff.config.json');
  if (!fs.existsSync(configPath)) {
    return DEFAULT_CONFIG;
  }
  try {
    const fileContent = fs.readFileSync(configPath, 'utf-8');
    const userConfig = JSON.parse(fileContent);
    return {
      ...DEFAULT_CONFIG,
      ...userConfig,
    };
  } catch (error) {
    return DEFAULT_CONFIG;
  }
}
