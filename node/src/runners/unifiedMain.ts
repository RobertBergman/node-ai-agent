/**
 * Unified Agent Main Entry Point
 *
 * This combines:
 * - Finite State Machine (FSM) for state management
 * - Task Queue for managing multi-step requests
 * - Tool execution for LLM capabilities
 * - Conversation history
 *
 * The agent can handle complex multi-step requests by:
 * 1. Breaking down user requests into tasks
 * 2. Managing task dependencies
 * 3. Executing tasks with appropriate tools
 * 4. Maintaining state through the FSM
 */

import 'dotenv/config';
import { OpenAIClient, OpenRouterClient } from '../llm/llmClients.js';
import { ConversationContext } from '../core/context.js';
import { ToolRegistry } from '../tools/toolRegistry.js';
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
} from '../tools/tools.js';
import { UnifiedAgent } from '../agents/unifiedAgent.js';
import { TaskPriority } from '../task-queue/taskQueue.js';
import { parseMultimodalInput, createMultimodalContent } from '../utils/imageUtils.js';
import { CodeExecutionTool, SystemInfoTool } from '../tools/codeExecution.js';

/**
 * Interactive runner for the Unified Agent
 */
class UnifiedAgentRunner {
  private agent: UnifiedAgent;

  constructor(agent: UnifiedAgent) {
    this.agent = agent;
  }

  /**
   * Display current agent status
   */
  private displayStatus(): void {
    const status = this.agent.getStatus();
    const stats = status.statistics;
    const queue = status.taskQueue;

    console.log('\n╔════════════════════════════════════════════════════════════╗');
    console.log('║                    AGENT STATUS                            ║');
    console.log('╠════════════════════════════════════════════════════════════╣');
    console.log(`║ State: ${status.state.currentState.padEnd(50)}║`);
    console.log(`║ Agent State: ${status.state.agentState.padEnd(44)}║`);
    console.log(`║ Conversation State: ${status.state.conversationState.padEnd(37)}║`);
    console.log('╠════════════════════════════════════════════════════════════╣');
    console.log(`║ Messages: ${String(status.state.messageCount).padEnd(49)}║`);
    console.log(`║ Tasks Created: ${String(stats.totalTasksCreated).padEnd(44)}║`);
    console.log(`║ Tasks Completed: ${String(stats.totalTasksCompleted).padEnd(42)}║`);
    console.log(`║ Tool Executions: ${String(stats.totalToolExecutions).padEnd(42)}║`);
    console.log('╠════════════════════════════════════════════════════════════╣');
    console.log(`║ Pending Tasks: ${String(queue.statistics.pending).padEnd(44)}║`);
    console.log(`║ In Progress: ${String(queue.statistics.inProgress).padEnd(46)}║`);
    console.log(`║ Completed: ${String(queue.statistics.completed).padEnd(48)}║`);
    console.log(`║ Failed: ${String(queue.statistics.failed).padEnd(51)}║`);
    console.log('╠════════════════════════════════════════════════════════════╣');
    console.log(`║ Uptime: ${this.formatUptime(stats.uptime).padEnd(51)}║`);
    console.log('╚════════════════════════════════════════════════════════════╝\n');
  }

