/**
 * LLM client implementations.
 *
 * SRP (Single Responsibility Principle):
 * - Each client class handles ONLY one LLM provider
 * - OpenAIClient handles OpenAI API calls
 * - OpenRouterClient handles OpenRouter API calls
 *
 * DIP (Dependency Inversion Principle):
 * - All clients implement the LLMClient interface
 * - High-level code depends on the interface, not concrete implementations
 * - Easy to swap providers without changing other code
 */

import OpenAI from 'openai';
import type {
  ChatCompletionMessageParam,
  ChatCompletionTool,
} from 'openai/resources/chat/completions';
import type { LLMClient } from '../core/protocols.js';

/**
 * SRP: Handles ONLY OpenAI API calls
 */
export class OpenAIClient implements LLMClient {
  private client: OpenAI;
  private model: string;

  constructor(model = 'gpt-4o-mini', apiKey?: string) {
    this.client = new OpenAI({ apiKey });
    this.model = model;
  }

  async complete(
    messages: ChatCompletionMessageParam[],
    tools: ChatCompletionTool[]
  ) {
    return this.client.chat.completions.create({
      model: this.model,
      messages,
      tools,
    });
  }
}

/**
 * SRP: Handles ONLY OpenRouter API calls
 */
export class OpenRouterClient implements LLMClient {
  private client: OpenAI;
  private model: string;
  private siteUrl?: string;
  private siteName?: string;

  constructor(options: {
    model?: string;
    apiKey?: string;
    siteUrl?: string;
    siteName?: string;
  } = {}) {
    const {
      model = 'moonshotai/kimi-k2-thinking',
      apiKey,
      siteUrl,
      siteName,
    } = options;

    this.client = new OpenAI({
      baseURL: 'https://openrouter.ai/api/v1',
      apiKey: apiKey || process.env.OPENROUTER_API_KEY,
    });

    this.model = model;
    this.siteUrl = siteUrl;
    this.siteName = siteName;
  }

  async complete(
    messages: ChatCompletionMessageParam[],
    tools: ChatCompletionTool[]
  ) {
    const extraHeaders: Record<string, string> = {};

    if (this.siteUrl) {
      extraHeaders['HTTP-Referer'] = this.siteUrl;
    }

    if (this.siteName) {
      extraHeaders['X-Title'] = this.siteName;
    }

    return this.client.chat.completions.create({
      model: this.model,
      messages,
      tools,
      // @ts-expect-error - OpenRouter specific headers
      extra_headers: Object.keys(extraHeaders).length > 0 ? extraHeaders : undefined,
      extra_body: {},
    });
  }
}
