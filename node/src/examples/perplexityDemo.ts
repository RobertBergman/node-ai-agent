/**
 * Demo script showcasing the PerplexitySearchTool
 * This demonstrates direct usage of the OpenAI TypeScript library with OpenRouter.ai
 */

import 'dotenv/config';
import { PerplexitySearchTool } from '../tools/tools.js';

interface SearchResult {
  query: string;
  result: string;
  timestamp: string;
}

/**
 * Demo class to showcase PerplexitySearchTool functionality
 */
class PerplexitySearchDemo {
  private searchTool: PerplexitySearchTool;
  private searchHistory: SearchResult[] = [];

  constructor() {
    this.searchTool = new PerplexitySearchTool();
  }

  /**
   * Display demo header
   */
  private showHeader(): void {
    console.log('\n' + '='.repeat(70));
    console.log('🔍 PERPLEXITY SONAR PRO SEARCH - OPENAI LIBRARY DEMO');
    console.log('='.repeat(70));
    console.log('This demo shows how to use the OpenAI TypeScript library directly');
    console.log('with OpenRouter.ai to access Perplexity Sonar Pro Search model.');
    console.log('='.repeat(70) + '\n');
  }

  /**
   * Display search results
   */
  private displayResult(result: string): void {
    console.log('📄 SEARCH RESULTS:\n');
    console.log(result);
    console.log('\n' + '-'.repeat(70) + '\n');
  }

  /**
   * Perform a search and store the result
   */
  private async performSearch(query: string, options?: any): Promise<string> {
    const args: any = { query, ...options };
    const result = await this.searchTool.execute(args);
    
    this.searchHistory.push({
      query,
      result,
      timestamp: new Date().toISOString(),
    });

    return result;
  }

  /**
   * Demo various search configurations
   */
  async runDemo(): Promise<void> {
    this.showHeader();

    // Demo 1: Basic search
    console.log('🔍 Demo 1: Basic search for latest tech news');
    const basicResult = await this.performSearch('latest developments in artificial intelligence 2024');
    this.displayResult(basicResult);

    // Demo 2: Search with custom system prompt
    console.log('🔍 Demo 2: Search with custom system prompt for technical focus');
    const technicalResult = await this.performSearch(
      'What are the best programming languages for AI development in 2024?',
      {
        system_prompt: 'You are a technical expert. Focus on practical implementation details and code examples.',
        temperature: 0.3,
        max_tokens: 800,
      }
    );
    this.displayResult(technicalResult);

    // Demo 3: Creative search with higher temperature
    console.log('🔍 Demo 3: Search with higher creativity for market analysis');
    const creativeResult = await this.performSearch(
      'Analyze the future of remote work technology trends',
      {
        system_prompt: 'You are a business analyst. Provide strategic insights and predictions.',
        temperature: 0.7,
        max_tokens: 600,
      }
    );
    this.displayResult(creativeResult);

    // Demo 4: Current events search
    console.log('🔍 Demo 4: Current events search');
    const currentEventsResult = await this.performSearch(
      'What happened in technology news today?',
      {
        system_prompt: 'You are a news reporter. Focus on factual, up-to-date information with sources.',
        temperature: 0.1,
        max_tokens: 1000,
      }
    );
    this.displayResult(currentEventsResult);

    // Show search history
    this.showHistory();

    // Show tool information
    this.showToolInfo();
  }

  /**
   * Display search history
   */
  private showHistory(): void {
    console.log('📚 SEARCH HISTORY:\n');
    this.searchHistory.forEach((search, index) => {
      console.log(`${index + 1}. Query: "${search.query}"`);
      console.log(`   Time: ${new Date(search.timestamp).toLocaleString()}`);
      console.log(`   Length: ${search.result.length} characters\n`);
    });
  }

  /**
   * Show tool information
   */
  private showToolInfo(): void {
    console.log('🛠️  TOOL INFORMATION:\n');
    console.log(`Name: ${this.searchTool.name}`);
    console.log(`Description: ${this.searchTool.description}`);
    console.log('Parameters:');
    console.log('  - query (required): Search query string');
    console.log('  - system_prompt (optional): Custom system prompt');
    console.log('  - temperature (optional): Response creativity (0.0-2.0, default: 0.2)');
    console.log('  - max_tokens (optional): Maximum response length (default: 1000)');
    console.log('\n💡 This tool uses:');
    console.log('  - OpenAI TypeScript library');
    console.log('  - OpenRouter.ai as the API endpoint');
    console.log('  - perplexity/sonar-pro-search model');
    console.log('  - Direct API integration for maximum control\n');
  }

  /**
   * Interactive search mode
   */
  async interactiveMode(): Promise<void> {
    console.log('\n🔄 INTERACTIVE MODE\n');
    console.log('Enter search queries (or "quit" to exit):\n');

    const readline = await import('readline');
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      prompt: '🔍 Search> ',
    });

    rl.prompt();

    rl.on('line', async (line) => {
      const query = line.trim();

      if (query.toLowerCase() === 'quit' || query.toLowerCase() === 'exit') {
        console.log('\n👋 Goodbye!');
        rl.close();
        return;
      }

      if (!query) {
        rl.prompt();
        return;
      }

      try {
        console.log('\n⚙️  Searching...\n');
        const result = await this.performSearch(query, {
          temperature: 0.3,
          max_tokens: 800,
        });
        this.displayResult(result);
      } catch (error) {
        console.error(`\n❌ Search error: ${error instanceof Error ? error.message : String(error)}\n`);
      }

      rl.prompt();
    });

    rl.on('close', () => {
      console.log('\n👋 Interactive session ended');
    });
  }
}

/**
 * Main demo function
 */
async function main() {
  const demo = new PerplexitySearchDemo();

  // Check if API key is available
  if (!process.env.OPENROUTER_API_KEY) {
    console.error('❌ Error: OPENROUTER_API_KEY not found in environment variables');
    console.log('Please set your OpenRouter API key in the .env file');
    process.exit(1);
  }

  // Check command line arguments
  const args = process.argv.slice(2);
  const interactive = args.includes('--interactive') || args.includes('-i');

  if (interactive) {
    await demo.interactiveMode();
  } else {
    await demo.runDemo();
  }
}

// Run the demo
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}