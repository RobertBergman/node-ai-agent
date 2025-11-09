/**
 * Tool implementations.
 *
 * SRP (Single Responsibility Principle):
 * - Each tool class has one job and one reason to change
 * - PingTool only handles ping functionality
 *
 * OCP (Open/Closed Principle):
 * - Easy to add new tools by creating new classes
 * - No need to modify existing tool code
 */

import { exec } from 'child_process';
import { promisify } from 'util';
import { platform } from 'os';
import { readFile, writeFile, readdir, stat, copyFile } from 'fs/promises';
import { resolve, join } from 'path';
import https from 'https';
import http from 'http';
import { createWriteStream } from 'fs';
import type { Tool } from '../core/protocols.js';

const execAsync = promisify(exec);

/**
 * SRP: Handles ONLY ping functionality
 */
export class PingTool implements Tool {
  readonly name = 'ping';
  readonly description = 'Ping a host on the internet to check connectivity';

  readonly parameters = {
    type: 'object',
    properties: {
      host: {
        type: 'string',
        description: 'Hostname or IP address to ping',
      },
    },
    required: ['host'],
  };

  async execute(args: Record<string, unknown>): Promise<string> {
    const host = args.host as string;

    try {
      const isWindows = platform() === 'win32';
      const command = isWindows
        ? `ping -n 5 ${host}`
        : `ping -c 5 ${host}`;

      const { stdout } = await execAsync(command, {
        timeout: 10000,
      });

      return stdout;
    } catch (error) {
      return `error: ${error instanceof Error ? error.message : String(error)}`;
    }
  }
}

/**
 * SRP: Handles ONLY file reading functionality
 */
export class ReadFileTool implements Tool {
  readonly name = 'read_file';
  readonly description = 'Read the contents of a file from the filesystem';

  readonly parameters = {
    type: 'object',
    properties: {
      path: {
        type: 'string',
        description: 'Path to the file to read (relative or absolute)',
      },
    },
    required: ['path'],
  };

  async execute(args: Record<string, unknown>): Promise<string> {
    const filePath = args.path as string;

    try {
      const absolutePath = resolve(filePath);
      const content = await readFile(absolutePath, 'utf-8');
      return content;
    } catch (error) {
      return `error: ${error instanceof Error ? error.message : String(error)}`;
    }
  }
}

/**
 * SRP: Handles ONLY file writing functionality
 */
export class WriteFileTool implements Tool {
  readonly name = 'write_file';
  readonly description = 'Write content to a file (creates new file or overwrites existing)';

  readonly parameters = {
    type: 'object',
    properties: {
      path: {
        type: 'string',
        description: 'Path to the file to write (relative or absolute)',
      },
      content: {
        type: 'string',
        description: 'Content to write to the file',
      },
    },
    required: ['path', 'content'],
  };

  async execute(args: Record<string, unknown>): Promise<string> {
    const filePath = args.path as string;
    const content = args.content as string;

    try {
      const absolutePath = resolve(filePath);
      await writeFile(absolutePath, content, 'utf-8');
      return `Successfully wrote ${content.length} characters to ${absolutePath}`;
    } catch (error) {
      return `error: ${error instanceof Error ? error.message : String(error)}`;
    }
  }
}

/**
 * SRP: Handles ONLY file editing functionality
 */
export class EditFileTool implements Tool {
  readonly name = 'edit_file';
  readonly description = 'Edit a file by replacing old text with new text';

  readonly parameters = {
    type: 'object',
    properties: {
      path: {
        type: 'string',
        description: 'Path to the file to edit (relative or absolute)',
      },
      old_text: {
        type: 'string',
        description: 'The exact text to find and replace',
      },
      new_text: {
        type: 'string',
        description: 'The new text to replace with',
      },
    },
    required: ['path', 'old_text', 'new_text'],
  };

  async execute(args: Record<string, unknown>): Promise<string> {
    const filePath = args.path as string;
    const oldText = args.old_text as string;
    const newText = args.new_text as string;

    try {
      const absolutePath = resolve(filePath);
      const content = await readFile(absolutePath, 'utf-8');

      if (!content.includes(oldText)) {
        return `error: Could not find the specified text in ${absolutePath}`;
      }

      const updatedContent = content.replace(oldText, newText);
      await writeFile(absolutePath, updatedContent, 'utf-8');

      return `Successfully edited ${absolutePath}`;
    } catch (error) {
      return `error: ${error instanceof Error ? error.message : String(error)}`;
    }
  }
}

/**
 * SRP: Handles ONLY file copying functionality
 */
export class CopyFileTool implements Tool {
  readonly name = 'copy_file';
  readonly description = 'Copy a file from source to destination';

  readonly parameters = {
    type: 'object',
    properties: {
      source: {
        type: 'string',
        description: 'Path to the source file to copy (relative or absolute)',
      },
      destination: {
        type: 'string',
        description: 'Path to the destination where the file will be copied (relative or absolute)',
      },
    },
    required: ['source', 'destination'],
  };

