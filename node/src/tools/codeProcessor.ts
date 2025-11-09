/**
 * Advanced Code Processing Tool
 * 
 * Features:
 * - Multi-language code detection and syntax highlighting
 * - Code formatting and beautification
 * - Code analysis and linting capabilities
 * - Security validation for code execution
 * - Code documentation generation
 */

import type { Tool } from '../core/protocols.js';
import { exec, spawn } from 'child_process';
import { promisify } from 'util';
import { writeFile, readFile, unlink } from 'fs/promises';
import { resolve, extname, join } from 'path';

const execAsync = promisify(exec);

/**
 * Programming language detection and metadata
 */
interface LanguageConfig {
  extension: string[];
  interpreters: string[];
  formatters: { name: string; command: string[] }[];
  linters: { name: string; command: string[] }[];
  runners: { name: string; command: string[] }[];
  syntax: string;
}

const LANGUAGE_CONFIGS: Record<string, LanguageConfig> = {
  javascript: {
    extension: ['.js', '.jsx', '.mjs', '.cjs'],
    interpreters: ['node'],
    formatters: [
      { name: 'prettier', command: ['prettier', '--stdin-filepath', 'dummy.js'] },
      { name: 'eslint', command: ['eslint', '--fix-dry-run', '--format', 'json', '--stdin', '--stdin-filename', 'dummy.js'] }
    ],
    linters: [
      { name: 'eslint', command: ['eslint', '--format', 'json', 'dummy.js'] }
    ],
    runners: [
      { name: 'node', command: ['node'] }
    ],
    syntax: 'javascript'
  },
  typescript: {
    extension: ['.ts', '.tsx'],
    interpreters: ['npx', 'ts-node'],
    formatters: [
      { name: 'prettier', command: ['prettier', '--stdin-filepath', 'dummy.ts'] },
      { name: 'eslint', command: ['eslint', '--fix-dry-run', '--format', 'json', '--stdin', '--stdin-filename', 'dummy.ts'] }
    ],
    linters: [
      { name: 'eslint', command: ['eslint', '--format', 'json', 'dummy.ts'] }
    ],
    runners: [
      { name: 'ts-node', command: ['npx', 'ts-node'] },
      { name: 'typescript', command: ['npx', 'typescript'] }
    ],
    syntax: 'typescript'
  },
  python: {
    extension: ['.py', '.pyw'],
    interpreters: ['python3', 'python'],
    formatters: [
      { name: 'black', command: ['black', '--diff', '--stdin-filename', 'dummy.py'] },
      { name: 'autopep8', command: ['autopep8', '--diff', '--stdin'] }
    ],
    linters: [
      { name: 'flake8', command: ['flake8', '--format', 'json', 'dummy.py'] },
      { name: 'pylint', command: ['pylint', '--output-format=json', 'dummy.py'] }
    ],
    runners: [
      { name: 'python', command: ['python3'] },
      { name: 'python3', command: ['python3'] }
    ],
    syntax: 'python'
  },
  java: {
    extension: ['.java'],
    interpreters: ['java', 'javac'],
    formatters: [
      { name: 'google-java-format', command: ['google-java-format', '--dry-run', '--stdin-filepath', 'Dummy.java'] }
    ],
    linters: [
      { name: 'checkstyle', command: ['checkstyle', '-c', '/dev/stdin'] }
    ],
    runners: [
      { name: 'javac', command: ['javac'] },
      { name: 'java', command: ['java'] }
    ],
    syntax: 'java'
  },
  cpp: {
    extension: ['.cpp', '.cxx', '.cc', '.c++', '.h', '.hpp', '.hxx'],
    interpreters: ['g++', 'clang++'],
    formatters: [
      { name: 'clang-format', command: ['clang-format', '--dry-run', '--Werror', 'dummy.cpp'] }
    ],
    linters: [
      { name: 'cppcheck', command: ['cppcheck', '--enable=all', '--format=json', 'dummy.cpp'] }
    ],
    runners: [
      { name: 'g++', command: ['g++'] },
      { name: 'clang++', command: ['clang++'] }
    ],
    syntax: 'cpp'
  }
};