  /**
   * Display task queue details
   */
  private displayTaskQueue(): void {
    const queueStatus = this.agent.getTaskQueueStatus();

    console.log('\n╔════════════════════════════════════════════════════════════╗');
    console.log('║                     TASK QUEUE                             ║');
    console.log('╠════════════════════════════════════════════════════════════╣');

    if (queueStatus.pendingTasks.length === 0) {
      console.log('║ No pending tasks                                           ║');
    } else {
      console.log('║ PENDING TASKS:                                             ║');
      queueStatus.pendingTasks.forEach((task, idx) => {
        const desc = task.description.substring(0, 50);
        console.log(`║ ${(idx + 1)}. ${desc.padEnd(55)}║`);
      });
    }

    if (queueStatus.inProgressTasks.length > 0) {
      console.log('║                                                            ║');
      console.log('║ IN PROGRESS:                                               ║');
      queueStatus.inProgressTasks.forEach((task, idx) => {
        const desc = task.description.substring(0, 50);
        console.log(`║ ${(idx + 1)}. ${desc.padEnd(55)}║`);
      });
    }

    if (queueStatus.completedTasks.length > 0) {
      console.log('║                                                            ║');
      console.log('║ RECENTLY COMPLETED:                                        ║');
      const recentCompleted = queueStatus.completedTasks.slice(-3);
      recentCompleted.forEach((task, idx) => {
        const desc = task.description.substring(0, 50);
        console.log(`║ ${(idx + 1)}. ${desc.padEnd(55)}║`);
      });
    }

    console.log('╚════════════════════════════════════════════════════════════╝\n');
  }

  /**
   * Display available commands
   */
  private displayHelp(): void {
    console.log('\n╔════════════════════════════════════════════════════════════╗');
    console.log('║                   AVAILABLE COMMANDS                       ║');
    console.log('╠════════════════════════════════════════════════════════════╣');
    console.log('║ <message>      - Type/paste message, press Enter to send   ║');
    console.log('║ <file.png>     - Include image paths in your message       ║');
    console.log('║ status         - Show agent status                         ║');
    console.log('║ queue          - Show task queue                           ║');
    console.log('║ tools          - List available tools                      ║');
    console.log('║ clear          - Clear completed tasks                     ║');
    console.log('║ reset          - Reset agent and clear all history         ║');
    console.log('║ help           - Show this help message                    ║');
    console.log('║ quit/exit      - Shutdown the agent                        ║');
    console.log('╚════════════════════════════════════════════════════════════╝\n');
  }

  /**
   * Display available tools
   */
  private displayTools(toolRegistry: ToolRegistry): void {
    const tools = toolRegistry.getAll();

    console.log('\n╔════════════════════════════════════════════════════════════╗');
    console.log('║                   AVAILABLE TOOLS                          ║');
    console.log('╠════════════════════════════════════════════════════════════╣');

    tools.forEach((tool) => {
      console.log(`║ • ${tool.name.padEnd(56)}║`);
      const desc = tool.description.substring(0, 54);
      console.log(`║   ${desc.padEnd(56)}║`);
    });

    console.log('╚════════════════════════════════════════════════════════════╝\n');
  }

