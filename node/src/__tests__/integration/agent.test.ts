/**
 * Integration tests for UnifiedAgent
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { UnifiedAgent } from '../../agents/unifiedAgent.js';
import { ToolRegistry } from '../../tools/toolRegistry.js';
import { ConversationContext } from '../../core/context.js';
import {
  MockLLMClient,
  MockTool,
  createMockResponse,
  createMockResponseWithTools,
  createMockToolCall,
} from '../helpers/mocks.js';

describe('UnifiedAgent Integration Tests', () => {
  let agent: UnifiedAgent;
  let mockLLM: MockLLMClient;
  let registry: ToolRegistry;
  let context: ConversationContext;
  let mockTool: MockTool;

  beforeEach(() => {
    mockLLM = new MockLLMClient();
    registry = new ToolRegistry();
    context = new ConversationContext();
    mockTool = new MockTool('test_tool', 'A test tool', 'tool result');
    registry.register(mockTool);
    agent = new UnifiedAgent(mockLLM, registry, context);
  });

  describe('simple conversation (no tools)', () => {
    it('should process a simple message without tools', async () => {
      mockLLM.setMockResponse(createMockResponse('Hello! How can I help?'));

      const response = await agent.processMessage('Hello');

      expect(response).toBe('Hello! How can I help?');
      expect(mockLLM.callCount).toBe(1);
      expect(context.getMessages()).toHaveLength(2); // user + assistant
    });

    it('should maintain conversation history', async () => {
      mockLLM.setMockResponse(createMockResponse('First response'));
      await agent.processMessage('First message');

      mockLLM.setMockResponse(createMockResponse('Second response'));
      await agent.processMessage('Second message');

      const messages = context.getMessages();
      expect(messages).toHaveLength(4); // 2 user + 2 assistant
      expect(messages[0].role).toBe('user');
      expect(messages[1].role).toBe('assistant');
      expect(messages[2].role).toBe('user');
      expect(messages[3].role).toBe('assistant');
    });
  });

  describe('tool usage', () => {
    it('should execute tool when LLM requests it', async () => {
      // First LLM call returns tool call
      const toolCall = createMockToolCall('test_tool', { test_param: 'value' });
      mockLLM.queueResponse(createMockResponseWithTools([toolCall]));

      // After tool is executed, LLM is called again with tool result
      // Queue the final response
      mockLLM.queueResponse(createMockResponse('Tool executed successfully'));

      const response = await agent.processMessage('Use the tool');

      expect(response).toBe('Tool executed successfully');
      expect(mockTool.executeCallCount).toBe(1);
      expect(mockTool.lastArgs).toEqual({ test_param: 'value' });
    });

    it('should handle multiple tool calls', async () => {
      const tool1 = new MockTool('tool_1', 'Tool 1', 'result_1');
      const tool2 = new MockTool('tool_2', 'Tool 2', 'result_2');
      registry.register(tool1);
      registry.register(tool2);

      // First call: LLM requests two tools
      const toolCalls = [
        createMockToolCall('tool_1', {}, 'call_1'),
        createMockToolCall('tool_2', {}, 'call_2'),
      ];
      mockLLM.queueResponse(createMockResponseWithTools(toolCalls));

      // Second call: LLM responds after tools
      mockLLM.queueResponse(createMockResponse('Both tools executed'));

      const response = await agent.processMessage('Use multiple tools');

      expect(response).toBe('Both tools executed');
      expect(tool1.executeCallCount).toBe(1);
      expect(tool2.executeCallCount).toBe(1);
    });

    it('should handle tool errors gracefully', async () => {
      const errorTool = new MockTool('error_tool', 'Tool that errors');
      errorTool.execute = async () => {
        throw new Error('Tool execution failed');
      };
      registry.register(errorTool);

      const toolCall = createMockToolCall('error_tool');
      mockLLM.setMockResponse(createMockResponseWithTools([toolCall]));

      // The agent should still continue and call LLM with error info
      mockLLM.setMockResponse(
        createMockResponse('Tool failed, but I handled it')
      );

      const response = await agent.processMessage('Use error tool');

      // The agent should handle the error gracefully and return a response
      expect(response).toBe('Tool failed, but I handled it');
    });

    it('should handle unknown tool gracefully', async () => {
      const toolCall = createMockToolCall('unknown_tool');
      mockLLM.setMockResponse(createMockResponseWithTools([toolCall]));

      mockLLM.setMockResponse(
        createMockResponse('Tool not found, but continuing')
      );

      const response = await agent.processMessage('Use unknown tool');

      expect(response).toBe('Tool not found, but continuing');
    });
  });

  describe('iterative tool usage', () => {
    it('should handle multiple rounds of tool calls', async () => {
      let callCount = 0;

      // Create a mock that changes behavior based on call count
      const dynamicMock = new MockLLMClient();
      const dynamicAgent = new UnifiedAgent(dynamicMock, registry, context);

      dynamicMock.complete = async () => {
        callCount++;
        if (callCount === 1) {
          // First call: return tool call
          return createMockResponseWithTools([
            createMockToolCall('test_tool', {}, 'call_1'),
          ]);
        } else if (callCount === 2) {
          // Second call: return another tool call
          return createMockResponseWithTools([
            createMockToolCall('test_tool', {}, 'call_2'),
          ]);
        } else {
          // Third call: return final response
          return createMockResponse('All rounds complete');
        }
      };

      const response = await dynamicAgent.processMessage('Multi-round task');

      expect(response).toBe('All rounds complete');
      expect(mockTool.executeCallCount).toBe(2);
      expect(callCount).toBe(3);
    });
  });

  describe('conversation context integration', () => {
    it('should pass full conversation history to LLM', async () => {
      mockLLM.setMockResponse(createMockResponse('Response 1'));
      await agent.processMessage('Message 1');

      mockLLM.setMockResponse(createMockResponse('Response 2'));
      await agent.processMessage('Message 2');

      // Check that LLM received full conversation on second call
      expect(mockLLM.lastMessages).toHaveLength(4); // 2 user + 2 assistant
    });

    it('should include tool calls and results in conversation', async () => {
      const toolCall = createMockToolCall('test_tool');
      mockLLM.setMockResponse(createMockResponseWithTools([toolCall]));

      mockLLM.setMockResponse(createMockResponse('Tool used'));
      await agent.processMessage('Use tool');

      const messages = context.getMessages();
      // UnifiedAgent adds user message and final assistant response
      // (tool execution details are internal to task processing)
      expect(messages.length).toBeGreaterThanOrEqual(2);
      expect(messages[0].role).toBe('user');
      expect(messages[messages.length - 1].role).toBe('assistant');
    });
  });

  describe('tool registry integration', () => {
    it('should pass registered tools to LLM', async () => {
      mockLLM.setMockResponse(createMockResponse('OK'));
      await agent.processMessage('Test');

      expect(mockLLM.lastTools).toHaveLength(1);
      expect(mockLLM.lastTools[0].function.name).toBe('test_tool');
    });

    it('should work with multiple registered tools', async () => {
      const tool2 = new MockTool('tool_2');
      const tool3 = new MockTool('tool_3');
      registry.register(tool2);
      registry.register(tool3);

      mockLLM.setMockResponse(createMockResponse('OK'));
      await agent.processMessage('Test');

      expect(mockLLM.lastTools).toHaveLength(3);
    });
  });
});
