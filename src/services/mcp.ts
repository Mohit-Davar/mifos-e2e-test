import { MultiServerMCPClient } from '@langchain/mcp-adapters';

export async function createMcpClient() {
  const client = new MultiServerMCPClient({
    playwright: {
      url: 'http://localhost:8931/mcp',
    },
  });

  const tools = await client.getTools();
  return { client, tools };
}
