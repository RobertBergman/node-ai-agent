/**
 * Enhanced CLI System - Claude Code Style
 *
 * This implements a sophisticated command-line interface with:
 * - Advanced terminal UI with colors and formatting
 * - Rich command system with subcommands
 * - File operation interface with visual feedback
 * - Hook system for automation
 * - Context-aware commands
 * - Interactive configuration
 */

import 'dotenv/config';
import { createInterface, Interface } from 'readline';
import { UnifiedAgent } from '../agents/unifiedAgent.js';
import { ToolRegistry } from '../tools/toolRegistry.js';
import { EnhancedInputProcessor } from './inputProcessor.js';
import { TerminalUI } from './terminalUI.js';
import { HookManager } from './hookManager.js';
import { ConfigManager } from './configManager.js';

export interface CLISession {
  id: string;
  startTime: number;
  commandCount: number;
  lastCommand: string;
  context: Map<string, any>;
}

export class EnhancedCLI {
  private rl: Interface;
  private agent: UnifiedAgent;
  private toolRegistry: ToolRegistry;
  private inputProcessor: EnhancedInputProcessor;
  private terminalUI: TerminalUI;
  private hookManager: HookManager;
  private configManager: ConfigManager;
  private session: CLISession;
  private multilineMode = false;
  private multilineBuffer: string[] = [];
  private isProcessing = false;

  constructor(
    agent: UnifiedAgent,
    toolRegistry: ToolRegistry,
    configPath?: string
  ) {
    this.agent = agent;
    this.toolRegistry = toolRegistry;
    this.rl = createInterface({
      input: process.stdin,
      output: process.stdout,
      prompt: this.getPrompt(),
      history: [],
      historySize: 100,
    });

    this.session = {
      id: this.generateSessionId(),
      startTime: Date.now(),
      commandCount: 0,
      lastCommand: '',
      context: new Map(),
    };

    this.terminalUI = new TerminalUI();
    this.inputProcessor = new EnhancedInputProcessor(this.agent, this.toolRegistry);
    this.hookManager = new HookManager();
    this.configManager = new ConfigManager(configPath);
  }

  private generateSessionId(): string {
    return `cli-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private getPrompt(): string {
    if (this.multilineMode) {
      return '... ';
    }
    
    if (this.isProcessing) {
      return '⚙️  > ';
    }

    const status = this.agent.getStatus();
    const state = status.state.currentState;
    
    // Color-coded prompts based on state
    const promptColors = {
      'IDLE': '🤖',
      'PROCESSING': '⚙️',
      'ERROR': '❌',
      'WAITING': '⏳',
    };

    const icon = promptColors[state as keyof typeof promptColors] || '🤖';
    return `${icon} > `;
  }

  private async displayWelcome(): Promise<void> {
    const welcome = this.terminalUI.createBox(
      'Claude Code Enhanced CLI',
      [
        'Enhanced command-line interface for the Unified Agent',
        '',
        'Features:',
        '• Advanced command system with subcommands',
        '• Rich terminal UI with colors and formatting',
        '• Hook system for automation',
        '• Interactive configuration',
        '• File operation interface',
        '',
        'Type "help" for available commands',
        'Type "```" for multiline input mode',
      ]
    );

    console.log(welcome);
  }

  private async handleCommand(input: string): Promise<void> {
    if (!input.trim()) {
      this.rl.prompt();
      return;
    }

    this.session.commandCount++;
    this.session.lastCommand = input;

    // Process hooks before command
    await this.hookManager.runHooks('pre-command', {
      command: input,
      session: this.session,
    });

    try {
      this.isProcessing = true;
      this.rl.setPrompt(this.getPrompt());

      // Handle special commands first
      if (this.multilineMode) {
        await this.handleMultilineInput(input);
        return;
      }

      const result = await this.inputProcessor.processInput(input, this.session);
      
      if (result.output) {
        console.log(result.output);
      }

      if (result.action === 'restart') {
        await this.restart();
        return;
      }

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.log(this.terminalUI.formatError(`Error: ${errorMessage}`));
    } finally {
      this.isProcessing = false;
      this.rl.setPrompt(this.getPrompt());
    }

    // Process hooks after command
    await this.hookManager.runHooks('post-command', {
      command: input,
      session: this.session,
      success: true,
    });

    this.rl.prompt();
  }

  private async handleMultilineInput(input: string): Promise<void> {
    if (input.trim() === '```') {
      // End multiline mode
      this.multilineMode = false;
      this.rl.setPrompt(this.getPrompt());
      
      const content = this.multilineBuffer.join('\n').trim();
      this.multilineBuffer = [];

      if (content) {
        await this.handleCommand(content);
      } else {
        console.log('⚠️ Empty multiline input ignored');
        this.rl.prompt();
      }
    } else {
      // Add to multiline buffer
      this.multilineBuffer.push(input);
      this.rl.prompt();
    }
  }

  private async restart(): Promise<void> {
    console.log('🔄 Restarting CLI...');
    
    // Clear session data
    this.session.commandCount = 0;
    this.session.context.clear();
    
    // Reset multiline mode
    this.multilineMode = false;
    this.multilineBuffer = [];
    
    // Clear terminal
    this.terminalUI.clear();
    
    await this.displayWelcome();
    this.rl.prompt();
  }

  public async start(): Promise<void> {
    await this.displayWelcome();
    
    // Set up event handlers
    this.rl.on('line', async (line) => {
      await this.handleCommand(line);
    });

    this.rl.on('close', () => {
      console.log('\n👋 Goodbye!');
      process.exit(0);
    });

    // Handle special key combinations
    process.stdin.on('keypress', (str, key) => {
      if (key.ctrl && key.name === 'c') {
        // Handle Ctrl+C
        this.terminalUI.showInterrupt();
      }
      if (key.ctrl && key.name === 'd') {
        // Handle Ctrl+D
        this.rl.close();
      }
    });

    this.rl.prompt();
  }

  public getSession(): CLISession {
    return this.session;
  }

  public async shutdown(): Promise<void> {
    await this.hookManager.runHooks('shutdown', {
      session: this.session,
    });
    
    this.rl.close();
  }
}