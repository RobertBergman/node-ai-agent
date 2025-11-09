/**
 * Tool registry for managing available tools.
 *
 * SRP (Single Responsibility Principle):
 * - This class has ONE job: manage tool registration and lookup
 */

import type { ChatCompletionTool } from 'openai/resources/chat/completions';
import type { Tool } from '../core/protocols.js';
import {
  PingTool,
  ReadFileTool,
  WriteFileTool,
  EditFileTool,
  CopyFileTool,
  DownloadFileTool,
  ListFilesTool,
  SearchTool,
  PerplexitySearchTool,
} from './tools.js';
import { CodeProcessorTool } from './codeProcessor.js';
import { ProjectEditorTool } from './projectEditor.js';
import { CodeContextManagerTool } from './codeContextManager.js';
import { CodeExecutionTool, SystemInfoTool } from './codeExecution.js';

/**
 * SRP: Manages tool registration and lookup
 */
export class ToolRegistry {
  private tools: Map<string, Tool> = new Map();

  /** Register a tool */
  register(tool: Tool): void {
    this.tools.set(tool.name, tool);
  }

  /** Get a tool by name */
  get(name: string): Tool | undefined {
    return this.tools.get(name);
  }

  /** Get all registered tools */
  getAll(): Tool[] {
    return Array.from(this.tools.values());
  }

  /** Convert tools to OpenAI format */
  getOpenAITools(): ChatCompletionTool[] {
    return Array.from(this.tools.values()).map((tool) => ({
      type: 'function' as const,
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.parameters,
      },
    }));
  }
}

/**
 * Factory function to create a registry with all default tools registered
 */
export function createDefaultToolRegistry(): ToolRegistry {
  const registry = new ToolRegistry();

  // Register all default tools
  registry.register(new PingTool());
  registry.register(new ReadFileTool());
  registry.register(new WriteFileTool());
  registry.register(new EditFileTool());
  registry.register(new CopyFileTool());
  registry.register(new DownloadFileTool());
  registry.register(new ListFilesTool());
  registry.register(new SearchTool());
  registry.register(new PerplexitySearchTool());
  
  // Register enhanced code processing tools
  registry.register(new CodeProcessorTool());
  registry.register(new ProjectEditorTool());
  registry.register(new CodeContextManagerTool());

  // Register code execution and system tools
  registry.register(new CodeExecutionTool());
  registry.register(new SystemInfoTool());

  return registry;
}
