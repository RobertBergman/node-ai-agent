/**
 * Code Execution Tool
 *
 * Executes code in various languages with system-aware runtime detection
 */

import type { Tool } from '../core/protocols.js';
import { writeFile, unlink, mkdir } from 'fs/promises';
import { spawn } from 'child_process';
import { join } from 'path';
import { tmpdir } from 'os';
import { getSystemInfo, getExecutionConfig, formatSystemInfo, type SystemInfo } from '../utils/systemDetection.js';

export class CodeExecutionTool implements Tool {
  name = 'execute_code';
  description = 'Execute code in various programming languages. Automatically detects available runtimes on the system and executes code appropriately. Supports JavaScript, Python, Java, C/C++, Bash, PowerShell, and more.';

  parameters = {
    type: 'object' as const,
    properties: {
      code: {
        type: 'string',
        description: 'The code to execute',
      },
      language: {
        type: 'string',
        description: 'Programming language (javascript, python, java, c, cpp, bash, powershell, etc.)',
      },
      timeout: {
        type: 'number',
        description: 'Execution timeout in milliseconds (default: 30000)',
      },
      stdin: {
        type: 'string',
        description: 'Optional input to provide to stdin',
      },
    },
    required: ['code', 'language'],
  };

  private systemInfo: SystemInfo | null = null;
  private tempDir: string;

  constructor() {
    this.tempDir = join(tmpdir(), 'code-execution');
  }

  /**
   * Initialize system info (lazy loading)
   */
  private async ensureSystemInfo(): Promise<void> {
    if (!this.systemInfo) {
      this.systemInfo = await getSystemInfo();
    }
  }

  /**
   * Execute code
   */
  async execute(args: Record<string, unknown>): Promise<string> {
    const code = args.code as string;
    const language = args.language as string;
    const timeout = (args.timeout as number) || 30000;
    const stdin = (args.stdin as string) || '';

    if (!code || !language) {
      return '❌ Error: Both code and language are required';
    }

    await this.ensureSystemInfo();

    if (!this.systemInfo) {
      return '❌ Error: Failed to detect system information';
    }

    // Get execution configuration for the language
    const config = getExecutionConfig(language, this.systemInfo);

    if (!config) {
      const availableRuntimes = this.systemInfo.availableRuntimes
        .filter(r => r.available)
        .map(r => r.name)
        .join(', ');

      return `❌ Error: Language '${language}' is not supported or runtime not available\n\nAvailable runtimes: ${availableRuntimes}`;
    }

    try {
      // Create temp directory if needed
      await mkdir(this.tempDir, { recursive: true });

      let result: { stdout: string; stderr: string; exitCode: number | null };

      if (config.requiresFile) {
        result = await this.executeWithFile(code, config, timeout, stdin);
      } else {
        result = await this.executeInline(code, config, timeout, stdin);
      }

      return this.formatResult(result, language);
    } catch (error) {
      return `❌ Execution error: ${error instanceof Error ? error.message : String(error)}`;
    }
  }

  /**
   * Execute code that requires a file (most languages)
   */
  private async executeWithFile(
    code: string,
    config: { command: string[]; fileExtension: string; language: string },
    timeout: number,
    stdin: string
  ): Promise<{ stdout: string; stderr: string; exitCode: number | null }> {
    const filename = `temp_${Date.now()}${config.fileExtension}`;
    const filepath = join(this.tempDir, filename);

    try {
      // Write code to temp file
      await writeFile(filepath, code, 'utf-8');

      // Special handling for compiled languages
      if (['c', 'cpp', 'c++', 'java'].includes(config.language)) {
        return await this.executeCompiledCode(filepath, config, timeout, stdin);
      }

      // Execute interpreted code
      const command = [...config.command, filepath];
      return await this.runCommand(command, timeout, stdin);
    } finally {
      // Clean up temp file
      try {
        await unlink(filepath);
      } catch {
        // Ignore cleanup errors
      }
    }
  }

