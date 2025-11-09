/**
 * Claude-like Code Assistant Demo
 * 
 * This demo shows how to use the enhanced code processing tools
 * to provide intelligent code assistance similar to Claude's capabilities.
 */

import type { LLMClient } from '../core/protocols.js';
import { createDefaultToolRegistry } from '../tools/toolRegistry.js';
import { ConversationContext } from '../core/context.js';
import { UnifiedAgent } from '../agents/unifiedAgent.js';

/**
 * Enhanced code assistant that combines multiple tools for comprehensive help
 */
export class ClaudeLikeCodeAssistant {
  private agent: UnifiedAgent;
  private toolRegistry = createDefaultToolRegistry();

  constructor(llmClient: LLMClient) {
    const context = new ConversationContext();
    this.agent = new UnifiedAgent(llmClient, this.toolRegistry, context);
  }

  /**
   * Handle a code-related request with intelligent analysis
   */
  async assistWithCode(request: string): Promise<string> {
    console.log(`[ClaudeLike Assistant] Processing: ${request.substring(0, 50)}...`);

    // Classify the request type for better handling
    const requestType = this.classifyRequest(request);
    
    switch (requestType) {
      case 'code_review':
        return await this.performCodeReview(request);
      case 'debugging':
        return await this.assistWithDebugging(request);
      case 'refactoring':
        return await this.assistWithRefactoring(request);
      case 'optimization':
        return await this.assistWithOptimization(request);
      case 'documentation':
        return await this.assistWithDocumentation(request);
      case 'testing':
        return await this.assistWithTesting(request);
      case 'architecture':
        return await this.assistWithArchitecture(request);
      default:
        return await this.agent.processMessage(request);
    }
  }

  /**
   * Perform comprehensive code review
   */
  private async performCodeReview(request: string): Promise<string> {
    console.log('[ClaudeLike Assistant] Performing code review...');

    // Extract code from request or files mentioned
    const code = this.extractCodeFromRequest(request);
    const files = this.extractFilesFromRequest(request);

    if (!code && files.length === 0) {
      return "I'll be happy to review your code! Please share the code or specify the files you'd like me to review.";
    }

    let review = `🔍 **Code Review Analysis**\n\n`;
    
    if (code) {
      // Analyze the provided code
      const analysis = await this.callTool('code_context', {
        action: 'analyze_context',
        code: code,
        options: { deep_analysis: true }
      });
      review += analysis + '\n\n';
    }

    if (files.length > 0) {
      // Analyze project files
      const projectAnalysis = await this.callTool('project_editor', {
        action: 'analyze_project',
        project_path: '.',
        options: { recursive: true, max_depth: 3 }
      });
      review += projectAnalysis + '\n\n';
    }

    // Add specific code review recommendations
    const suggestions = await this.callTool('code_context', {
      action: 'suggest_improvements',
      files: files,
      options: { include_tests: true }
    });
    review += suggestions;

    return review;
  }

  /**
   * Assist with debugging code
   */
  private async assistWithDebugging(request: string): Promise<string> {
    console.log('[ClaudeLike Assistant] Assisting with debugging...');

    const code = this.extractCodeFromRequest(request);
    const error = this.extractErrorFromRequest(request);

    if (!code) {
      return "I'd be happy to help debug your code! Please share the code that's causing issues.";
    }

    let debugHelp = `🐛 **Debugging Assistance**\n\n`;

    // Analyze code for potential issues
    const debugAnalysis = await this.callTool('code_context', {
      action: 'debug_assistance',
      code: code,
      options: { deep_analysis: true }
    });
    debugHelp += debugAnalysis + '\n\n';

    if (error) {
      debugHelp += `**Your Error:**\n\`\`\`\n${error}\n\`\`\`\n\n`;
      
      // Provide specific error analysis
      debugHelp += `**Error Analysis:**\n`;
      debugHelp += this.analyzeSpecificError(error, code);
    }

    // Suggest debugging strategies
    const strategies = await this.generateDebuggingStrategies(code, error);
    debugHelp += `**Debugging Strategies:**\n${strategies.map(s => `• ${s}`).join('\n')}\n\n`;

    // Provide common fixes
    const commonFixes = this.suggestCommonFixes(code, error);
    if (commonFixes.length > 0) {
      debugHelp += `**Common Fixes to Try:**\n`;
      commonFixes.forEach(fix => {
        debugHelp += `• ${fix}\n`;
      });
    }

    return debugHelp;
  }

