/**
 * Custom CLI Experience
 *
 * Advanced CLI with:
 * - Seamless multiline text handling
 * - Image preview and attachment
 * - Rich formatting
 * - Interactive prompts
 */

import 'dotenv/config';
import { OpenAIClient, OpenRouterClient } from '../llm/llmClients.js';
import { ConversationContext } from '../core/context.js';
import { createDefaultToolRegistry } from '../tools/toolRegistry.js';
import { UnifiedAgent } from '../agents/unifiedAgent.js';
import { parseMultimodalInput, processImageInput, type ImageData } from '../utils/imageUtils.js';
import { readFile } from 'fs/promises';
import { existsSync } from 'fs';
import { basename, extname } from 'path';

// ANSI color codes
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',

  // Text colors
  black: '\x1b[30m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',

  // Background colors
  bgBlack: '\x1b[40m',
  bgRed: '\x1b[41m',
  bgGreen: '\x1b[42m',
  bgYellow: '\x1b[43m',
  bgBlue: '\x1b[44m',
  bgMagenta: '\x1b[45m',
  bgCyan: '\x1b[46m',
  bgWhite: '\x1b[47m',
};

interface AttachedImage {
  path: string;
  data: ImageData;
  size?: number;
  name: string;
}

class CustomCLI {
  private agent: UnifiedAgent;
  private attachedImages: AttachedImage[] = [];
  private conversationMode: 'single' | 'multi' = 'multi'; // Default to multi-line support

  constructor(agent: UnifiedAgent) {
    this.agent = agent;
  }

  /**
   * Print colored text
   */
  private print(text: string, color: keyof typeof colors = 'reset'): void {
    console.log(colors[color] + text + colors.reset);
  }

  /**
   * Print a styled header
   */
  private printHeader(): void {
    console.clear();
    this.print('╔═══════════════════════════════════════════════════════════════╗', 'cyan');
    this.print('║              🤖 CUSTOM AI ASSISTANT CLI                       ║', 'cyan');
    this.print('╠═══════════════════════════════════════════════════════════════╣', 'cyan');
    this.print('║  Multimodal AI Agent - Paste text, attach images, get help    ║', 'white');
    this.print('╚═══════════════════════════════════════════════════════════════╝', 'cyan');
    console.log('');
    this.print('💡 Tips:', 'yellow');
    this.print('  • Type or paste your message and press Enter to send', 'dim');
    this.print('  • Type /attach <file.png> to attach images', 'dim');
    this.print('  • Type /images to see attached images', 'dim');
    this.print('  • Type /clear to remove all attachments', 'dim');
    this.print('  • Type /help for all commands', 'dim');
    console.log('');
  }

  /**
   * Print help information
   */
  private printHelp(): void {
    this.print('\n📖 Available Commands:', 'cyan');
    console.log('');

    this.print('  Message Commands:', 'yellow');
    console.log('    <your message>      - Type or paste, then press Enter to send');
    console.log('');

    this.print('  Image Commands:', 'yellow');
    console.log('    /attach <path>      - Attach an image file');
    console.log('    /images             - List attached images');
    console.log('    /clear              - Clear all attachments');
    console.log('');

    this.print('  Agent Commands:', 'yellow');
    console.log('    /status             - Show agent status');
    console.log('    /queue              - Show task queue');
    console.log('    /tools              - List available tools');
    console.log('    /reset              - Reset conversation');
    console.log('');

    this.print('  System Commands:', 'yellow');
    console.log('    /help               - Show this help');
    console.log('    /exit, /quit        - Exit the CLI');
    console.log('');
  }

  /**
   * Attach an image
   */
  private async attachImage(path: string): Promise<void> {
    try {
      // Check if file exists
      if (!existsSync(path)) {
        this.print(`❌ File not found: ${path}`, 'red');
        return;
      }

      // Process image
      const imageData = await processImageInput(path);
      if (!imageData) {
        this.print(`❌ Could not process image: ${path}`, 'red');
        return;
      }

      // Get file stats
      const stats = await readFile(path);
      const size = stats.length;
      const name = basename(path);

      // Add to attachments
      this.attachedImages.push({
        path,
        data: imageData,
        size,
        name,
      });

      this.print(`✅ Image attached: ${name} (${this.formatBytes(size)})`, 'green');
    } catch (error) {
      this.print(`❌ Error attaching image: ${error instanceof Error ? error.message : String(error)}`, 'red');
    }
  }