  /**
   * Execute compiled code (C/C++/Java)
   */
  private async executeCompiledCode(
    filepath: string,
    config: { command: string[]; fileExtension: string; language: string },
    timeout: number,
    stdin: string
  ): Promise<{ stdout: string; stderr: string; exitCode: number | null }> {
    const outputFile = filepath.replace(config.fileExtension, this.systemInfo?.os === 'windows' ? '.exe' : '');

    try {
      // Compile
      let compileCommand: string[];

      if (config.language === 'java') {
        compileCommand = ['javac', filepath];
      } else {
        compileCommand = [...config.command, filepath, '-o', outputFile];
      }

      const compileResult = await this.runCommand(compileCommand, timeout, '');

      if (compileResult.exitCode !== 0) {
        return {
          stdout: compileResult.stdout,
          stderr: `Compilation failed:\n${compileResult.stderr}`,
          exitCode: compileResult.exitCode,
        };
      }

      // Execute
      let executeCommand: string[];

      if (config.language === 'java') {
        // Extract class name from filepath
        const className = filepath.split(/[/\\]/).pop()?.replace('.java', '') || 'Main';
        executeCommand = ['java', '-cp', this.tempDir, className];
      } else {
        executeCommand = [outputFile];
      }

      return await this.runCommand(executeCommand, timeout, stdin);
    } finally {
      // Clean up compiled file
      try {
        await unlink(outputFile);
      } catch {
        // Ignore cleanup errors
      }
    }
  }

  /**
   * Execute inline code (PowerShell, etc.)
   */
  private async executeInline(
    code: string,
    config: { command: string[] },
    timeout: number,
    stdin: string
  ): Promise<{ stdout: string; stderr: string; exitCode: number | null }> {
    const command = [...config.command, code];
    return await this.runCommand(command, timeout, stdin);
  }

  /**
   * Run a command with timeout and stdin support
   */
  private runCommand(
    command: string[],
    timeout: number,
    stdin: string
  ): Promise<{ stdout: string; stderr: string; exitCode: number | null }> {
    return new Promise((resolve) => {
      const [cmd, ...args] = command;
      const process = spawn(cmd, args, {
        stdio: ['pipe', 'pipe', 'pipe'],
        shell: true,
      });

      let stdout = '';
      let stderr = '';
      let killed = false;

      // Set timeout
      const timer = setTimeout(() => {
        killed = true;
        process.kill();
        resolve({
          stdout,
          stderr: stderr + '\n\n⏱️ Execution timed out',
          exitCode: null,
        });
      }, timeout);

      // Capture output
      process.stdout?.on('data', (data) => {
        stdout += data.toString();
      });

      process.stderr?.on('data', (data) => {
        stderr += data.toString();
      });

      // Write stdin if provided
      if (stdin) {
        process.stdin?.write(stdin);
        process.stdin?.end();
      }

      // Handle exit
      process.on('close', (code) => {
        if (!killed) {
          clearTimeout(timer);
          resolve({
            stdout,
            stderr,
            exitCode: code,
          });
        }
      });

      // Handle errors
      process.on('error', (error) => {
        clearTimeout(timer);
        resolve({
          stdout,
          stderr: stderr + `\n\nProcess error: ${error.message}`,
          exitCode: null,
        });
      });
    });
  }

  /**
   * Format execution result
   */
  private formatResult(
    result: { stdout: string; stderr: string; exitCode: number | null },
    language: string
  ): string {
    let output = `**Code Execution Result (${language})**\n\n`;

    if (result.exitCode === 0) {
      output += `✅ Exit Code: ${result.exitCode}\n\n`;
    } else {
      output += `❌ Exit Code: ${result.exitCode || 'N/A'}\n\n`;
    }

    if (result.stdout) {
      output += `**Output:**\n\`\`\`\n${result.stdout}\n\`\`\`\n\n`;
    }

    if (result.stderr) {
      output += `**Errors/Warnings:**\n\`\`\`\n${result.stderr}\n\`\`\`\n`;
    }

    if (!result.stdout && !result.stderr) {
      output += `(No output)\n`;
    }

    return output;
  }

  /**
   * Get system information (can be called directly to check capabilities)
   */
  async getSystemCapabilities(): Promise<string> {
    await this.ensureSystemInfo();
    if (!this.systemInfo) {
      return '❌ Failed to detect system information';
    }
    return formatSystemInfo(this.systemInfo);
  }
}

/**
 * Tool to check system capabilities
 */
export class SystemInfoTool implements Tool {
  name = 'get_system_info';
  description = 'Get information about the system including OS, architecture, and available programming language runtimes (Node.js, Python, Java, etc.)';

  parameters = {
    type: 'object' as const,
    properties: {},
    required: [],
  };

  async execute(_args: Record<string, unknown>): Promise<string> {
    const systemInfo = await getSystemInfo();
    return formatSystemInfo(systemInfo);
  }
}
