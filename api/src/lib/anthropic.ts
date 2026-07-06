// Calls the Claude API. ANTHROPIC_API_KEY is stored as an Azure Static Web
// Apps application setting — never exposed to the browser, only used
// server-side inside these Functions.

interface ClaudeMessage { role: 'user' | 'assistant'; content: string; }

export async function callClaude(system: string, messages: ClaudeMessage[]): Promise<string> {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY!,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-6',
      max_tokens: 1000,
      system,
      messages,
    }),
  });

  if (!res.ok) {
    throw new Error(`Claude API error: ${res.status} ${await res.text()}`);
  }

  const data = await res.json();
  const textBlock = data.content?.find((b: { type: string }) => b.type === 'text');
  return textBlock?.text ?? "I wasn't able to come up with a response — please try rephrasing.";
}
