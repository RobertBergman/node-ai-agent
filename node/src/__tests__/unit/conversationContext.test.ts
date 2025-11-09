/**
 * Unit tests for ConversationContext
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { ConversationContext } from '../../core/context.js';

describe('ConversationContext', () => {
  let context: ConversationContext;

  beforeEach(() => {
    context = new ConversationContext();
  });

  describe('addUserMessage', () => {
    it('should add a user message', () => {
      context.addUserMessage('Hello');

      const messages = context.getMessages();
      expect(messages).toHaveLength(1);
      expect(messages[0]).toEqual({
        role: 'user',
        content: 'Hello',
      });
    });

    it('should add multiple user messages in order', () => {
      context.addUserMessage('First message');
      context.addUserMessage('Second message');

      const messages = context.getMessages();
      expect(messages).toHaveLength(2);
      expect(messages[0].content).toBe('First message');
      expect(messages[1].content).toBe('Second message');
    });
  });

  describe('addAssistantMessage', () => {
    it('should add an assistant message', () => {
      const assistantMessage = {
        role: 'assistant' as const,
        content: 'Hello, how can I help?',
      };

      context.addAssistantMessage(assistantMessage);

      const messages = context.getMessages();
      expect(messages).toHaveLength(1);
      expect(messages[0]).toEqual(assistantMessage);
    });

    it('should add assistant message with tool calls', () => {
      const assistantMessage = {
        role: 'assistant' as const,
        content: null,
        tool_calls: [
          {
            id: 'call_1',
            type: 'function' as const,
            function: {
              name: 'test_tool',
              arguments: '{"arg": "value"}',
            },
          },
        ],
      };

      context.addAssistantMessage(assistantMessage);

      const messages = context.getMessages();
      expect(messages).toHaveLength(1);
      expect(messages[0]).toEqual(assistantMessage);
    });
  });

  describe('addToolResult', () => {
    it('should add a tool result message', () => {
      context.addToolResult('call_1', 'test_tool', 'Tool result');

      const messages = context.getMessages();
      expect(messages).toHaveLength(1);
      expect(messages[0]).toEqual({
        role: 'tool',
        tool_call_id: 'call_1',
        content: 'Tool result',
      });
    });

    it('should add multiple tool results', () => {
      context.addToolResult('call_1', 'tool_1', 'Result 1');
      context.addToolResult('call_2', 'tool_2', 'Result 2');

      const messages = context.getMessages();
      expect(messages).toHaveLength(2);
      expect(messages[0].role).toBe('tool');
      expect(messages[1].role).toBe('tool');
      if (messages[0].role === 'tool') {
        expect(messages[0].tool_call_id).toBe('call_1');
      }
      if (messages[1].role === 'tool') {
        expect(messages[1].tool_call_id).toBe('call_2');
      }
    });
  });

  describe('getMessages', () => {
    it('should return empty array initially', () => {
      const messages = context.getMessages();
      expect(messages).toEqual([]);
    });

    it('should return all messages in order', () => {
      context.addUserMessage('User message');
      context.addAssistantMessage({
        role: 'assistant',
        content: 'Assistant message',
      });
      context.addUserMessage('Another user message');

      const messages = context.getMessages();
      expect(messages).toHaveLength(3);
      expect(messages[0].role).toBe('user');
      expect(messages[1].role).toBe('assistant');
      expect(messages[2].role).toBe('user');
    });

    it('should handle full conversation flow', () => {
      // User asks a question
      context.addUserMessage('What is the weather?');

      // Assistant responds with tool call
      context.addAssistantMessage({
        role: 'assistant',
        content: null,
        tool_calls: [
          {
            id: 'call_1',
            type: 'function',
            function: {
              name: 'get_weather',
              arguments: '{}',
            },
          },
        ],
      });

      // Tool result
      context.addToolResult('call_1', 'get_weather', 'Sunny, 72°F');

      // Final assistant response
      context.addAssistantMessage({
        role: 'assistant',
        content: 'The weather is sunny and 72°F',
      });

      const messages = context.getMessages();
      expect(messages).toHaveLength(4);
      expect(messages[0].role).toBe('user');
      expect(messages[1].role).toBe('assistant');
      expect(messages[2].role).toBe('tool');
      expect(messages[3].role).toBe('assistant');
    });
  });
});
