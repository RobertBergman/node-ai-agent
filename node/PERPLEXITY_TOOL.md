# Perplexity Sonar Pro Search Tool

This document explains how to use the new `PerplexitySearchTool` which demonstrates direct usage of the OpenAI TypeScript library with OpenRouter.ai to access the Perplexity Sonar Pro Search model.

## Overview

The `PerplexitySearchTool` is a new addition to the LLM agent that provides web search capabilities using the Perplexity Sonar Pro Search model. Unlike the existing `SearchTool`, this implementation shows **direct usage of the OpenAI TypeScript library** as requested.

## Key Features

- **Direct OpenAI Library Integration**: Uses `import OpenAI from 'openai'` directly
- **OpenRouter.ai Integration**: Connects to OpenRouter.ai as the API endpoint
- **Perplexity Sonar Pro Search Model**: Accesses the powerful Perplexity search model
- **Configurable Parameters**: Customizable system prompts, temperature, and token limits
- **Enhanced Error Handling**: Specific error messages for common issues
- **Usage Statistics**: Tracks token usage and response metrics

## Usage

### 1. Basic Usage

The tool is automatically registered in all agent variants:

```bash
# Basic agent
npm run dev

# FSM-powered agent
npm run dev:fsm

# Unified agent
npm run dev:unified
```

### 2. Demo Script

Run the dedicated demo to see all features:

```bash
# Run automated demo
npm run demo:perplexity

# Run interactive mode
npm run demo:perplexity:interactive
```

### 3. Agent Commands

When running any agent, you can use these search commands:

```
Search for: latest AI developments
Perplexity search: quantum computing breakthroughs
Use perplexity_search to find climate change solutions
```

## Tool Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `query` | string | ✅ | - | Search query to find current information |
| `system_prompt` | string | ❌ | "You are a helpful research assistant..." | Custom system prompt |
| `temperature` | number | ❌ | 0.2 | Response creativity (0.0-2.0) |
| `max_tokens` | integer | ❌ | 1000 | Maximum response length |

## Code Implementation

Here's the key part of the implementation that shows direct OpenAI library usage:

```typescript
// Direct import of OpenAI library as requested
const OpenAI = (await import('openai')).default;

// Initialize OpenAI client with OpenRouter base URL
const client = new OpenAI({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENROUTER_API_KEY,
});

// Prepare messages for the Perplexity model
const messages: any[] = [
  {
    role: 'system',
    content: systemPrompt,
  },
  {
    role: 'user',
    content: query,
  },
];

// Create completion using the Perplexity Sonar Pro Search model
const completion = await client.chat.completions.create({
  model: 'perplexity/sonar-pro-search',
  messages,
  temperature,
  max_tokens: maxTokens,
  // OpenRouter-specific headers
  extra_headers: {
    'HTTP-Referer': process.env.SITE_URL || 'https://your-app.example.com',
    'X-Title': process.env.SITE_NAME || 'LLM Agent with Perplexity',
  },
});
```

## Environment Variables

Ensure you have the required environment variables set:

```env
OPENROUTER_API_KEY=your_openrouter_api_key_here
SITE_URL=https://your-app.example.com  # Optional
SITE_NAME=Your App Name               # Optional
```

## Error Handling

The tool includes comprehensive error handling for common issues:

- **Authentication Error (401)**: Invalid API key
- **Rate Limit (429)**: Too many requests
- **Payment Required (402)**: Insufficient credits
- **Model Error**: Model not found or accessible
- **General Errors**: Catch-all for other issues

## Comparison with Existing SearchTool

| Feature | SearchTool | PerplexitySearchTool |
|---------|------------|---------------------|
| Library Usage | Indirect via OpenRouterClient | Direct OpenAI import |
| API Integration | Abstracted | Direct API calls |
| Customization | Basic parameters | Full parameter control |
| Error Handling | Basic | Enhanced with specific messages |
| Usage Statistics | None | Token usage tracking |
| System Prompts | Fixed | Customizable |

## Integration Points

The tool is integrated into all agent variants:

1. **Basic Agent** (`src/main.ts`)
2. **FSM Agent** (`src/fsmMain.ts`)
3. **Unified Agent** (`src/unifiedMain.ts`)
4. **Tool Registry** (`src/toolRegistry.ts`)

## Best Practices

1. **API Key Security**: Never commit your API key to version control
2. **Rate Limiting**: Be mindful of API rate limits
3. **Token Management**: Set appropriate `max_tokens` limits
4. **Error Handling**: Always wrap tool calls in try-catch blocks
5. **System Prompts**: Use specific, role-based system prompts for better results

## Testing

To test the tool:

1. Start the agent: `npm run dev`
2. Use search commands like:
   ```
   Search for machine learning trends 2024
   Perplexity search: latest space exploration news
   ```

## Troubleshooting

### Common Issues

1. **"Invalid API key"**: Check your `OPENROUTER_API_KEY` environment variable
2. **"Rate limit exceeded"**: Wait before making more requests
3. **"Insufficient credits"**: Add credits to your OpenRouter account
4. **"Model not found"**: Verify the model name and your account access

### Debug Mode

Set debug environment variables for more verbose output:

```env
DEBUG=openai:*
NODE_ENV=development
```

## Future Enhancements

Potential improvements:

- Streaming responses for real-time search results
- Citation extraction and formatting
- Search result caching
- Multiple search provider support
- Batch search capabilities
- Result summarization options

## License

This tool follows the same MIT license as the main project.