  /**
   * Format uptime in a readable format
   */
  private formatUptime(ms: number): string {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (hours > 0) {
      return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`;
    } else {
      return `${seconds}s`;
    }
  }

  /**
   * Process user input (handles both single-line and multiline)
   */
  private async processUserInput(
    input: string,
    rl: any,
    toolRegistry: ToolRegistry
  ): Promise<void> {
    const command = input.toLowerCase();

    // Handle commands
    if (command === 'quit' || command === 'exit') {
      console.log('\n👋 Shutting down agent...');
      await this.agent.shutdown();
      rl.close();
      return;
    }

    if (command === 'status') {
      this.displayStatus();
      rl.prompt();
      return;
    }

    if (command === 'queue') {
      this.displayTaskQueue();
      rl.prompt();
      return;
    }

    if (command === 'tools') {
      this.displayTools(toolRegistry);
      rl.prompt();
      return;
    }

    if (command === 'clear') {
      const cleared = this.agent.clearCompletedTasks();
      console.log(`\n✅ Cleared ${cleared} completed task(s)\n`);
      rl.prompt();
      return;
    }

    if (command === 'reset') {
      console.log('\n🔄 Resetting agent...');
      await this.agent.reset();
      console.log('✅ Agent reset complete\n');
      rl.prompt();
      return;
    }

    if (command === 'help') {
      this.displayHelp();
      rl.prompt();
      return;
    }

    // Process user message (supports multimodal input with images)
    try {
      console.log('\n⚙️  Processing your request...\n');

      // Parse input for potential images
      const { text, images } = await parseMultimodalInput(input);

      // Show detected images
      if (images.length > 0) {
        console.log(`🖼️  Detected ${images.length} image(s)\n`);
      }

      // Process message with multimodal support
      let response: string;
      if (images.length > 0) {
        // Create multimodal content
        const content = createMultimodalContent(text, images);
        // Note: UnifiedAgent needs to be updated to handle multimodal content
        // For now, just process the text
        response = await this.agent.processMessage(text || 'Analyze the image(s)');
      } else {
        response = await this.agent.processMessage(input);
      }

      console.log(`\n💬 ${response}\n`);

      // Show updated status
      const queueStatus = this.agent.getTaskQueueStatus();
      if (queueStatus.statistics.pending > 0) {
        console.log(`📋 ${queueStatus.statistics.pending} task(s) remaining in queue\n`);
      }
    } catch (error) {
      console.error(`\n❌ Error: ${error instanceof Error ? error.message : String(error)}\n`);
    }

    rl.prompt();
  }

  /**
   * Run the interactive agent
   */
  async run(toolRegistry: ToolRegistry): Promise<void> {
    console.log('╔════════════════════════════════════════════════════════════╗');
    console.log('║           🤖 UNIFIED AGENT WITH FSM & TASK QUEUE           ║');
    console.log('╠════════════════════════════════════════════════════════════╣');
    console.log('║  This agent combines:                                      ║');
    console.log('║  • Finite State Machine for flow control                   ║');
    console.log('║  • Task Queue for multi-step requests                      ║');
    console.log('║  • Tool execution capabilities                             ║');
    console.log('║  • Intelligent request breakdown                           ║');
    console.log('║                                                            ║');
    console.log('║  💡 Type or paste your message, press Enter to send        ║');
    console.log('║  Type "help" for available commands                        ║');
    console.log('╚════════════════════════════════════════════════════════════╝\n');

    const readline = await import('readline');
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      prompt: '🤖 > ',
    });

    rl.prompt();

    rl.on('line', async (line) => {
      // Ignore empty lines
      if (!line.trim()) {
        rl.prompt();
        return;
      }

      // Submit immediately on Enter
      await this.processUserInput(line, rl, toolRegistry);
    });

    rl.on('close', () => {
      console.log('\n👋 Agent shutdown complete. Goodbye!');
    });
  }
}

/**
 * Main function
 */
async function main() {
  console.log('🚀 Starting Unified Agent...\n');

  // ===== Choose your LLM provider =====
  const llmClient = new OpenRouterClient({
    model: 'minimax/minimax-m2:free',
    siteUrl: 'https://github.com/yourusername/unified_agent',
    siteName: 'Unified FSM+Queue Agent',
  });

  // Alternative: Use OpenAI
  // const llmClient = new OpenAIClient('gpt-4o-mini');

  // ===== Set up dependencies =====
  const context = new ConversationContext();
  const toolRegistry = new ToolRegistry();

  // ===== Register tools =====
  toolRegistry.register(new PingTool());
  toolRegistry.register(new ReadFileTool());
  toolRegistry.register(new WriteFileTool());
  toolRegistry.register(new EditFileTool());
  toolRegistry.register(new CopyFileTool());
  toolRegistry.register(new DownloadFileTool());
  toolRegistry.register(new ListFilesTool());
  toolRegistry.register(new SearchTool());
  toolRegistry.register(new PerplexitySearchTool());

  // Register code execution and system tools
  toolRegistry.register(new CodeExecutionTool());
  toolRegistry.register(new SystemInfoTool());

  // ===== Create the unified agent =====
  const agent = new UnifiedAgent(llmClient, toolRegistry, context);

  // ===== Run the agent =====
  const runner = new UnifiedAgentRunner(agent);
  await runner.run(toolRegistry);
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n\nReceived SIGINT, shutting down gracefully...');
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n\nReceived SIGTERM, shutting down gracefully...');
  process.exit(0);
});

// Run the agent
main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
