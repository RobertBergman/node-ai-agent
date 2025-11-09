/**
 * Unit tests for ToolRegistry
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { ToolRegistry } from '../../tools/toolRegistry.js';
import { MockTool } from '../helpers/mocks.js';

describe('ToolRegistry', () => {
  let registry: ToolRegistry;

  beforeEach(() => {
    registry = new ToolRegistry();
  });

  describe('register', () => {
    it('should register a tool', () => {
      const tool = new MockTool('test_tool');
      registry.register(tool);

      const retrieved = registry.get('test_tool');
      expect(retrieved).toBe(tool);
    });

    it('should allow registering multiple tools', () => {
      const tool1 = new MockTool('tool_1');
      const tool2 = new MockTool('tool_2');

      registry.register(tool1);
      registry.register(tool2);

      expect(registry.get('tool_1')).toBe(tool1);
      expect(registry.get('tool_2')).toBe(tool2);
    });

    it('should overwrite tool if registered with same name', () => {
      const tool1 = new MockTool('test_tool', 'First tool');
      const tool2 = new MockTool('test_tool', 'Second tool');

      registry.register(tool1);
      registry.register(tool2);

      const retrieved = registry.get('test_tool');
      expect(retrieved).toBe(tool2);
      expect(retrieved?.description).toBe('Second tool');
    });
  });

  describe('get', () => {
    it('should return undefined for non-existent tool', () => {
      const tool = registry.get('non_existent');
      expect(tool).toBeUndefined();
    });

    it('should return registered tool', () => {
      const tool = new MockTool('test_tool');
      registry.register(tool);

      const retrieved = registry.get('test_tool');
      expect(retrieved).toBe(tool);
    });
  });

  describe('getAll', () => {
    it('should return empty array when no tools registered', () => {
      const tools = registry.getAll();
      expect(tools).toEqual([]);
    });

    it('should return all registered tools', () => {
      const tool1 = new MockTool('tool_1');
      const tool2 = new MockTool('tool_2');
      const tool3 = new MockTool('tool_3');

      registry.register(tool1);
      registry.register(tool2);
      registry.register(tool3);

      const tools = registry.getAll();
      expect(tools).toHaveLength(3);
      expect(tools).toContain(tool1);
      expect(tools).toContain(tool2);
      expect(tools).toContain(tool3);
    });
  });

  describe('getOpenAITools', () => {
    it('should return empty array when no tools registered', () => {
      const openaiTools = registry.getOpenAITools();
      expect(openaiTools).toEqual([]);
    });

    it('should convert tools to OpenAI format', () => {
      const tool = new MockTool('test_tool', 'A test tool');
      registry.register(tool);

      const openaiTools = registry.getOpenAITools();
      expect(openaiTools).toHaveLength(1);
      expect(openaiTools[0]).toEqual({
        type: 'function',
        function: {
          name: 'test_tool',
          description: 'A test tool',
          parameters: tool.parameters,
        },
      });
    });

    it('should convert multiple tools to OpenAI format', () => {
      const tool1 = new MockTool('tool_1', 'First tool');
      const tool2 = new MockTool('tool_2', 'Second tool');

      registry.register(tool1);
      registry.register(tool2);

      const openaiTools = registry.getOpenAITools();
      expect(openaiTools).toHaveLength(2);
      expect(openaiTools[0].function.name).toBe('tool_1');
      expect(openaiTools[1].function.name).toBe('tool_2');
    });
  });
});
