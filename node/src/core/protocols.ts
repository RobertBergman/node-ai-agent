/**
 * Protocol definitions for the agent system.
 *
 * ISP (Interface Segregation Principle):
 * - Minimal interfaces that define only what's necessary
 * - Tools and LLM clients only need to implement what they use
 */

import type { ChatCompletionMessageParam, ChatCompletionTool } from 'openai/resources/chat/completions';

/**
 * Tool interface - defines minimal interface for all tools
 */
export interface Tool {
  /** Tool name for registration */
  readonly name: string;

  /** What this tool does */
  readonly description: string;

  /** OpenAI function parameters schema */
  readonly parameters: Record<string, unknown>;

  /** Execute the tool with given arguments */
  execute(args: Record<string, unknown>): Promise<string> | string;
}

/**
 * LLM Client interface - enables swapping providers
 */
export interface LLMClient {
  /**
   * Call the LLM API
   * @param messages - Conversation messages
   * @param tools - Available tools
   */
  complete(
    messages: ChatCompletionMessageParam[],
    tools: ChatCompletionTool[]
  ): Promise<any>;
}