  /**
   * Format bytes to human readable
   */
  private formatBytes(bytes: number): string {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  /**
   * List attached images
   */
  private listImages(): void {
    if (this.attachedImages.length === 0) {
      this.print('📎 No images attached', 'dim');
      return;
    }

    this.print(`\n📎 Attached Images (${this.attachedImages.length}):`, 'cyan');
    this.attachedImages.forEach((img, idx) => {
      const sizeStr = img.size ? ` - ${this.formatBytes(img.size)}` : '';
      console.log(`  ${idx + 1}. ${img.name}${sizeStr}`);
      console.log(`     ${colors.dim}${img.path}${colors.reset}`);
    });
    console.log('');
  }

  /**
   * Clear attachments
   */
  private clearAttachments(): void {
    const count = this.attachedImages.length;
    this.attachedImages = [];
    this.print(`✅ Cleared ${count} attachment(s)`, 'green');
  }

  /**
   * Process user message
   */
  private async processMessage(input: string): Promise<void> {
    try {
      // Show processing indicator
      this.print('\n⚙️  Processing...', 'cyan');

      // Parse for additional images in text
      const { text, images: detectedImages } = await parseMultimodalInput(input);

      // Combine attached images with detected images
      const allImages = [
        ...this.attachedImages.map(img => img.data),
        ...detectedImages,
      ];

      // Show what we're processing
      if (allImages.length > 0) {
        this.print(`🖼️  Including ${allImages.length} image(s)`, 'magenta');
      }

      // Process with agent
      const response = await this.agent.processMessage(text || input);

      // Display response
      console.log('');
      this.print('━'.repeat(60), 'dim');
      this.print('🤖 Assistant:', 'green');
      console.log('');
      console.log(response);
      console.log('');
      this.print('━'.repeat(60), 'dim');
      console.log('');

      // Clear attachments after successful send
      if (this.attachedImages.length > 0) {
        this.attachedImages = [];
        this.print('📎 Attachments cleared', 'dim');
      }

    } catch (error) {
      this.print(`\n❌ Error: ${error instanceof Error ? error.message : String(error)}`, 'red');
    }
  }

  /**
   * Handle command
   */
  private async handleCommand(input: string, rl: any): Promise<boolean> {
    const parts = input.trim().split(/\s+/);
    const command = parts[0].toLowerCase();
    const args = parts.slice(1);

    switch (command) {
      case '/exit':
      case '/quit':
        this.print('\n👋 Goodbye!', 'cyan');
        await this.agent.shutdown();
        return true; // Signal to exit

      case '/help':
        this.printHelp();
        break;

      case '/attach':
        if (args.length === 0) {
          this.print('Usage: /attach <image-path>', 'yellow');
        } else {
          await this.attachImage(args.join(' '));
        }
        break;

      case '/images':
        this.listImages();
        break;

      case '/clear':
        this.clearAttachments();
        break;

      case '/status':
        const status = this.agent.getStatus();
        this.print('\n📊 Agent Status:', 'cyan');
        console.log(`  State: ${status.state.currentState}`);
        console.log(`  Messages: ${status.state.messageCount}`);
        console.log(`  Tasks Created: ${status.statistics.totalTasksCreated}`);
        console.log(`  Tasks Completed: ${status.statistics.totalTasksCompleted}`);
        console.log('');
        break;

      case '/queue':
        const queueStatus = this.agent.getTaskQueueStatus();
        this.print('\n📋 Task Queue:', 'cyan');
        console.log(`  Pending: ${queueStatus.statistics.pending}`);
        console.log(`  In Progress: ${queueStatus.statistics.inProgress}`);
        console.log(`  Completed: ${queueStatus.statistics.completed}`);
        console.log('');
        break;

      case '/tools':
        this.print('\n🔧 Available Tools:', 'cyan');
        this.print('  (Run the agent to see full tool list)', 'dim');
        console.log('');
        break;

      case '/reset':
        await this.agent.reset();
        this.clearAttachments();
        this.print('✅ Conversation reset', 'green');
        break;

      default:
        // Not a command, process as message
        await this.processMessage(input);
    }

    return false; // Continue running
  }

  /**
   * Run the CLI
   */
  async run(): Promise<void> {
    this.printHeader();

    const readline = await import('readline');
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      prompt: colors.green + '💬 You: ' + colors.reset,
    });

    rl.prompt();

    rl.on('line', async (line) => {
      // Ignore empty lines
      if (!line.trim()) {
        rl.prompt();
        return;
      }

      // Submit immediately on Enter
      const shouldExit = await this.handleCommand(line, rl);
      if (shouldExit) {
        rl.close();
        return;
      }

      rl.prompt();
    });

    rl.on('close', () => {
      this.print('\n👋 CLI closed. Goodbye!', 'cyan');
      process.exit(0);
    });
  }
}

/**
 * Main function
 */
async function main() {
  // Choose LLM provider
  const llmClient = new OpenRouterClient({
    model: 'minimax/minimax-m2:free',
    siteUrl: 'https://github.com/yourusername/custom_cli',
    siteName: 'Custom AI CLI',
  });

  // Alternative: Use OpenAI
  // const llmClient = new OpenAIClient('gpt-4o-mini');

  // Set up agent
  const context = new ConversationContext();
  const toolRegistry = createDefaultToolRegistry();
  const agent = new UnifiedAgent(llmClient, toolRegistry, context);

  // Run custom CLI
  const cli = new CustomCLI(agent);
  await cli.run();
}

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n\nReceived SIGINT, shutting down...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n\nReceived SIGTERM, shutting down...');
  process.exit(0);
});

// Run
main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