  async execute(args: Record<string, unknown>): Promise<string> {
    const source = args.source as string;
    const destination = args.destination as string;

    try {
      const absoluteSource = resolve(source);
      const absoluteDestination = resolve(destination);

      await copyFile(absoluteSource, absoluteDestination);

      return `Successfully copied ${absoluteSource} to ${absoluteDestination}`;
    } catch (error) {
      return `error: ${error instanceof Error ? error.message : String(error)}`;
    }
  }
}

/**
 * SRP: Handles ONLY file downloading functionality
 */
export class DownloadFileTool implements Tool {
  readonly name = 'download_file';
  readonly description = 'Download a file from a URL to local filesystem';

  readonly parameters = {
    type: 'object',
    properties: {
      url: {
        type: 'string',
        description: 'URL of the file to download',
      },
      destination: {
        type: 'string',
        description: 'Local path where the file will be saved (relative or absolute)',
      },
    },
    required: ['url', 'destination'],
  };

  async execute(args: Record<string, unknown>): Promise<string> {
    const url = args.url as string;
    const destination = args.destination as string;

    try {
      const absoluteDestination = resolve(destination);

      await this.downloadFile(url, absoluteDestination);

      return `Successfully downloaded ${url} to ${absoluteDestination}`;
    } catch (error) {
      return `error: ${error instanceof Error ? error.message : String(error)}`;
    }
  }

  private downloadFile(url: string, destination: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const protocol = url.startsWith('https') ? https : http;
      const file = createWriteStream(destination);

      protocol
        .get(url, (response) => {
          // Handle redirects
          if (response.statusCode === 301 || response.statusCode === 302) {
            const redirectUrl = response.headers.location;
            if (redirectUrl) {
              file.close();
              this.downloadFile(redirectUrl, destination)
                .then(resolve)
                .catch(reject);
              return;
            }
          }

          if (response.statusCode !== 200) {
            file.close();
            reject(
              new Error(`Failed to download: HTTP ${response.statusCode}`)
            );
            return;
          }

          response.pipe(file);

          file.on('finish', () => {
            file.close();
            resolve();
          });

          file.on('error', (err) => {
            file.close();
            reject(err);
          });
        })
        .on('error', (err) => {
          file.close();
          reject(err);
        });
    });
  }
}

/**
 * SRP: Handles ONLY directory listing functionality
 */
export class ListFilesTool implements Tool {
  readonly name = 'list_files';
  readonly description = 'List files and directories in a given path';

  readonly parameters = {
    type: 'object',
    properties: {
      path: {
        type: 'string',
        description: 'Path to the directory to list (relative or absolute). Defaults to current directory if not provided',
      },
      show_details: {
        type: 'boolean',
        description: 'Whether to show file details (size, type). Defaults to false',
      },
    },
    required: [],
  };

  async execute(args: Record<string, unknown>): Promise<string> {
    const dirPath = (args.path as string) || '.';
    const showDetails = (args.show_details as boolean) || false;

    try {
      const absolutePath = resolve(dirPath);
      const entries = await readdir(absolutePath);

      if (entries.length === 0) {
        return `Directory is empty: ${absolutePath}`;
      }

      if (!showDetails) {
        return `Files in ${absolutePath}:\n${entries.join('\n')}`;
      }

      // Show details with file/directory type and size
      const details = await Promise.all(
        entries.map(async (entry) => {
          try {
            const entryPath = join(absolutePath, entry);
            const stats = await stat(entryPath);
            const type = stats.isDirectory() ? 'DIR' : 'FILE';
            const size = stats.isDirectory() ? '' : ` (${stats.size} bytes)`;
            return `[${type}] ${entry}${size}`;
          } catch {
            return `[UNKNOWN] ${entry}`;
          }
        })
      );

      return `Files in ${absolutePath}:\n${details.join('\n')}`;
    } catch (error) {
      return `error: ${error instanceof Error ? error.message : String(error)}`;
    }
  }
}

/**
 * SRP: Handles ONLY web search functionality using Perplexity AI
 */
export class SearchTool implements Tool {
  readonly name = 'search';
  readonly description = 'Search the web using Perplexity AI to get current information';

  readonly parameters = {
    type: 'object',
    properties: {
      query: {
        type: 'string',
        description: 'Search query to find current information on the web',
      },
      follow_up_questions: {
        type: 'integer',
        description: 'Number of follow-up questions to generate (0-5, default: 2)',
        minimum: 0,
        maximum: 5,
      },
    },
    required: ['query'],
  };

