const Groq = require('groq-sdk');

const client = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

// Llama 3.3 70B: free on Groq, 14,400 req/day, excellent quality
const MODEL = 'llama-3.3-70b-versatile';

/**
 * Generate YouTube video idea suggestions for a given topic.
 * @param {string} topic
 * @param {number} count
 * @returns {Promise<Array<{title: string, details: string}>>}
 */
async function generateVideoIdeas(topic, count = 8) {
  const response = await client.chat.completions.create({
    model: MODEL,
    messages: [
      {
        role: 'system',
        content: 'You are an expert YouTube content strategist. Respond only with valid JSON — no markdown fences, no extra text.',
      },
      {
        role: 'user',
        content: `Generate ${count} compelling YouTube video ideas about: "${topic}".

For each idea provide:
1. A catchy, SEO-optimized title (40–70 characters)
2. A brief description (2–3 sentences) explaining what the video covers and why viewers would watch it

Respond ONLY with a JSON array. Example:
[{"title": "...", "details": "..."}]`,
      },
    ],
  });

  const text = response.choices[0]?.message?.content || '[]';

  try {
    return JSON.parse(text);
  } catch {
    const match = text.match(/\[[\s\S]*\]/);
    if (match) return JSON.parse(match[0]);
    throw new Error('AI returned invalid JSON');
  }
}

/**
 * Stream an enhanced description for a video idea via Server-Sent Events.
 * @param {string} title
 * @param {string} currentDetails
 * @param {object} res - Express response object (SSE headers already set)
 */
async function enhanceIdeaDescription(title, currentDetails, res) {
  const stream = await client.chat.completions.create({
    model: MODEL,
    stream: true,
    messages: [
      {
        role: 'system',
        content: 'You are a YouTube content coach. Write only the description text — no labels, no headings.',
      },
      {
        role: 'user',
        content: `Enhance this video idea with a compelling description.

Title: ${title}
Current description: ${currentDetails || '(none)'}

Write an engaging description (150–200 words) that includes:
- A hook that grabs attention
- Key points the video will cover
- Why the viewer should watch (value/benefit)
- A call to action`,
      },
    ],
  });

  for await (const chunk of stream) {
    const text = chunk.choices[0]?.delta?.content || '';
    if (text) {
      res.write(`data: ${JSON.stringify({ text })}\n\n`);
    }
  }

  res.write('data: [DONE]\n\n');
  res.end();
}

/**
 * Suggest 5 alternative SEO-optimized YouTube titles.
 * @param {string} currentTitle
 * @param {string} details
 * @returns {Promise<string[]>}
 */
async function suggestTitles(currentTitle, details) {
  const response = await client.chat.completions.create({
    model: MODEL,
    messages: [
      {
        role: 'system',
        content: 'You are a YouTube SEO expert. Respond only with valid JSON — no markdown fences, no extra text.',
      },
      {
        role: 'user',
        content: `Suggest 5 alternative titles for this video idea.

Current title: ${currentTitle}
Description: ${details || '(none)'}

Requirements:
- Each title 40–70 characters
- Vary styles: question, how-to, listicle, curiosity gap, direct benefit
- Click-worthy and SEO-friendly

Respond ONLY with a JSON array of 5 strings.
Example: ["Title 1", "Title 2", "Title 3", "Title 4", "Title 5"]`,
      },
    ],
  });

  const text = response.choices[0]?.message?.content || '[]';

  try {
    return JSON.parse(text);
  } catch {
    const match = text.match(/\[[\s\S]*\]/);
    if (match) return JSON.parse(match[0]);
    throw new Error('AI returned invalid JSON');
  }
}

module.exports = { generateVideoIdeas, enhanceIdeaDescription, suggestTitles };
