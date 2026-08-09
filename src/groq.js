const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MODEL = 'llama-3.3-70b-versatile';

function getApiKey() {
  const key = import.meta.env.VITE_GROQ_API_KEY;
  if (!key || key === 'your_groq_api_key_here') {
    throw new Error('Please set your Groq API key in the .env file (VITE_GROQ_API_KEY)');
  }
  return key;
}

export async function callGroq(systemPrompt, userMessage = '') {
  const apiKey = getApiKey();
  const messages = [{ role: 'system', content: systemPrompt }];
  if (userMessage) {
    messages.push({ role: 'user', content: userMessage });
  }

  const res = await fetch(GROQ_API_URL, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: MODEL,
      messages,
      temperature: 0.3,
      max_tokens: 2048,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Groq API error (${res.status}): ${err}`);
  }

  const data = await res.json();
  return data.choices[0].message.content.trim();
}

/**
 * Safely parse JSON from Groq response, stripping markdown code fences if present.
 */
export function parseGroqJSON(raw) {
  let cleaned = raw.trim();
  // Strip markdown code fences like ```json ... ``` or ``` ... ```
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*\n?/, '').replace(/\n?```\s*$/, '');
  }
  return JSON.parse(cleaned);
}
