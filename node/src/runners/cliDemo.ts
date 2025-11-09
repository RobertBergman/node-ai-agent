/**
 * Demonstration of the Enhanced Claude Code Style CLI
 *
 * This script shows the new features and how to use the enhanced interface
 */

import { EnhancedAgentRunner } from './enhancedMain.js';
import { OpenRouterClient } from '../llm/llmClients.js';
import { createInterface } from 'readline';

export interface DemoScenario {
  name: string;
  description: string;
  commands: string[];
  expectedOutput: string[];
}

/**
 * Demo scenarios showing different features
 */
const demoScenarios: DemoScenario[] = [
  {
    name: 'Basic Commands',
    description: 'Show basic command system',
    commands: ['help', 'status', 'clear', 'quit'],
    expectedOutput: [
      'Available Commands',
      'Agent Status',
      'Screen cleared',
    ],
  },
  {
    name: 'File Operations',
    description: 'Demonstrate file operation interface',
    commands: ['file list .', 'file read package.json', 'quit'],
    expectedOutput: [
      'Listing files',
      'File contents',
    ],
  },
  {
    name: 'Tool Management',
    description: 'Show tool management commands',
    commands: ['tool list', 'tool info ReadFileTool', 'quit'],
    expectedOutput: [
      'Available Tools',
      'Tool information',
    ],
  },
  {
    name: 'Task Management',
    description: 'Demonstrate task queue management',
    commands: ['task list', 'status', 'task clear', 'quit'],
    expectedOutput: [
      'Task Queue',
      'Agent status',
    ],
  },
  {
    name: 'Configuration',
    description: 'Show configuration management',
    commands: ['config show', 'config get theme', 'config set theme dark', 'quit'],
    expectedOutput: [
      'Current configuration',
      'Configuration updated',
    ],
  },
  {
    name: 'Hook System',
    description: 'Demonstrate automation hooks',
    commands: ['hook list', 'hook add test-hook echo "test"', 'hook test test-hook', 'quit'],
    expectedOutput: [
      'Registered hooks',
      'Hook test completed',
    ],
  },
];

/**
 * Interactive demo runner
 */
export class CLIDemoRunner {
  private scenarios: DemoScenario[];
  private currentScenarioIndex = 0;

  constructor() {
    this.scenarios = demoScenarios;
  }

  /**
   * Display welcome message and scenario list
   */
  private displayWelcome(): void {
    console.log('╔════════════════════════════════════════════════════════════╗');
    console.log('║              ENHANCED CLI DEMONSTRATION                    ║');
    console.log('╠════════════════════════════════════════════════════════════╣');
    console.log('║  This demo showcases the new Claude Code style features:  ║');
    console.log('║                                                            ║');
    console.log('║  • Advanced command system with subcommands               ║');
    console.log('║  • Rich terminal UI with colors and formatting            ║');
    console.log('║  • Hook system for automation                             ║');
    console.log('║  • Interactive configuration management                   ║');
    console.log('║  • File operation interface                               ║');
    console.log('║  • Context-aware command processing                       ║');
    console.log('║                                                            ║');
    console.log('║  Available demo scenarios:                                ║');
    console.log('╚════════════════════════════════════════════════════════════╝\n');

    this.scenarios.forEach((scenario, index) => {
      console.log(`${index + 1}. ${scenario.name}`);
      console.log(`   ${scenario.description}\n`);
    });

    console.log('How to use:');
    console.log('  • Select a scenario by number (1-6)');
    console.log('  • Type "auto" to run all scenarios automatically');
    console.log('  • Type "manual" to try the CLI yourself');
    console.log('  • Type "help" for additional commands');
    console.log('  • Type "quit" to exit the demo\n');
  }

  /**
   * Run a specific scenario
   */
  private async runScenario(scenario: DemoScenario): Promise<void> {
    console.log(`\n🔍 Running scenario: ${scenario.name}`);
    console.log(`📋 Description: ${scenario.description}\n`);

    // Show what commands will be executed
    console.log('Commands to be executed:');
    scenario.commands.forEach((cmd, index) => {
      console.log(`  ${index + 1}. ${cmd}`);
    });

    // Simulate command execution
    for (let i = 0; i < scenario.commands.length; i++) {
      const command = scenario.commands[i];
      console.log(`\n⚡ Executing: ${command}`);
      
      // Simulate processing time
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Show expected output
      if (scenario.expectedOutput[i]) {
        console.log(`📤 Expected: ${scenario.expectedOutput[i]}`);
      }
      
      // Simulate some actual command processing
      await this.simulateCommand(command);
    }

    console.log(`\n✅ Scenario "${scenario.name}" completed!\n`);
  }

