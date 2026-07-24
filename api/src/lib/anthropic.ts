// Calls the Claude API. ANTHROPIC_API_KEY is stored as an Azure Static Web
// Apps application setting — never exposed to the browser, only used
// server-side inside these Functions.

interface ClaudeMessage { role: 'user' | 'assistant'; content: any; }

export async function callClaude(system: string, messages: ClaudeMessage[]): Promise<string> {
  const data = await callClaudeRaw(system, messages);
  const textBlock = data.content?.find((b: { type: string }) => b.type === 'text');
  return textBlock?.text ?? "I wasn't able to come up with a response — please try rephrasing.";
}

export interface ToolDefinition {
  name: string;
  description: string;
  input_schema: Record<string, unknown>;
}

// Full raw response (needed for tool-use), used by the propose-and-confirm assistant.
export async function callClaudeRaw(system: string, messages: ClaudeMessage[], tools?: ToolDefinition[]): Promise<any> {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY!,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-6',
      max_tokens: 1500,
      system,
      messages,
      ...(tools ? { tools } : {}),
    }),
  });

  if (!res.ok) {
    throw new Error(`Claude API error: ${res.status} ${await res.text()}`);
  }

  return res.json();
}
