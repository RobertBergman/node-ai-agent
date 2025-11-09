/**
 * Enhanced Runner - Uses all the new Claude Code style components
 *
 * This replaces the unifiedMain.ts with a more sophisticated interface
 * that incorporates all the enhanced features
 */

import 'dotenv/config';
import { OpenRouterClient, OpenAIClient } from '../llm/llmClients.js';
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
import { EnhancedCLI } from './enhancedCLI.js';
import { ConfigManager } from './configManager.js';

export interface RunnerOptions {
  configPath?: string;
  model?: string;
  autoConfirm?: boolean;
  verbose?: boolean;
  testMode?: boolean;
}

/**
 * Enhanced Agent Runner with Claude Code style interface
 */
export class EnhancedAgentRunner {
  private agent: UnifiedAgent;
  private toolRegistry: ToolRegistry;
  private configManager: ConfigManager;
  private cli: EnhancedCLI;
  private options: RunnerOptions;

  constructor(llmClient: any, options: RunnerOptions = {}) {
    this.options = {
      configPath: '.claude/settings.json',
      model: 'minimax/minimax-m2:free',
      autoConfirm: false,
      verbose: false,
      testMode: false,
      ...options,
    };

    // Set up configuration
    this.configManager = new ConfigManager(this.options.configPath);
    
    // Set up dependencies
    this.toolRegistry = new ToolRegistry();
    this.setupTools();
    
    // Create context
    const context = new ConversationContext();
    
    // Create agent
    this.agent = new UnifiedAgent(llmClient, this.toolRegistry, context);
    
    // Create CLI
    this.cli = new EnhancedCLI(this.agent, this.toolRegistry, this.options.configPath);
  }

  private setupTools(): void {
    // Register all available tools
    this.toolRegistry.register(new PingTool());
    this.toolRegistry.register(new ReadFileTool());
    this.toolRegistry.register(new WriteFileTool());
    this.toolRegistry.register(new EditFileTool());
    this.toolRegistry.register(new CopyFileTool());
    this.toolRegistry.register(new DownloadFileTool());
    this.toolRegistry.register(new ListFilesTool());
    this.toolRegistry.register(new SearchTool());
    this.toolRegistry.register(new PerplexitySearchTool());

    if (this.options.verbose) {
      console.log('✅ Registered tools:', this.toolRegistry.getAll().map(t => t.name));
    }
  }

  /**
   * Run the enhanced agent
   */
  async run(): Promise<void> {
    try {
      console.log('🚀 Starting Enhanced Claude Code Style Agent...\n');

      // Display configuration if verbose
      if (this.options.verbose) {
        this.displayConfiguration();
      }

      // Display welcome message
      await this.displayWelcome();

      // Start the CLI
      await this.cli.start();

    } catch (error) {
      console.error('❌ Fatal error during startup:', error);
      await this.handleError(error as Error);
    }
  }

  /**
   * Display configuration information
   */
  private displayConfiguration(): void {
    const config = this.configManager.getAll();
    const stats = this.configManager.getStatistics();

    console.log('📋 Configuration:');
    console.log(`  Theme: ${config.theme}`);
    console.log(`  Prompt: ${config.prompt}`);
    console.log(`  Colors: ${config.colors ? 'Enabled' : 'Disabled'}`);
    console.log(`  Auto-save: ${config.autoSave ? 'Enabled' : 'Disabled'}`);
    console.log(`  Hooks: ${config.enableHooks ? 'Enabled' : 'Disabled'}`);
    console.log(`  Config path: ${stats.configPath}`);
    console.log('');
  }

  /**
   * Display welcome message
   */
  private async displayWelcome(): Promise<void> {
    const config = this.configManager.getAll();
    
    const welcome = [
      `🎯 Enhanced Claude Code Style Interface`,
      '',
      `Features:`,
      `• Advanced command system with subcommands`,
      `• Rich terminal UI with colors and formatting`,
      `• Hook system for automation`,
      `• Interactive configuration management`,
      `• File operation interface with visual feedback`,
      `• Context-aware command processing`,
      '',
      `Configuration:`,
      `• Theme: ${config.theme}`,
      `• Prompt: ${config.prompt}`,
      `• Colors: ${config.colors ? 'Enabled' : 'Disabled'}`,
      '',
      `Type "help" for available commands`,
      `Type "\`\`\`" for multiline input mode`,
      `Type "/config" to manage settings`,
    ];

    console.log(welcome.map(line => line).join('\n'));
    console.log('');
  }

  /**
   * Handle errors gracefully
   */
  private async handleError(error: Error): Promise<void> {
    console.error('Error details:', error.message);
    
    if (this.options.verbose) {
      console.error('Stack trace:', error.stack);
    }

    // Attempt to save state before exit
    try {
      await this.agent.shutdown();
    } catch (shutdownError) {
      console.error('Error during shutdown:', shutdownError);
    }

    process.exit(1);
  }

  /**
   * Get the CLI instance (for testing)
   */
  public getCLI(): EnhancedCLI {
    return this.cli;
  }

  /**
   * Get the agent instance (for testing)
   */
  public getAgent(): UnifiedAgent {
    return this.agent;
  }

  /**
   * Get the tool registry (for testing)
   */
  public getToolRegistry(): ToolRegistry {
    return this.toolRegistry;
  }

  /**
   * Get the configuration manager (for testing)
   */
  public getConfigManager(): ConfigManager {
    return this.configManager;
  }
}

/**
 * Create LLM client based on configuration
 */
function createLLMClient(model?: string): any {
  if (model?.includes('gpt')) {
    return new OpenAIClient(model);
  } else {
    return new OpenRouterClient({
      model: model || 'minimax/minimax-m2:free',
      siteUrl: 'https://github.com/yourusername/enhanced_agent',
      siteName: 'Enhanced Claude Code Style Agent',
    });
  }
}

/**
 * Main function for enhanced runner
 */
async function main() {
  const args = process.argv.slice(2);
  const options: RunnerOptions = {};

  // Parse command line arguments
  for (let i = 0; i < args.length; i++) {
    switch (args[i]) {
      case '--config':
        options.configPath = args[++i];
        break;
      case '--model':
        options.model = args[++i];
        break;
      case '--auto-confirm':
        options.autoConfirm = true;
        break;
      case '--verbose':
      case '-v':
        options.verbose = true;
        break;
      case '--test-mode':
        options.testMode = true;
        break;
      case '--help':
      case '-h':
        console.log(`
Enhanced Claude Code Style Agent

Usage: enhancedMain [options]

Options:
  --config <path>     Configuration file path (default: .claude/settings.json)
  --model <model>     LLM model to use (default: minimax/minimax-m2:free)
  --auto-confirm      Enable auto-confirmation for operations
  --verbose, -v       Enable verbose output
  --test-mode         Enable test mode
  --help, -h          Show this help message

Examples:
  enhancedMain --model gpt-4o-mini
  enhancedMain --config my-config.json --verbose
  enhancedMain --auto-confirm
        `);
        process.exit(0);
    }
  }

  // Create LLM client
  const llmClient = createLLMClient(options.model);
  
  // Create and run enhanced agent
  const runner = new EnhancedAgentRunner(llmClient, options);
  await runner.run();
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

// Run the enhanced agent
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}