  /**
   * Simulate command execution
   */
  private async simulateCommand(command: string): Promise<void> {
    const parts = command.trim().split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const args = parts.slice(1);

    switch (cmd) {
      case 'help':
        console.log('Available Commands:');
        console.log('  System: help, status, clear, reset, quit');
        console.log('  Agent: process, task');
        console.log('  Tools: tool list|info|execute');
        console.log('  Files: file read|write|edit|diff|search');
        console.log('  Config: config get|set|show|reset');
        console.log('  Hooks: hook list|add|remove|test');
        break;

      case 'status':
        const stats = this.generateMockStats();
        console.log('Agent Status:');
        console.log(`  State: ${stats.state}`);
        console.log(`  Messages: ${stats.messages}`);
        console.log(`  Tasks: ${stats.tasks} total, ${stats.pending} pending`);
        console.log(`  Uptime: ${stats.uptime}`);
        break;

      case 'clear':
        console.log('🧹 Screen cleared');
        break;

      case 'quit':
        console.log('👋 Goodbye!');
        break;

      case 'file':
        if (args[0] === 'list') {
          console.log('📁 File Structure:');
          console.log('  📄 package.json');
          console.log('  📁 src/');
          console.log('    📄 runners/');
          console.log('    📁 agents/');
          console.log('    📁 tools/');
        } else if (args[0] === 'read') {
          console.log(`📖 Reading file: ${args[1]}`);
          console.log('File content would be displayed here with syntax highlighting');
        }
        break;

      case 'tool':
        if (args[0] === 'list') {
          console.log('🔧 Available Tools:');
          console.log('  • ReadFileTool - Read file contents');
          console.log('  • WriteFileTool - Write content to files');
          console.log('  • EditFileTool - Edit file contents');
          console.log('  • SearchTool - Search capabilities');
          console.log('  • PerplexitySearchTool - Web search');
        } else if (args[0] === 'info') {
          console.log(`🔍 Tool Info: ${args[1]}`);
          console.log('  Description: Read file contents from filesystem');
          console.log('  Usage: read_file(path: string)');
          console.log('  Parameters: path (required)');
        }
        break;

      case 'task':
        if (args[0] === 'list') {
          console.log('📋 Task Queue:');
          console.log('  No pending tasks');
        }
        break;

      case 'config':
        if (args[0] === 'show') {
          console.log('⚙️ Current Configuration:');
          console.log('  theme: default');
          console.log('  prompt: enhanced');
          console.log('  colors: true');
          console.log('  autoSave: true');
        } else if (args[0] === 'get') {
          console.log(`📝 Config value for ${args[1]}: ${this.getConfigValue(args[1])}`);
        } else if (args[0] === 'set') {
          console.log(`✅ Set config ${args[1]} = ${args[2]}`);
        }
        break;

      case 'hook':
        if (args[0] === 'list') {
          console.log('🔗 Registered Hooks:');
          console.log('  prettier-pre-command (disabled)');
          console.log('  typescript-check-post-agent (disabled)');
          console.log('  git-status-post-command (disabled)');
        } else if (args[0] === 'add') {
          console.log(`➕ Added hook: ${args[1]}`);
        } else if (args[0] === 'test') {
          console.log(`🧪 Testing hook: ${args[1]}`);
          console.log('  Command: echo "test"');
          console.log('  ✅ Hook test successful');
        }
        break;

      default:
        console.log(`🤖 Processing: "${command}"`);
        console.log('Agent would process this message and provide a response');
        break;
    }
  }

  /**
   * Generate mock statistics
   */
  private generateMockStats(): any {
    return {
      state: 'IDLE',
      messages: 42,
      tasks: 3,
      pending: 1,
      uptime: '2m 15s',
    };
  }

  /**
   * Get configuration value (mock)
   */
  private getConfigValue(key: string): string {
    const config: Record<string, string> = {
      theme: 'default',
      prompt: 'enhanced',
      colors: 'true',
      autoSave: 'true',
    };
    return config[key] || 'unknown';
  }

  /**
   * Run all scenarios automatically
   */
  private async runAllScenarios(): Promise<void> {
    console.log('🚀 Running all scenarios automatically...\n');

    for (const scenario of this.scenarios) {
      await this.runScenario(scenario);
      await new Promise(resolve => setTimeout(resolve, 1000)); // Pause between scenarios
    }

    console.log('🎉 All scenarios completed!');
  }

  /**
   * Start interactive demo
   */
  public async start(): Promise<void> {
    this.displayWelcome();

    const rl = createInterface({
      input: process.stdin,
      output: process.stdout,
      prompt: 'demo> ',
    });

    rl.on('line', async (line) => {
      const input = line.trim().toLowerCase();

      if (input === 'quit' || input === 'exit') {
        console.log('👋 Demo ended. Goodbye!');
        rl.close();
        return;
      }

      if (input === 'help') {
        this.displayWelcome();
        rl.prompt();
        return;
      }

      if (input === 'auto') {
        await this.runAllScenarios();
        rl.prompt();
        return;
      }

      if (input === 'manual') {
        await this.startManualDemo();
        rl.close();
        return;
      }

      // Check if it's a scenario number
      const scenarioNum = parseInt(input);
      if (scenarioNum >= 1 && scenarioNum <= this.scenarios.length) {
        const scenario = this.scenarios[scenarioNum - 1];
        await this.runScenario(scenario);
      } else {
        console.log('❌ Invalid command. Type help for available options.');
      }

      rl.prompt();
    });

    rl.prompt();
  }

  /**
   * Start manual demo (launch the actual enhanced CLI)
   */
  async startManualDemo(): Promise<void> {
    console.log('🚀 Launching enhanced CLI...\n');

    try {
      // Create LLM client
      const llmClient = new OpenRouterClient({
        model: 'minimax/minimax-m2:free',
        siteUrl: 'https://github.com/yourusername/enhanced_agent',
        siteName: 'Enhanced CLI Demo',
      });

      // Create and run enhanced agent
      const runner = new EnhancedAgentRunner(llmClient, {
        configPath: 'claude-settings.json',
        verbose: true,
      });

      await runner.run();
    } catch (error) {
      console.error('❌ Error starting enhanced CLI:', error);
    }
  }
}

/**
 * Main function for the demo
 */
async function main() {
  const args = process.argv.slice(2);
  
  if (args.includes('--auto')) {
    // Run demo automatically
    const demo = new CLIDemoRunner();
    await demo.start();
  } else if (args.includes('--manual')) {
    // Launch manual demo directly
    const demo = new CLIDemoRunner();
    await demo.startManualDemo();
  } else {
    // Interactive demo
    const demo = new CLIDemoRunner();
    await demo.start();
  }
}

// Run the demo
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error) => {
    console.error('Demo error:', error);
    process.exit(1);
  });
}