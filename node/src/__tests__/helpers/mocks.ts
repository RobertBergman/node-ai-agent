/**
 * Test helpers and mocks
 */

import type { LLMClient } from '../../core/protocols.js';
import type { Tool } from '../../core/protocols.js';
import type { ChatCompletionMessageParam, ChatCompletionTool } from 'openai/resources/chat/completions';

/**
 * Mock LLM Client for testing
 */
export class MockLLMClient implements LLMClient {
  public callCount = 0;
  public lastMessages: ChatCompletionMessageParam[] = [];
  public lastTools: ChatCompletionTool[] = [];
  public mockResponse: any;
  private responseQueue: any[] = [];

  constructor(mockResponse?: any) {
    this.mockResponse = mockResponse || {
      choices: [
        {
          message: {
            role: 'assistant',
            content: 'Mock response',
          },
        },
      ],
    };
  }

  async complete(
    messages: ChatCompletionMessageParam[],
    tools: ChatCompletionTool[]
  ): Promise<any> {
    this.callCount++;
    this.lastMessages = messages;
    this.lastTools = tools;

    // If there's a queued response, use and remove it
    if (this.responseQueue.length > 0) {
      return this.responseQueue.shift();
    }

    return this.mockResponse;
  }

  setMockResponse(response: any): void {
    this.mockResponse = response;
  }

  queueResponse(response: any): void {
    this.responseQueue.push(response);
  }
}

/**
 * Mock Tool for testing
 */
export class MockTool implements Tool {
  readonly name: string;
  readonly description: string;
  readonly parameters: Record<string, unknown>;
  public executeCallCount = 0;
  public lastArgs: Record<string, unknown> = {};
  private mockResult: string;

  constructor(
    name = 'mock_tool',
    description = 'A mock tool for testing',
    mockResult = 'mock result'
  ) {
    this.name = name;
    this.description = description;
    this.parameters = {
      type: 'object',
      properties: {
        test_param: { type: 'string', description: 'Test parameter' },
      },
      required: [],
    };
    this.mockResult = mockResult;
  }

  async execute(args: Record<string, unknown>): Promise<string> {
    this.executeCallCount++;
    this.lastArgs = args;
    return this.mockResult;
  }

  setMockResult(result: string): void {
    this.mockResult = result;
  }
}

/**
 * Create a mock tool call object
 */
export function createMockToolCall(
  name: string,
  args: Record<string, unknown> = {},
  id = 'mock_tool_call_id'
) {
  return {
    id,
    type: 'function' as const,
    function: {
      name,
      arguments: JSON.stringify(args),
    },
  };
}

/**
 * Create a mock LLM response with tool calls
 */
export function createMockResponseWithTools(toolCalls: any[]) {
  return {
    choices: [
      {
        message: {
          role: 'assistant',
          content: null,
          tool_calls: toolCalls,
        },
      },
    ],
  };
}

/**
 * Create a mock LLM response without tool calls
 */
export function createMockResponse(content: string) {
  return {
    choices: [
      {
        message: {
          role: 'assistant',
          content,
        },
      },
    ],
  };
}