  async execute(args: Record<string, unknown>): Promise<string> {
    const query = args.query as string;
    const followUpQuestions = (args.follow_up_questions as number) || 2;

    try {
      // Dynamic import to avoid circular dependencies
      const { OpenRouterClient } = await import('../llm/llmClients.js');
      
      const searchClient = new OpenRouterClient({
        model: 'perplexity/sonar-pro-search',
        apiKey: process.env.OPENROUTER_API_KEY,
        siteUrl: process.env.SITE_URL,
        siteName: process.env.SITE_NAME || 'LLM Agent',
      });

      const messages = [
        {
          role: 'user' as const,
          content: query,
        },
      ];

      const response = await searchClient.complete(messages, []);
      
      if (response.choices && response.choices[0]) {
        const content = response.choices[0].message.content;
        
        // Format the response with metadata
        return `🔍 Search Query: ${query}\n\n` +
               `📄 Results:\n${content}\n\n` +
               `💡 Follow-up questions: ${followUpQuestions}`;
      } else {
        return `No search results found for: ${query}`;
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      
      // Check for specific API errors
      if (errorMessage.includes('401') || errorMessage.includes('unauthorized')) {
        return `Search error: Invalid API key. Please check your OPENROUTER_API_KEY environment variable.`;
      } else if (errorMessage.includes('429') || errorMessage.includes('rate limit')) {
        return `Search error: Rate limit exceeded. Please try again later.`;
      } else if (errorMessage.includes('402') || errorMessage.includes('payment required')) {
        return `Search error: Insufficient credits. Please check your OpenRouter account.`;
      } else {
        return `Search error: ${errorMessage}`;
      }
    }
  }
}

/**
 * SRP: Handles ONLY direct web search functionality using OpenAI library with OpenRouter
 * This tool demonstrates direct usage of the OpenAI TypeScript library
 */
export class PerplexitySearchTool implements Tool {
  readonly name = 'perplexity_search';
  readonly description = 'Direct search using Perplexity Sonar Pro Search model via OpenRouter.ai using OpenAI library';

  readonly parameters = {
    type: 'object',
    properties: {
      query: {
        type: 'string',
        description: 'Search query to find current information on the web',
      },
      system_prompt: {
        type: 'string',
        description: 'Optional system prompt to guide the search behavior',
        default: 'You are a helpful research assistant. Provide accurate, up-to-date information with proper citations.',
      },
      temperature: {
        type: 'number',
        description: 'Temperature for response generation (0.0 to 2.0, default: 0.2)',
        minimum: 0.0,
        maximum: 2.0,
        default: 0.2,
      },
      max_tokens: {
        type: 'integer',
        description: 'Maximum tokens in the response (default: 1000)',
        default: 1000,
      },
    },
    required: ['query'],
  };

  async execute(args: Record<string, unknown>): Promise<string> {
    const query = args.query as string;
    const systemPrompt = (args.system_prompt as string) || 'You are a helpful research assistant. Provide accurate, up-to-date information with proper citations.';
    const temperature = (args.temperature as number) || 0.2;
    const maxTokens = (args.max_tokens as number) || 1000;

    try {
      // Direct import of OpenAI library as requested
      const OpenAI = (await import('openai')).default;
      
      // Initialize OpenAI client with OpenRouter base URL
      const client = new OpenAI({
        baseURL: 'https://openrouter.ai/api/v1',
        apiKey: process.env.OPENROUTER_API_KEY,
      });

      // Prepare messages for the Perplexity model
      const messages: any[] = [
        {
          role: 'system',
          content: systemPrompt,
        },
        {
          role: 'user',
          content: query,
        },
      ];

      // Create completion using the Perplexity Sonar Pro Search model
      const completion = await client.chat.completions.create({
        model: 'perplexity/sonar-pro-search',
        messages,
        temperature,
        max_tokens: maxTokens,
        // OpenRouter-specific headers
        // @ts-expect-error - OpenRouter specific headers
        extra_headers: {
          'HTTP-Referer': process.env.SITE_URL || 'https://your-app.example.com',
          'X-Title': process.env.SITE_NAME || 'LLM Agent with Perplexity',
        },
      });

      // Extract and format the response
      if (completion.choices && completion.choices[0] && completion.choices[0].message) {
        const content = completion.choices[0].message.content;
        const usage = completion.usage;
        
        return `🔍 **Perplexity Search Results**\n\n` +
               `**Query:** ${query}\n\n` +
               `**Response:**\n${content}\n\n` +
               `**Usage Stats:**\n` +
               `• Prompt tokens: ${usage?.prompt_tokens || 'N/A'}\n` +
               `• Completion tokens: ${usage?.completion_tokens || 'N/A'}\n` +
               `• Total tokens: ${usage?.total_tokens || 'N/A'}\n` +
               `**Model:** perplexity/sonar-pro-search\n` +
               `**Temperature:** ${temperature}\n` +
               `**Max Tokens:** ${maxTokens}`;
      } else {
        return `❌ No search results found for: ${query}`;
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      
      // Enhanced error handling for common issues
      if (errorMessage.includes('401') || errorMessage.includes('unauthorized')) {
        return `❌ **Authentication Error**: Invalid API key. Please check your OPENROUTER_API_KEY environment variable.`;
      } else if (errorMessage.includes('429') || errorMessage.includes('rate limit')) {
        return `❌ **Rate Limit**: Too many requests. Please try again later.`;
      } else if (errorMessage.includes('402') || errorMessage.includes('payment required')) {
        return `❌ **Payment Required**: Insufficient credits. Please check your OpenRouter account.`;
      } else if (errorMessage.includes('model_not_found')) {
        return `❌ **Model Error**: The perplexity/sonar-pro-search model is not available or accessible.`;
      } else {
        return `❌ **Search Error**: ${errorMessage}`;
      }
    }
  }
}