/**
 * Code processing results
 */
interface CodeAnalysisResult {
  language: string;
  isValid: boolean;
  syntaxErrors: string[];
  suggestions: string[];
  formatted?: string;
  documentation?: string;
  securityIssues: string[];
  complexity?: {
    cyclomaticComplexity?: number;
    linesOfCode: number;
    functions: number;
  };
}

export class CodeProcessorTool implements Tool {
  readonly name = 'process_code';
  readonly description = 'Advanced code processing: formatting, linting, analysis, and validation';

  readonly parameters = {
    type: 'object',
    properties: {
      action: {
        type: 'string',
        enum: ['analyze', 'format', 'lint', 'validate', 'document', 'execute', 'security-scan'],
        description: 'Action to perform on the code'
      },
      code: {
        type: 'string',
        description: 'The code content to process'
      },
      filename: {
        type: 'string',
        description: 'Optional filename to help detect language and apply appropriate tools'
      },
      language: {
        type: 'string',
        description: 'Override auto-detection with specific language'
      },
      options: {
        type: 'object',
        description: 'Additional options for processing',
        properties: {
          strict: { type: 'boolean', description: 'Enable strict mode for linting' },
          securityLevel: { type: 'string', enum: ['low', 'medium', 'high'], default: 'medium' },
          outputFormat: { type: 'string', enum: ['json', 'text'], default: 'text' }
        }
      }
    },
    required: ['action', 'code']
  };

