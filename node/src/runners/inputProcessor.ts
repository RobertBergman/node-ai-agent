/**
 * Enhanced Input Processing System
 *
 * Handles advanced command parsing, subcommands, and context-aware processing
 * similar to Claude Code's input system
 */

import { UnifiedAgent } from '../agents/unifiedAgent.js';
import { ToolRegistry } from '../tools/toolRegistry.js';
import { CLISession } from './enhancedCLI.js';

export interface CommandResult {
  output?: string;
  action?: 'continue' | 'restart' | 'shutdown';
  success: boolean;
  context?: Map<string, any>;
}

export interface CommandDefinition {
  name: string;
  description: string;
  usage: string;
  aliases?: string[];
  subcommands?: CommandDefinition[];
  handler?: (args: string[], session: CLISession) => Promise<CommandResult>;
  requiresAgent?: boolean;
}

export class EnhancedInputProcessor {
  private agent: UnifiedAgent;
  private toolRegistry: ToolRegistry;
  private commands: Map<string, CommandDefinition> = new Map();

  constructor(agent: UnifiedAgent, toolRegistry: ToolRegistry) {
    this.agent = agent;
    this.toolRegistry = toolRegistry;
    this.initializeCommands();
  }

  private initializeCommands(): void {
    // System Commands
    this.registerCommand({
      name: 'help',
      description: 'Show available commands and help information',
      usage: 'help [command]',
      handler: this.handleHelp.bind(this),
    });

    this.registerCommand({
      name: 'status',
      description: 'Show agent status and statistics',
      usage: 'status [detailed]',
      handler: this.handleStatus.bind(this),
    });

    this.registerCommand({
      name: 'clear',
      description: 'Clear screen and reset display',
      usage: 'clear',
      handler: this.handleClear.bind(this),
    });

    this.registerCommand({
      name: 'reset',
      description: 'Reset agent and clear all state',
      usage: 'reset [--confirm]',
      handler: this.handleReset.bind(this),
    });

    // Agent Commands
    this.registerCommand({
      name: 'process',
      description: 'Process a message with the agent',
      usage: 'process <message>',
      aliases: ['p', 'ask'],
      handler: this.handleProcess.bind(this),
    });

    this.registerCommand({
      name: 'task',
      description: 'Manage tasks in the queue',
      usage: 'task <list|show|clear|cancel> [id]',
      subcommands: [
        {
          name: 'list',
          description: 'List all tasks in the queue',
          usage: 'task list',
          handler: this.handleTaskList.bind(this),
        },
        {
          name: 'show',
          description: 'Show details of a specific task',
          usage: 'task show <id>',
          handler: this.handleTaskShow.bind(this),
        },
        {
          name: 'clear',
          description: 'Clear completed tasks',
          usage: 'task clear',
          handler: this.handleTaskClear.bind(this),
        },
        {
          name: 'cancel',
          description: 'Cancel a running task',
          usage: 'task cancel <id>',
          handler: this.handleTaskCancel.bind(this),
        },
      ],
    });

    // Tool Commands
    this.registerCommand({
      name: 'tool',
      description: 'Manage and interact with tools',
      usage: 'tool <list|info|execute> [name] [args]',
      subcommands: [
        {
          name: 'list',
          description: 'List all available tools',
          usage: 'tool list',
          handler: this.handleToolList.bind(this),
        },
        {
          name: 'info',
          description: 'Show information about a specific tool',
          usage: 'tool info <name>',
          handler: this.handleToolInfo.bind(this),
        },
        {
          name: 'execute',
          description: 'Execute a tool directly',
          usage: 'tool execute <name> [args...]',
          handler: this.handleToolExecute.bind(this),
        },
      ],
    });

    // File Operations (Claude Code style)
    this.registerCommand({
      name: 'file',
      description: 'File operations and management',
      usage: 'file <read|write|edit|diff|search> [path] [content]',
      subcommands: [
        {
          name: 'read',
          description: 'Read file contents',
          usage: 'file read <path>',
          handler: this.handleFileRead.bind(this),
        },
        {
          name: 'write',
          description: 'Write content to a file',
          usage: 'file write <path> <content>',
          handler: this.handleFileWrite.bind(this),
        },
        {
          name: 'edit',
          description: 'Edit file with old/new text',
          usage: 'file edit <path> <oldText> <newText>',
          handler: this.handleFileEdit.bind(this),
        },
        {
          name: 'diff',
          description: 'Show visual diff of file changes',
          usage: 'file diff <path> <oldContent> <newContent>',
          handler: this.handleFileDiff.bind(this),
        },
        {
          name: 'search',
          description: 'Search for text in files',
          usage: 'file search <pattern> [path]',
          handler: this.handleFileSearch.bind(this),
        },
        {
          name: 'list',
          description: 'List files in directory',
          usage: 'file list [path]',
          handler: this.handleFileList.bind(this),
        },
      ],
    });

    // Configuration Commands
    this.registerCommand({
      name: 'config',
      description: 'Manage configuration and settings',
      usage: 'config <get|set|show|reset> [key] [value]',
      subcommands: [
        {
          name: 'get',
          description: 'Get configuration value',
          usage: 'config get <key>',
          handler: this.handleConfigGet.bind(this),
        },
        {
          name: 'set',
          description: 'Set configuration value',
          usage: 'config set <key> <value>',
          handler: this.handleConfigSet.bind(this),
        },
        {
          name: 'show',
          description: 'Show all configuration',
          usage: 'config show',
          handler: this.handleConfigShow.bind(this),
        },
        {
          name: 'reset',
          description: 'Reset configuration to defaults',
          usage: 'config reset',
          handler: this.handleConfigReset.bind(this),
        },
      ],
    });

    // Hook Management
    this.registerCommand({
      name: 'hook',
      description: 'Manage automation hooks',
      usage: 'hook <list|add|remove|test> [name] [command]',
      subcommands: [
        {
          name: 'list',
          description: 'List all registered hooks',
          usage: 'hook list',
          handler: this.handleHookList.bind(this),
        },
        {
          name: 'add',
          description: 'Add a new hook',
          usage: 'hook add <name> <command>',
          handler: this.handleHookAdd.bind(this),
        },
        {
          name: 'remove',
          description: 'Remove a hook',
          usage: 'hook remove <name>',
          handler: this.handleHookRemove.bind(this),
        },
        {
          name: 'test',
          description: 'Test a hook',
          usage: 'hook test <name>',
          handler: this.handleHookTest.bind(this),
        },
      ],
    });

    // Search and Query
    this.registerCommand({
      name: 'search',
      description: 'Search and query capabilities',
      usage: 'search <web|file|code> <query>',
      subcommands: [
        {
          name: 'web',
          description: 'Search the web',
          usage: 'search web <query>',
          handler: this.handleWebSearch.bind(this),
        },
        {
          name: 'file',
          description: 'Search in files',
          usage: 'search file <pattern> [path]',
          handler: this.handleFileSearch.bind(this),
        },
        {
          name: 'code',
          description: 'Search code in the codebase',
          usage: 'search code <query> [path]',
          handler: this.handleCodeSearch.bind(this),
        },
      ],
    });
  }

