import { createAgent } from 'langchain';

import { loadConfig } from '@/utils/shared/readConfig.js';
import { ChatOpenAI } from '@langchain/openai';

export function createLangchainAgent(tools: any[]) {
  const config = loadConfig();
  const agent = createAgent({
    model: config.model,
    tools,
  });

  return agent;
}

export async function callLLM(prompt: string) {
  const config = loadConfig();
  const llm = new ChatOpenAI({
    model: config.model,
    temperature: 0,
  });

  const response = await llm.invoke(prompt);
  return String(response.content ?? '');
}