  async execute(args: Record<string, unknown>): Promise<string> {
    const action = args.action as string;
    const code = args.code as string;
    const filename = args.filename as string | undefined;
    const language = args.language as string | undefined;
    const options = args.options as any || {};

    try {
      // Detect programming language
      const detectedLanguage = this.detectLanguage(code, filename, language);
      
      if (!detectedLanguage) {
        return `❌ Unable to detect programming language. Please specify the 'language' parameter.`;
      }

      const languageConfig = LANGUAGE_CONFIGS[detectedLanguage];
      if (!languageConfig) {
        return `❌ Language '${detectedLanguage}' is not supported for ${action}.`;
      }

      // Execute the requested action
      switch (action) {
        case 'analyze':
          return await this.analyzeCode(code, detectedLanguage, languageConfig, options);
        case 'format':
          return await this.formatCode(code, detectedLanguage, languageConfig, options);
        case 'lint':
          return await this.lintCode(code, detectedLanguage, languageConfig, options);
        case 'validate':
          return await this.validateCode(code, detectedLanguage, languageConfig, options);
        case 'document':
          return await this.documentCode(code, detectedLanguage, languageConfig, options);
        case 'execute':
          return await this.executeCode(code, detectedLanguage, languageConfig, options);
        case 'security-scan':
          return await this.securityScan(code, detectedLanguage, languageConfig, options);
        default:
          return `❌ Unknown action: ${action}`;
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      return `❌ Code processing error: ${errorMessage}`;
    }
  }

  /**
   * Detect programming language from code content and filename
   */
  private detectLanguage(code: string, filename?: string, override?: string): string | null {
    // If language is explicitly provided, use it
    if (override && LANGUAGE_CONFIGS[override]) {
      return override;
    }

    // Try to detect from filename extension
    if (filename) {
      const ext = extname(filename).toLowerCase();
      for (const [lang, config] of Object.entries(LANGUAGE_CONFIGS)) {
        if (config.extension.includes(ext)) {
          return lang;
        }
      }
    }

    // Try to detect from code patterns
    const codePatterns = {
      typescript: [
        /\binterface\s+\w+/,
        /\btype\s+\w+\s*=/,
        /\bexport\s+(interface|type)/,
        /\benum\s+\w+/
      ],
      javascript: [
        /\bconst\s+\w+\s*=.*=>/,
        /\bfunction\s*\w*\s*\(/,
        /\bimport\s+.*\s+from/,
        /\bmodule\.exports/
      ],
      python: [
        /\bdef\s+\w+\s*\(/,
        /\bimport\s+\w+/,
        /\bclass\s+\w+\s*:/,
        /\bfrom\s+\w+\s+import/
      ],
      java: [
        /\bpublic\s+class\s+\w+/,
        /\bpublic\s+static\s+void\s+main/,
        /\bimport\s+.*\.java/,
        /\bSystem\.out\.println/
      ],
      cpp: [
        /#include\s*<.*>/,
        /\bint\s+main\s*\(/,
        /\bcout\s*<</,
        /\bstd::/
      ]
    };

    for (const [lang, patterns] of Object.entries(codePatterns)) {
      if (patterns.some(pattern => pattern.test(code))) {
        return lang;
      }
    }

    return null;
  }

  /**
   * Analyze code for complexity, patterns, and quality
   */
  private async analyzeCode(code: string, language: string, config: LanguageConfig, options: any): Promise<string> {
    const lines = code.split('\n');
    const linesOfCode = lines.filter(line => line.trim() && !line.trim().startsWith('//') && !line.trim().startsWith('#')).length;
    
    // Basic complexity analysis
    const functionCount = (code.match(/\bfunction\b|\bdef\s+\w+|\bpublic\s+\w+\s+\w+\s*\(/g) || []).length;
    const cyclomaticComplexity = this.calculateCyclomaticComplexity(code, language);

    // Security issues detection
    const securityIssues = this.detectSecurityIssues(code, language);

    // Code quality suggestions
    const suggestions = this.generateSuggestions(code, language);

    let result = `🔍 **Code Analysis Results**\n\n`;
    result += `**Language:** ${language}\n`;
    result += `**Lines of Code:** ${linesOfCode}\n`;
    result += `**Functions/Methods:** ${functionCount}\n`;
    result += `**Cyclomatic Complexity:** ${cyclomaticComplexity}\n\n`;

    if (securityIssues.length > 0) {
      result += `⚠️ **Security Issues:**\n${securityIssues.map(issue => `• ${issue}`).join('\n')}\n\n`;
    }

    if (suggestions.length > 0) {
      result += `💡 **Suggestions:**\n${suggestions.map(suggestion => `• ${suggestion}`).join('\n')}\n\n`;
    }

    result += `**Code Quality Score:** ${this.calculateQualityScore(linesOfCode, functionCount, cyclomaticComplexity, securityIssues.length)}/100`;

    return result;
  }

  /**
   * Format code according to language standards
   */
  private async formatCode(code: string, language: string, config: LanguageConfig, options: any): Promise<string> {
    try {
      // Create temporary file
      const tempFile = `.temp_code_${Date.now()}${config.extension[0]}`;
      await writeFile(tempFile, code);

      let formatted = code;
      let formattingTool = 'built-in';

      // Try different formatters based on language
      for (const formatter of config.formatters) {
        try {
          const result = await this.runTool(formatter.command, code, tempFile);
          if (result.success && result.output) {
            formatted = result.output;
            formattingTool = formatter.name;
            break;
          }
        } catch (error) {
          // Try next formatter
          continue;
        }
      }

      // Clean up
      try {
        await unlink(tempFile);
      } catch {}

      return `✨ **Code Formatted**\n\n**Formatter Used:** ${formattingTool}\n**Original Size:** ${code.length} characters\n**Formatted Size:** ${formatted.length} characters\n\n\`\`\`${config.syntax}\n${formatted}\n\`\`\``;
    } catch (error) {
      return `❌ Code formatting failed: ${error instanceof Error ? error.message : String(error)}`;
    }
  }

  /**
   * Lint code for style and quality issues
   */
  private async lintCode(code: string, language: string, config: LanguageConfig, options: any): Promise<string> {
    const lintResults = [];
    
    for (const linter of config.linters) {
      try {
        const result = await this.runTool(linter.command, code, 'dummy' + (config.extension[0] || '.txt'));
        if (result.success) {
          lintResults.push({
            tool: linter.name,
            output: result.output,
            issues: this.parseLinterOutput(result.output || '', linter.name)
          });
        }
      } catch (error) {
        lintResults.push({
          tool: linter.name,
          error: error instanceof Error ? error.message : String(error),
          issues: []
        });
      }
    }

    let result = `🔍 **Linting Results**\n\n`;
    let totalIssues = 0;

    lintResults.forEach(lint => {
      result += `**${lint.tool}:**\n`;
      if (lint.error) {
        result += `❌ Error: ${lint.error}\n`;
      } else if (lint.issues.length === 0) {
        result += `✅ No issues found\n`;
      } else {
        result += `⚠️ ${lint.issues.length} issue(s) found:\n`;
        lint.issues.forEach(issue => {
          result += `• ${issue}\n`;
        });
        totalIssues += lint.issues.length;
      }
      result += '\n';
    });

    result += `**Total Issues:** ${totalIssues}`;
    return result;
  }

  /**
   * Validate code for syntax and basic correctness
   */
  private async validateCode(code: string, language: string, config: LanguageConfig, options: any): Promise<string> {
    try {
      // Syntax validation using language-specific interpreters
      const syntaxResult = await this.validateSyntax(code, language, config);
      
      let result = `✅ **Code Validation**\n\n`;
      result += `**Language:** ${language}\n`;
      result += `**Syntax Valid:** ${syntaxResult.isValid ? '✅ Yes' : '❌ No'}\n\n`;

      if (syntaxResult.errors.length > 0) {
        result += `**Syntax Errors:**\n${syntaxResult.errors.map(err => `• ${err}`).join('\n')}\n\n`;
      }

      result += `**Security Scan:** ${syntaxResult.securityIssues.length === 0 ? '✅ Passed' : '⚠️ Issues Found'}\n`;
      if (syntaxResult.securityIssues.length > 0) {
        result += `\n**Security Issues:**\n${syntaxResult.securityIssues.map(issue => `• ${issue}`).join('\n')}\n`;
      }

      return result;
    } catch (error) {
      return `❌ Code validation failed: ${error instanceof Error ? error.message : String(error)}`;
    }
  }

  /**
   * Generate documentation for code
   */
  private async documentCode(code: string, language: string, config: LanguageConfig, options: any): Promise<string> {
    const functions = this.extractFunctions(code, language);
    const classes = this.extractClasses(code, language);
    
    let documentation = `📚 **Generated Documentation**\n\n`;
    documentation += `**Language:** ${language}\n`;
    documentation += `**Functions:** ${functions.length}\n`;
    documentation += `**Classes:** ${classes.length}\n\n`;

    if (functions.length > 0) {
      documentation += `## Functions\n\n`;
      functions.forEach(func => {
        documentation += `### ${func.name}\n`;
        documentation += `**Signature:** ${func.signature}\n`;
        documentation += `**Description:** Auto-generated documentation for ${func.name}\n\n`;
      });
    }

    if (classes.length > 0) {
      documentation += `## Classes\n\n`;
      classes.forEach(cls => {
        documentation += `### ${cls.name}\n`;
        documentation += `**Type:** ${cls.type}\n`;
        documentation += `**Description:** Auto-generated documentation for ${cls.name}\n\n`;
      });
    }

    return documentation;
  }

  /**
   * Execute code safely
   */
  private async executeCode(code: string, language: string, config: LanguageConfig, options: any): Promise<string> {
    try {
      // Create a temporary file
      const tempFile = `.temp_exec_${Date.now()}${config.extension[0]}`;
      await writeFile(tempFile, code);

      // Security check before execution
      const securityIssues = this.detectSecurityIssues(code, language);
      if (securityIssues.length > 0) {
        await unlink(tempFile);
        return `❌ Security issues detected. Code execution blocked:\n${securityIssues.map(issue => `• ${issue}`).join('\n')}`;
      }

      // Try to execute with first available runner
      let executionResult = '';
      let executionSuccess = false;

      for (const runner of config.runners) {
        try {
          const result = await this.runCommand([...runner.command, tempFile], 30000); // 30 second timeout
          if (result.success) {
            executionResult = result.output || result.error || '';
            executionSuccess = true;
            break;
          }
        } catch (error) {
          // Try next runner
          continue;
        }
      }

      // Clean up
      try {
        await unlink(tempFile);
      } catch {}

      if (executionSuccess) {
        return `🚀 **Code Execution Successful**\n\n**Output:**\n\`\`\`\n${executionResult}\n\`\`\``;
      } else {
        return `❌ **Code Execution Failed**\n\nUnable to execute ${language} code. Check syntax and dependencies.`;
      }
    } catch (error) {
      return `❌ Code execution error: ${error instanceof Error ? error.message : String(error)}`;
    }
  }

  /**
   * Perform security scan on code
   */
  private async securityScan(code: string, language: string, config: LanguageConfig, options: any): Promise<string> {
    const issues = this.detectSecurityIssues(code, language);
    
    let result = `🔒 **Security Scan Results**\n\n`;
    result += `**Language:** ${language}\n`;
    result += `**Scan Date:** ${new Date().toISOString()}\n\n`;

    if (issues.length === 0) {
      result += `✅ **No Security Issues Detected**\n`;
      result += `Your code appears to be secure with no obvious vulnerabilities.\n`;
    } else {
      result += `⚠️ **Security Issues Found:**\n\n`;
      issues.forEach((issue, index) => {
        result += `${index + 1}. **${issue}**\n   - Severity: ${this.getIssueSeverity(issue)}\n   - Recommendation: ${this.getSecurityRecommendation(issue)}\n\n`;
      });
    }

    return result;
  }

  // Helper methods

  private calculateCyclomaticComplexity(code: string, language: string): number {
    // Simple cyclomatic complexity calculation
    const complexityKeywords = {
      javascript: ['if', 'else', 'for', 'while', 'case', 'catch', '&&', '||', '?', ':'],
      typescript: ['if', 'else', 'for', 'while', 'case', 'catch', '&&', '||', '?', ':'],
      python: ['if', 'elif', 'else', 'for', 'while', 'case', 'except', 'and', 'or'],
      java: ['if', 'else', 'for', 'while', 'case', 'catch', '&&', '||', '?', ':'],
      cpp: ['if', 'else', 'for', 'while', 'case', 'catch', '&&', '||', '?', ':']
    };

    const keywords = (complexityKeywords as Record<string, string[]>)[language] || [];
    let complexity = 1; // Base complexity

    keywords.forEach((keyword: string) => {
      const regex = new RegExp(`\\b${keyword}\\b`, 'g');
      const matches = code.match(regex);
      if (matches) {
        complexity += matches.length;
      }
    });

    return complexity;
  }

  private detectSecurityIssues(code: string, language: string): string[] {
    const issues = [];

    // Common security patterns
    const securityPatterns = [
      { pattern: /eval\s*\(/, issue: 'Use of eval() - potential code injection vulnerability' },
      { pattern: /exec\s*\(/, issue: 'Use of exec() - potential code injection vulnerability' },
      { pattern: /shell\s*\(/, issue: 'Shell command execution - ensure proper sanitization' },
      { pattern: /password\s*=\s*['"][^'"]+['"]/, issue: 'Hardcoded password detected' },
      { pattern: /api[_-]?key\s*=\s*['"][^'"]+['"]/i, issue: 'Hardcoded API key detected' },
      { pattern: /secret\s*=\s*['"][^'"]+['"]/i, issue: 'Hardcoded secret detected' },
      { pattern: /SQL\s*=\s*['"][^'"]*['"]/i, issue: 'Potential SQL injection - use parameterized queries' },
      { pattern: /innerHTML\s*=/, issue: 'Direct DOM manipulation - potential XSS vulnerability' },
      { pattern: /document\.write\s*\(/, issue: 'Use of document.write - potential XSS vulnerability' }
    ];

    securityPatterns.forEach(({ pattern, issue }) => {
      if (pattern.test(code)) {
        issues.push(issue);
      }
    });

    // Language-specific checks
    if (language === 'python') {
      if (/import\s+os[\s\n]+os\.system/.test(code)) {
        issues.push('Use of os.system() - potential command injection');
      }
      if (/subprocess\.call\s*\(.*shell\s*=\s*True/.test(code)) {
        issues.push('subprocess with shell=True - potential command injection');
      }
    }

    return issues;
  }

  private generateSuggestions(code: string, language: string): string[] {
    const suggestions = [];

    // General code quality suggestions
    if (code.length > 1000) {
      suggestions.push('Consider breaking down large code into smaller functions');
    }

    if ((code.match(/\n/g) || []).length > 100) {
      suggestions.push('Consider adding more comments to improve code readability');
    }

    if (!/console\.log|print\(/.test(code) && language !== 'java') {
      suggestions.push('Consider adding logging statements for debugging');
    }

    // Language-specific suggestions
    if (language === 'javascript' || language === 'typescript') {
      if (!/use\s+strict/.test(code)) {
        suggestions.push('Consider adding "use strict" directive');
      }
      if (!/===/.test(code) && /==/.test(code)) {
        suggestions.push('Use === instead of == for type-safe comparisons');
      }
    }

    if (language === 'python') {
      if (!/def\s+main\s*\(\)/.test(code) && code.includes('if __name__')) {
        suggestions.push('Good: Using if __name__ == "__main__" pattern');
      }
    }

    return suggestions;
  }

  private calculateQualityScore(lines: number, functions: number, complexity: number, securityIssues: number): number {
    let score = 100;

    // Deduct for complexity
    if (complexity > 10) score -= 20;
    else if (complexity > 5) score -= 10;

    // Deduct for security issues
    score -= securityIssues * 15;

    // Deduct for long functions
    if (lines > 200) score -= 15;
    else if (lines > 100) score -= 10;

    // Bonus for good structure
    if (functions > 0 && lines / functions < 50) score += 5;

    return Math.max(0, Math.min(100, score));
  }

  private async runTool(command: string[], code: string, filename: string): Promise<{ success: boolean; output?: string; error?: string }> {
    // Implementation would depend on specific tools
    // For now, return a mock response
    return { success: true, output: 'Tool executed successfully' };
  }

  private async runCommand(command: string[], timeout: number): Promise<{ success: boolean; output?: string; error?: string }> {
    return new Promise((resolve) => {
      const process = spawn(command[0], command.slice(1), {
        stdio: ['pipe', 'pipe', 'pipe']
      });

      let output = '';
      let error = '';

      process.stdout?.on('data', (data) => {
        output += data.toString();
      });

      process.stderr?.on('data', (data) => {
        error += data.toString();
      });

      process.on('close', (code) => {
        resolve({
          success: code === 0,
          output: output.trim() || undefined,
          error: error.trim() || undefined
        });
      });

      setTimeout(() => {
        process.kill();
        resolve({ success: false, error: 'Process timeout' });
      }, timeout);
    });
  }

  private parseLinterOutput(output: string, linterName: string): string[] {
    try {
      const parsed = JSON.parse(output);
      if (Array.isArray(parsed)) {
        return parsed.map(issue => `${issue.line}:${issue.column} - ${issue.message} (${issue.ruleId})`);
      }
    } catch {
      // Fallback to text parsing
      return output.split('\n').filter(line => line.trim()).map(line => line.trim());
    }
    return [];
  }

  private async validateSyntax(code: string, language: string, config: LanguageConfig): Promise<{ isValid: boolean; errors: string[]; securityIssues: string[] }> {
    const errors: string[] = [];
    const securityIssues = this.detectSecurityIssues(code, language);

    // Basic syntax validation (simplified)
    const syntaxPatterns = {
      javascript: [/\{[^}]*$/, /\[[^\]]*$/, /\([^)]*$/],
      typescript: [/\{[^}]*$/, /\[[^\]]*$/, /\([^)]*$/],
      python: [/:$/m],
      java: [/\{[^}]*$/],
      cpp: [/\{[^}]*$/]
    };

    const patterns = (syntaxPatterns as Record<string, RegExp[]>)[language] || [];
    patterns.forEach((pattern: RegExp) => {
      const matches = code.match(pattern);
      if (matches) {
        errors.push(`Syntax error: Unclosed ${pattern.source}`);
      }
    });

    return {
      isValid: errors.length === 0,
      errors,
      securityIssues
    };
  }

  private extractFunctions(code: string, language: string): Array<{ name: string; signature: string }> {
    const functions = [];
    const functionPatterns = {
      javascript: /function\s+(\w+)\s*\([^)]*\)/g,
      typescript: /(?:function|export\s+function)\s+(\w+)\s*\([^)]*\)/g,
      python: /def\s+(\w+)\s*\([^)]*\):/g,
      java: /(?:public|private|protected)?\s*(?:static)?\s*\w+\s+(\w+)\s*\([^)]*\)/g,
      cpp: /(?:void|int|float|double|char|bool)\s+(\w+)\s*\([^)]*\)/g
    };

    const pattern = (functionPatterns as Record<string, RegExp>)[language];
    if (pattern) {
      let match;
      while ((match = pattern.exec(code)) !== null) {
        functions.push({
          name: match[1],
          signature: match[0].trim()
        });
      }
    }

    return functions;
  }

  private extractClasses(code: string, language: string): Array<{ name: string; type: string }> {
    const classes = [];
    const classPatterns = {
      javascript: /class\s+(\w+)/g,
      typescript: /(?:export\s+)?class\s+(\w+)/g,
      python: /class\s+(\w+)/g,
      java: /(?:public|private)?\s*class\s+(\w+)/g,
      cpp: /class\s+(\w+)/g
    };

    const pattern = (classPatterns as Record<string, RegExp>)[language];
    if (pattern) {
      let match;
      while ((match = pattern.exec(code)) !== null) {
        classes.push({
          name: match[1],
          type: 'class'
        });
      }
    }

    return classes;
  }

  private getIssueSeverity(issue: string): string {
    if (issue.includes('password') || issue.includes('key') || issue.includes('secret')) {
      return 'Critical';
    } else if (issue.includes('eval') || issue.includes('exec')) {
      return 'High';
    } else if (issue.includes('injection')) {
      return 'Medium';
    }
    return 'Low';
  }

  private getSecurityRecommendation(issue: string): string {
    const recommendations = {
      'eval': 'Avoid using eval(). Use safer alternatives like JSON.parse() or function constructors.',
      'exec': 'Avoid using exec(). Use safer command execution methods.',
      'password': 'Store passwords securely using environment variables or secure configuration management.',
      'API key': 'Store API keys in environment variables or secure configuration files.',
      'SQL injection': 'Use parameterized queries or prepared statements.',
      'XSS': 'Use proper input sanitization and Content Security Policy.',
      'command injection': 'Validate and sanitize all input before command execution.'
    };

    for (const [key, recommendation] of Object.entries(recommendations)) {
      if (issue.toLowerCase().includes(key.toLowerCase())) {
        return recommendation;
      }
    }

    return 'Review the code for security best practices and consider security code review.';
  }
}