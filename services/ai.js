const Anthropic = require('@anthropic-ai/sdk');

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

/**
 * Generate YouTube video idea suggestions for a given topic.
 * Uses Claude Opus 4.6 with adaptive thinking for high-quality brainstorming.
 * @param {string} topic - The subject or niche to generate ideas for
 * @param {number} count - Number of ideas to generate (default 8)
 * @returns {Promise<Array<{title: string, details: string}>>}
 */
async function generateVideoIdeas(topic, count = 8) {
  const response = await client.messages.create({
    model: 'claude-opus-4-6',
    max_tokens: 3000,
    thinking: { type: 'adaptive' },
    messages: [
      {
        role: 'user',
        content: `You are an expert YouTube content strategist. Generate ${count} compelling YouTube video ideas about the topic: "${topic}".

For each idea provide:
1. A catchy, SEO-optimized title (40–70 characters)
2. A brief description (2–3 sentences) explaining what the video covers and why viewers would want to watch it

Respond ONLY with a valid JSON array. No markdown fences, no extra text. Example format:
[{"title": "...", "details": "..."}]`,
      },
    ],
  });

  const textBlock = response.content.find((b) => b.type === 'text');
  if (!textBlock) throw new Error('No text response from AI');

  try {
    return JSON.parse(textBlock.text);
  } catch {
    // Attempt to extract JSON array from the text if it contains extra content
    const match = textBlock.text.match(/\[[\s\S]*\]/);
    if (match) return JSON.parse(match[0]);
    throw new Error('AI returned invalid JSON');
  }
}

/**
 * Stream an enhanced description for a video idea via Server-Sent Events.
 * Writes SSE-formatted data events directly to the Express response object.
 * @param {string} title - The video idea title
 * @param {string} currentDetails - Existing description (may be empty)
 * @param {object} res - Express response object (must have SSE headers already set)
 */
async function enhanceIdeaDescription(title, currentDetails, res) {
  const stream = client.messages.stream({
    model: 'claude-opus-4-6',
    max_tokens: 1024,
    messages: [
      {
        role: 'user',
        content: `You are a YouTube content coach. Enhance this video idea with a compelling, detailed description.

Title: ${title}
Current description: ${currentDetails || '(none)'}

Write an engaging description (150–200 words) that includes:
- A hook that grabs attention
- What the video covers (key points or talking points)
- Why the viewer should watch (value/benefit)
- A call to action

Write only the description text, no labels or headings.`,
      },
    ],
  });

  for await (const event of stream) {
    if (
      event.type === 'content_block_delta' &&
      event.delta.type === 'text_delta'
    ) {
      res.write(`data: ${JSON.stringify({ text: event.delta.text })}\n\n`);
    }
  }

  res.write('data: [DONE]\n\n');
  res.end();
}

/**
 * Suggest 5 alternative SEO-optimized YouTube titles for an existing idea.
 * @param {string} currentTitle - The current title
 * @param {string} details - Existing description for context
 * @returns {Promise<string[]>} Array of 5 title suggestions
 */
async function suggestTitles(currentTitle, details) {
  const response = await client.messages.create({
    model: 'claude-opus-4-6',
    max_tokens: 512,
    messages: [
      {
        role: 'user',
        content: `You are a YouTube SEO expert. Suggest 5 alternative titles for this video idea.

Current title: ${currentTitle}
Description: ${details || '(none)'}

Requirements:
- Each title should be 40–70 characters
- Vary the styles: question format, how-to, listicle, curiosity gap, direct benefit
- Make them click-worthy and SEO-friendly

Respond ONLY with a valid JSON array of 5 strings. No markdown, no extra text.
Example: ["Title 1", "Title 2", "Title 3", "Title 4", "Title 5"]`,
      },
    ],
  });

  const textBlock = response.content.find((b) => b.type === 'text');
  if (!textBlock) throw new Error('No text response from AI');

  try {
    return JSON.parse(textBlock.text);
  } catch {
    const match = textBlock.text.match(/\[[\s\S]*\]/);
    if (match) return JSON.parse(match[0]);
    throw new Error('AI returned invalid JSON');
  }
}

module.exports = { generateVideoIdeas, enhanceIdeaDescription, suggestTitles };