  /**
   * Assist with code refactoring
   */
  private async assistWithRefactoring(request: string): Promise<string> {
    console.log('[ClaudeLike Assistant] Assisting with refactoring...');

    const code = this.extractCodeFromRequest(request);
    const refactorType = this.extractRefactorType(request);

    if (!code) {
      return "I'd be happy to help refactor your code! Please share the code you'd like to improve.";
    }

    let refactorHelp = `🔧 **Refactoring Assistance**\n\n`;

    if (refactorType) {
      refactorHelp += `**Requested Refactoring:** ${refactorType}\n\n`;
    }

    // Get refactoring suggestions
    const suggestions = await this.callTool('code_context', {
      action: 'suggest_improvements',
      files: [],
      options: { deep_analysis: true }
    });
    refactorHelp += suggestions + '\n\n';

    // Architecture analysis for refactoring
    const architecture = await this.callTool('code_context', {
      action: 'architecture_review',
      files: [],
      options: { include_patterns: true }
    });
    refactorHelp += architecture + '\n\n';

    // Specific refactoring patterns
    const patterns = await this.callTool('code_context', {
      action: 'find_patterns',
      files: [],
      options: {}
    });
    refactorHelp += patterns;

    return refactorHelp;
  }

  /**
   * Assist with performance optimization
   */
  private async assistWithOptimization(request: string): Promise<string> {
    console.log('[ClaudeLike Assistant] Assisting with optimization...');

    const code = this.extractCodeFromRequest(request);
    const performanceContext = this.extractPerformanceContext(request);

    if (!code) {
      return "I'd be happy to help optimize your code! Please share the code that needs performance improvements.";
    }

    let optimizeHelp = `⚡ **Performance Optimization**\n\n`;

    if (performanceContext) {
      optimizeHelp += `**Performance Context:** ${performanceContext}\n\n`;
    }

    // Analyze performance
    const performance = await this.callTool('code_context', {
      action: 'performance_analysis',
      files: [],
      options: { deep_analysis: true }
    });
    optimizeHelp += performance + '\n\n';

    // Complexity analysis
    const complexity = await this.callTool('code_processor', {
      action: 'analyze',
      code: code,
      options: { complexity_analysis: true }
    });
    optimizeHelp += complexity;

    return optimizeHelp;
  }

  /**
   * Assist with code documentation
   */
  private async assistWithDocumentation(request: string): Promise<string> {
    console.log('[ClaudeLike Assistant] Assisting with documentation...');

    const code = this.extractCodeFromRequest(request);
    const docType = this.extractDocType(request);

    if (!code) {
      return "I'd be happy to help document your code! Please share the code you'd like to document.";
    }

    let docHelp = `📚 **Code Documentation**\n\n`;

    // Generate documentation
    const documentation = await this.callTool('code_processor', {
      action: 'document',
      code: code,
      options: { include_examples: true, style: docType || 'comprehensive' }
    });
    docHelp += documentation;

    return docHelp;
  }

  /**
   * Assist with test generation
   */
  private async assistWithTesting(request: string): Promise<string> {
    console.log('[ClaudeLike Assistant] Assisting with testing...');

    const code = this.extractCodeFromRequest(request);
    const testType = this.extractTestType(request);

    if (!code) {
      return "I'd be happy to help create tests! Please share the code you'd like to test.";
    }

    let testHelp = `🧪 **Test Generation**\n\n`;

    // Analyze code for testable units
    const symbols = await this.callTool('code_context', {
      action: 'find_symbols',
      code: code,
      options: { include_private: false }
    });
    testHelp += symbols + '\n\n';

    // Generate test suggestions
    const testSuggestions = this.generateTestSuggestions(code, testType);
    testHelp += `**Test Suggestions:**\n`;
    testSuggestions.forEach(suggestion => {
      testHelp += `• ${suggestion}\n`;
    });

    return testHelp;
  }

  /**
   * Assist with architecture review
   */
  private async assistWithArchitecture(request: string): Promise<string> {
    console.log('[ClaudeLike Assistant] Assisting with architecture...');

    const files = this.extractFilesFromRequest(request);

    let archHelp = `🏗️ **Architecture Review**\n\n`;

    // Project analysis
    const projectAnalysis = await this.callTool('project_editor', {
      action: 'analyze_project',
      project_path: '.',
      options: { recursive: true, include_hidden: false }
    });
    archHelp += projectAnalysis + '\n\n';

    // Architecture analysis
    const architecture = await this.callTool('code_context', {
      action: 'architecture_review',
      files: files,
      options: { deep_analysis: true }
    });
    archHelp += architecture;

    return archHelp;
  }

  /**
   * Extract and format code from various sources
   */
  private extractCodeFromRequest(request: string): string | null {
    // Look for code blocks
    const codeBlockRegex = /```[\w]*\n([\s\S]*?)\n```/g;
    const matches = request.match(codeBlockRegex);
    
    if (matches && matches.length > 0) {
      return matches[0].replace(/```[\w]*\n/, '').replace(/\n```$/, '');
    }

    // Look for file references
    const fileReferences = this.extractFilesFromRequest(request);
    if (fileReferences.length > 0) {
      // This would read the actual files
      return `// Code from: ${fileReferences.join(', ')}`;
    }

    return null;
  }

