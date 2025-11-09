/**
 * Tool execution logic.
 *
 * SRP (Single Responsibility Principle):
 * - This class has ONE job: execute tool calls from the LLM
 *
 * OCP (Open/Closed Principle):
 * - Can add new tools without modifying this class
 * - Just register them in the ToolRegistry
 */

import type { ChatCompletionMessageToolCall } from 'openai/resources/chat/completions';
import type { ToolRegistry } from './toolRegistry.js';

/**
 * OCP: Can add new tools without modifying this class
 */
export class ToolExecutor {
  constructor(private registry: ToolRegistry) {}

  /** Execute a tool call */
  async execute(toolCall: ChatCompletionMessageToolCall): Promise<{
    toolCallId: string;
    role: 'tool';
    name: string;
    content: string;
  }> {
    const functionName = toolCall.function.name;
    const functionArgs = JSON.parse(toolCall.function.arguments);

    console.log(`Tool call: ${functionName}`, functionArgs);

    const tool = this.registry.get(functionName);
    let result: string;

    if (!tool) {
      result = `Unknown function: ${functionName}`;
    } else {
      result = await tool.execute(functionArgs);
    }

    return {
      toolCallId: toolCall.id,
      role: 'tool',
      name: functionName,
      content: result,
    };
  }
}