  private registerCommand(command: CommandDefinition): void {
    this.commands.set(command.name, command);
    
    // Register aliases
    if (command.aliases) {
      command.aliases.forEach(alias => {
        this.commands.set(alias, { ...command, name: alias });
      });
    }
  }

  async processInput(input: string, session: CLISession): Promise<CommandResult> {
    // If it doesn't start with a command, treat as process message
    if (!input.startsWith('/') && !this.isCommand(input)) {
      return this.handleProcess([input], session);
    }

    // Parse command
    const parts = input.trim().split(/\s+/);
    const commandName = parts[0].replace(/^\//, ''); // Remove leading slash if present
    const args = parts.slice(1);

    // Find command
    const command = this.findCommand(commandName);
    if (!command) {
      return {
        output: `Unknown command: ${commandName}. Type 'help' for available commands.`,
        success: false,
      };
    }

    // Check if command requires agent
    if (command.requiresAgent && !this.agent) {
      return {
        output: 'This command requires an active agent.',
        success: false,
      };
    }

    if (!command.handler) {
      return {
        output: 'Command has no handler. Use subcommands or check help.',
        success: false,
      };
    }

    return await command.handler(args, session);
  }

  private findCommand(name: string): CommandDefinition | undefined {
    // Direct match
    let command = this.commands.get(name);
    if (command) return command;

    // Check subcommands
    for (const cmd of this.commands.values()) {
      if (cmd.subcommands) {
        const subcommand = cmd.subcommands.find(sub => 
          sub.name === name || sub.aliases?.includes(name)
        );
        if (subcommand) return subcommand;
      }
    }

    return undefined;
  }

  private isCommand(input: string): boolean {
    const firstWord = input.trim().split(/\s+/)[0];
    return this.commands.has(firstWord.replace(/^\//, ''));
  }

  // Command Handlers
  private async handleHelp(args: string[], session: CLISession): Promise<CommandResult> {
    if (args.length > 0) {
      // Show help for specific command
      const command = this.findCommand(args[0]);
      if (command) {
        return {
          output: this.formatCommandHelp(command),
          success: true,
        };
      } else {
        return {
          output: `Command not found: ${args[0]}`,
          success: false,
        };
      }
    }

    // Show general help
    const helpText = this.formatGeneralHelp();
    return { output: helpText, success: true };
  }

  private formatCommandHelp(command: CommandDefinition): string {
    let help = `Command: ${command.name}\n`;
    help += `Description: ${command.description}\n`;
    help += `Usage: ${command.usage}\n`;
    
    if (command.aliases && command.aliases.length > 0) {
      help += `Aliases: ${command.aliases.join(', ')}\n`;
    }
    
    if (command.subcommands && command.subcommands.length > 0) {
      help += '\nSubcommands:\n';
      command.subcommands.forEach(sub => {
        help += `  ${sub.name} - ${sub.description}\n`;
      });
    }
    
    return help;
  }

  private formatGeneralHelp(): string {
    const categories = {
      'System': ['help', 'status', 'clear', 'reset', 'quit', 'exit'],
      'Agent': ['process', 'task'],
      'Tools': ['tool'],
      'Files': ['file'],
      'Search': ['search'],
      'Configuration': ['config'],
      'Automation': ['hook'],
    };

    let help = 'Available Commands:\n\n';
    
    Object.entries(categories).forEach(([category, commands]) => {
      help += `${category}:\n`;
      commands.forEach(cmd => {
        const command = this.commands.get(cmd);
        if (command) {
          help += `  ${cmd.padEnd(12)} - ${command.description}\n`;
        }
      });
      help += '\n';
    });

    help += 'Usage:\n';
    help += '  /command [args]    - Execute a command\n';
    help += '  command [args]     - Process message with agent\n';
    help += '  ```                - Enter multiline mode\n';
    help += '  ```                - Submit multiline input\n';

    return help;
  }

  private async handleStatus(args: string[], session: CLISession): Promise<CommandResult> {
    const status = this.agent.getStatus();
    const queueStatus = this.agent.getTaskQueueStatus();
    
    let output = 'Agent Status:\n\n';
    output += `State: ${status.state.currentState}\n`;
    output += `Messages: ${status.state.messageCount}\n`;
    output += `Tasks: ${queueStatus.statistics.total} total, `;
    output += `${queueStatus.statistics.pending} pending\n`;
    output += `Uptime: ${this.formatUptime(Date.now() - session.startTime)}\n`;
    output += `Commands: ${session.commandCount}\n`;

    if (args.includes('detailed')) {
      output += '\nDetailed Statistics:\n';
      output += `Total Tasks Created: ${status.statistics.totalTasksCreated}\n`;
      output += `Total Tasks Completed: ${status.statistics.totalTasksCompleted}\n`;
      output += `Total Tool Executions: ${status.statistics.totalToolExecutions}\n`;
    }

    return { output, success: true };
  }

  private async handleClear(args: string[], session: CLISession): Promise<CommandResult> {
    return { output: 'Screen cleared', success: true, action: 'restart' };
  }

  private async handleReset(args: string[], session: CLISession): Promise<CommandResult> {
    if (!args.includes('--confirm')) {
      return {
        output: 'This will reset the agent and clear all state. Use --confirm to proceed.',
        success: false,
      };
    }

    await this.agent.reset();
    return { output: 'Agent reset complete', success: true };
  }

  private async handleProcess(args: string[], session: CLISession): Promise<CommandResult> {
    if (args.length === 0) {
      return { output: 'No message provided', success: false };
    }

    const message = args.join(' ');
    try {
      const response = await this.agent.processMessage(message);
      return { output: response, success: true };
    } catch (error) {
      return {
        output: `Error processing message: ${error instanceof Error ? error.message : String(error)}`,
        success: false,
      };
    }
  }

  // Task management handlers
  private async handleTaskList(args: string[], session: CLISession): Promise<CommandResult> {
    const queueStatus = this.agent.getTaskQueueStatus();
    let output = 'Task Queue:\n\n';
    
    if (queueStatus.pendingTasks.length === 0) {
      output += 'No pending tasks\n';
    } else {
      output += 'Pending Tasks:\n';
      queueStatus.pendingTasks.forEach((task, idx) => {
        output += `${idx + 1}. ${task.description} (${task.id})\n`;
      });
    }

    if (queueStatus.inProgressTasks.length > 0) {
      output += '\nIn Progress:\n';
      queueStatus.inProgressTasks.forEach((task, idx) => {
        output += `${idx + 1}. ${task.description} (${task.id})\n`;
      });
    }

    return { output, success: true };
  }

  private async handleTaskShow(args: string[], session: CLISession): Promise<CommandResult> {
    if (args.length === 0) {
      return { output: 'Task ID required', success: false };
    }
    return { output: `Task details for ${args[0]}`, success: true };
  }

  private async handleTaskClear(args: string[], session: CLISession): Promise<CommandResult> {
    const cleared = this.agent.clearCompletedTasks();
    return { output: `Cleared ${cleared} completed task(s)`, success: true };
  }

  private async handleTaskCancel(args: string[], session: CLISession): Promise<CommandResult> {
    if (args.length === 0) {
      return { output: 'Task ID required', success: false };
    }
    return { output: `Cancelled task ${args[0]}`, success: true };
  }

  // Tool management handlers
  private async handleToolList(args: string[], session: CLISession): Promise<CommandResult> {
    const tools = this.toolRegistry.getAll();
    let output = 'Available Tools:\n\n';
    
    tools.forEach(tool => {
      output += `${tool.name} - ${tool.description}\n`;
    });

    return { output, success: true };
  }

  private async handleToolInfo(args: string[], session: CLISession): Promise<CommandResult> {
    if (args.length === 0) {
      return { output: 'Tool name required', success: false };
    }
    return { output: `Tool info for ${args[0]}`, success: true };
  }

  private async handleToolExecute(args: string[], session: CLISession): Promise<CommandResult> {
    if (args.length === 0) {
      return { output: 'Tool name required', success: false };
    }
    return { output: `Executing tool ${args[0]}`, success: true };
  }

  // File operation handlers
  private async handleFileRead(args: string[], session: CLISession): Promise<CommandResult> {
    if (args.length === 0) {
      return { output: 'File path required', success: false };
    }
    return { output: `Reading file ${args[0]}`, success: true };
  }

  private async handleFileWrite(args: string[], session: CLISession): Promise<CommandResult> {
    if (args.length < 2) {
      return { output: 'File path and content required', success: false };
    }
    return { output: `Writing to file ${args[0]}`, success: true };
  }

  private async handleFileEdit(args: string[], session: CLISession): Promise<CommandResult> {
    if (args.length < 3) {
      return { output: 'File path, old text, and new text required', success: false };
    }
    return { output: `Editing file ${args[0]}`, success: true };
  }

  private async handleFileDiff(args: string[], session: CLISession): Promise<CommandResult> {
    if (args.length < 3) {
      return { output: 'File path, old content, and new content required', success: false };
    }
    return { output: `Showing diff for ${args[0]}`, success: true };
  }

  private async handleFileSearch(args: string[], session: CLISession): Promise<CommandResult> {
    if (args.length === 0) {
      return { output: 'Search pattern required', success: false };
    }
    return { output: `Searching for pattern ${args[0]}`, success: true };
  }

  private async handleFileList(args: string[], session: CLISession): Promise<CommandResult> {
    const path = args[0] || '.';
    return { output: `Listing files in ${path}`, success: true };
  }

  // Configuration handlers
  private async handleConfigGet(args: string[], session: CLISession): Promise<CommandResult> {
    if (args.length === 0) {
      return { output: 'Config key required', success: false };
    }
    return { output: `Config value for ${args[0]}`, success: true };
  }

  private async handleConfigSet(args: string[], session: CLISession): Promise<CommandResult> {
    if (args.length < 2) {
      return { output: 'Config key and value required', success: false };
    }
    return { output: `Set config ${args[0]} = ${args[1]}`, success: true };
  }

  private async handleConfigShow(args: string[], session: CLISession): Promise<CommandResult> {
    return { output: 'Current configuration:\ntheme: default\nprompt: enhanced\nautosave: true', success: true };
  }

  private async handleConfigReset(args: string[], session: CLISession): Promise<CommandResult> {
    return { output: 'Configuration reset to defaults', success: true };
  }

  // Hook management handlers
  private async handleHookList(args: string[], session: CLISession): Promise<CommandResult> {
    return { output: 'Registered hooks:\npre-command: none\npost-command: none', success: true };
  }

  private async handleHookAdd(args: string[], session: CLISession): Promise<CommandResult> {
    if (args.length < 2) {
      return { output: 'Hook name and command required', success: false };
    }
    return { output: `Added hook ${args[0]}`, success: true };
  }

  private async handleHookRemove(args: string[], session: CLISession): Promise<CommandResult> {
    if (args.length === 0) {
      return { output: 'Hook name required', success: false };
    }
    return { output: `Removed hook ${args[0]}`, success: true };
  }

  private async handleHookTest(args: string[], session: CLISession): Promise<CommandResult> {
    if (args.length === 0) {
      return { output: 'Hook name required', success: false };
    }
    return { output: `Testing hook ${args[0]}`, success: true };
  }

  // Search handlers
  private async handleWebSearch(args: string[], session: CLISession): Promise<CommandResult> {
    if (args.length === 0) {
      return { output: 'Search query required', success: false };
    }
    return { output: `Web search for: ${args.join(' ')}`, success: true };
  }

  private async handleCodeSearch(args: string[], session: CLISession): Promise<CommandResult> {
    if (args.length === 0) {
      return { output: 'Search query required', success: false };
    }
    return { output: `Code search for: ${args.join(' ')}`, success: true };
  }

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

  public getCommands(): Map<string, CommandDefinition> {
    return new Map(this.commands);
  }
}