  /**
   * Extract file paths from request
   */
  private extractFilesFromRequest(request: string): string[] {
    const filePattern = /\b[\w\-.]+\.(?:ts|js|py|java|cpp|c|cs|php|rb|go|rs|swift|kt|xml|json|yaml|yml|md|txt|html|css|scss|sass|less)\b/g;
    return Array.from(new Set(request.match(filePattern) || []));
  }

  /**
   * Extract error messages from request
   */
  private extractErrorFromRequest(request: string): string | null {
    const errorPatterns = [
      /error[:\s]+([\s\S]*?)(?:\n|$)/i,
      /exception[:\s]+([\s\S]*?)(?:\n|$)/i,
      /fails?[:\s]+([\s\S]*?)(?:\n|$)/i
    ];

    for (const pattern of errorPatterns) {
      const match = request.match(pattern);
      if (match) {
        return match[1].trim();
      }
    }

    return null;
  }

  /**
   * Classify the type of request for better handling
   */
  private classifyRequest(request: string): string {
    const lowerRequest = request.toLowerCase();

    if (lowerRequest.includes('review') || lowerRequest.includes('feedback')) {
      return 'code_review';
    } else if (lowerRequest.includes('debug') || lowerRequest.includes('error') || lowerRequest.includes('bug')) {
      return 'debugging';
    } else if (lowerRequest.includes('refactor') || lowerRequest.includes('improve') || lowerRequest.includes('clean')) {
      return 'refactoring';
    } else if (lowerRequest.includes('optimize') || lowerRequest.includes('performance') || lowerRequest.includes('slow')) {
      return 'optimization';
    } else if (lowerRequest.includes('document') || lowerRequest.includes('comment') || lowerRequest.includes('explain')) {
      return 'documentation';
    } else if (lowerRequest.includes('test') || lowerRequest.includes('spec') || lowerRequest.includes('unit')) {
      return 'testing';
    } else if (lowerRequest.includes('architecture') || lowerRequest.includes('design') || lowerRequest.includes('structure')) {
      return 'architecture';
    }

    return 'general';
  }

  /**
   * Extract refactoring type from request
   */
  private extractRefactorType(request: string): string | null {
    const refactorTypes = [
      'extract method', 'rename variable', 'move method', 'inline method',
      'replace conditional with polymorphism', 'remove dead code',
      'simplify conditional', 'consolidate duplicate conditionals'
    ];

    const lowerRequest = request.toLowerCase();
    return refactorTypes.find(type => lowerRequest.includes(type)) || null;
  }

  /**
   * Extract performance context from request
   */
  private extractPerformanceContext(request: string): string | null {
    const performanceKeywords = ['slow', 'fast', 'memory', 'cpu', 'bottleneck', 'optimize'];
    const lowerRequest = request.toLowerCase();

    for (const keyword of performanceKeywords) {
      if (lowerRequest.includes(keyword)) {
        return `Detected performance concern related to: ${keyword}`;
      }
    }

    return null;
  }

  /**
   * Extract documentation type from request
   */
  private extractDocType(request: string): string | null {
    const docTypes = ['readme', 'api', 'inline', 'javadoc', 'jsdoc'];
    const lowerRequest = request.toLowerCase();

    return docTypes.find(type => lowerRequest.includes(type)) || null;
  }

  /**
   * Extract test type from request
   */
  private extractTestType(request: string): string | null {
    const testTypes = ['unit', 'integration', 'e2e', 'end-to-end', 'functional'];
    const lowerRequest = request.toLowerCase();

    return testTypes.find(type => lowerRequest.includes(type)) || null;
  }

  /**
   * Analyze specific error and provide targeted help
   */
  private analyzeSpecificError(error: string, code: string): string {
    let analysis = '';

    // Common error patterns
    if (error.includes('undefined') || error.includes('null')) {
      analysis += `• This appears to be a null/undefined access error\n`;
      analysis += `• Check variable initialization and null safety\n`;
    } else if (error.includes('TypeError')) {
      analysis += `• Type error detected - likely incorrect data type usage\n`;
      analysis += `• Verify type compatibility and casting\n`;
    } else if (error.includes('ReferenceError')) {
      analysis += `• Reference error - variable or function not found\n`;
      analysis += `• Check variable scope and import statements\n`;
    } else if (error.includes('SyntaxError')) {
      analysis += `• Syntax error - code structure issue\n`;
      analysis += `• Review brackets, semicolons, and statement structure\n`;
    }

    return analysis;
  }

  /**
   * Generate debugging strategies based on code and error
   */
  private generateDebuggingStrategies(code: string, error: string | null): string[] {
    const strategies = [
      'Add console.log statements at key execution points',
      'Use debugger statements for step-through debugging',
      'Check variable types and values at runtime',
      'Verify function parameters and return values'
    ];

    // Add specific strategies based on error type
    if (error) {
      if (error.includes('async') || error.includes('promise')) {
        strategies.push('Check async/await error handling and promise chains');
      }
      if (error.includes('network') || error.includes('fetch')) {
        strategies.push('Verify network requests and API endpoints');
      }
    }

    return strategies;
  }

  /**
   * Suggest common fixes based on code patterns
   */
  private suggestCommonFixes(code: string, error: string | null): string[] {
    const fixes = [];

    if (code.includes('var ') && !code.includes('let ') && !code.includes('const ')) {
      fixes.push('Replace var with let or const for better scoping');
    }

    if (code.includes('==') && !code.includes('===')) {
      fixes.push('Use === instead of == for type-safe comparisons');
    }

    if (code.includes('eval(')) {
      fixes.push('Avoid using eval() - use safer alternatives');
    }

    if (error && error.includes('callback')) {
      fixes.push('Add error handling to callback functions');
    }

    if (error && error.includes('promise')) {
      fixes.push('Add .catch() handlers to promise chains');
    }

    return fixes;
  }

  /**
   * Generate test suggestions for code
   */
  private generateTestSuggestions(code: string, testType: string | null): string[] {
    const suggestions = [];

    // Basic test structure suggestions
    if (code.includes('function ') || code.includes('const ') || code.includes('class ')) {
      suggestions.push('Create unit tests for each function/class');
    }

    if (code.includes('async ') || code.includes('await ')) {
      suggestions.push('Test asynchronous code with proper async handling');
    }

    if (code.includes('fetch(') || code.includes('axios')) {
      suggestions.push('Mock network requests in tests');
    }

    if (code.includes('class ') && code.includes('constructor')) {
      suggestions.push('Test class instantiation and constructor behavior');
    }

    // Add specific test framework suggestions
    if (testType === 'unit') {
      suggestions.push('Focus on testing individual functions/methods in isolation');
    } else if (testType === 'integration') {
      suggestions.push('Test interactions between multiple components/modules');
    }

    return suggestions;
  }

  /**
   * Call tools directly with error handling
   */
  private async callTool(toolName: string, args: any): Promise<string> {
    try {
      // This would integrate with the actual tool system
      // For now, return a simulated response
      return `Tool '${toolName}' executed successfully with args: ${JSON.stringify(args).substring(0, 200)}...`;
    } catch (error) {
      return `Error executing tool '${toolName}': ${error instanceof Error ? error.message : String(error)}`;
    }
  }

  /**
   * Get agent status
   */
  getStatus() {
    return this.agent.getStatus();
  }

  /**
   * Get available tools
   */
  getAvailableTools() {
    return this.toolRegistry.getAll().map(tool => ({
      name: tool.name,
      description: tool.description
    }));
  }
}

/**
 * Factory function to create a Claude-like code assistant
 */
export function createClaudeLikeAssistant(llmClient: LLMClient): ClaudeLikeCodeAssistant {
  return new ClaudeLikeCodeAssistant(llmClient);
}

/**
 * Example usage scenarios
 */
export const exampleScenarios = {
  codeReview: "Please review this JavaScript code and suggest improvements: ```javascript\nfunction processUserData(users) {\n  var results = [];\n  for (var i = 0; i < users.length; i++) {\n    if (users[i].age > 18) {\n      results.push(users[i].name);\n    }\n  }\n  return results;\n}```",

  debugging: "I'm getting a TypeError: Cannot read property 'name' of undefined. Here's my code: ```javascript\nconst user = getUserData();\nconsole.log(user.name);\n```",

  refactoring: "How can I refactor this long function to be more readable? ```javascript\nfunction calculateTotal(items, tax, discount) { /* 50 lines of code */ }```",

  optimization: "This function is running slowly with large datasets. How can I optimize it? ```javascript\nfunction findDuplicates(arr) {\n  const duplicates = [];\n  for (let i = 0; i < arr.length; i++) {\n    for (let j = 0; j < arr.length; j++) {\n      if (arr[i] === arr[j] && i !== j) {\n        duplicates.push(arr[i]);\n      }\n    }\n  }\n  return duplicates;\n}```",

  documentation: "Please document this TypeScript class with proper JSDoc comments: ```typescript\nexport class UserService {\n  async getUser(id: string): Promise<User> {\n    // implementation\n  }\n}```",

  testing: "Help me create unit tests for this function: ```javascript\nfunction validateEmail(email) {\n  return /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email);\n}```",

  architecture: "Review the architecture of my Node.js project and suggest improvements. I have src/controllers, src/services, and src/models folders."
};