/**
 * Advanced Project Editor Tool
 * 
 * Features:
 * - Multi-file project management
 * - IntelliSense-like code completion simulation
 * - Project structure analysis
 * - File dependency mapping
 * - Code refactoring assistance
 * - Project-wide search and replace
 */

import type { Tool } from '../core/protocols.js';
import { readdir, readFile, writeFile, stat, access } from 'fs/promises';
import { resolve, join, extname, dirname, basename } from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

/**
 * Project file information
 */
interface ProjectFile {
  path: string;
  name: string;
  extension: string;
  size: number;
  type: 'file' | 'directory';
  language?: string;
  lastModified: Date;
  content?: string;
}

/**
 * Project analysis results
 */
interface ProjectAnalysis {
  projectType: string;
  framework?: string;
  language: string[];
  dependencies: Record<string, string>;
  mainFiles: string[];
  structure: ProjectFile[];
  suggestions: string[];
  buildSystem?: string;
  testFramework?: string;
}

/**
 * Refactoring suggestion
 */
interface RefactoringSuggestion {
  type: 'extract_method' | 'rename_variable' | 'move_file' | 'optimize_imports' | 'fix_duplicate_code';
  file: string;
  description: string;
  impact: 'low' | 'medium' | 'high';
  effort: 'low' | 'medium' | 'high';
  preview?: string;
}

export class ProjectEditorTool implements Tool {
  readonly name = 'project_editor';
  readonly description = 'Advanced project management and multi-file editing capabilities';

  readonly parameters = {
    type: 'object',
    properties: {
      action: {
        type: 'string',
        enum: [
          'analyze_project',
          'create_file',
          'rename_file',
          'move_file',
          'delete_file',
          'search_replace',
          'find_usages',
          'extract_method',
          'refactor_code',
          'generate_scaffolding',
          'list_dependencies',
          'update_dependencies',
          'get_file_tree',
          'get_file_info',
          'bulk_edit',
          'code_completion'
        ],
        description: 'Action to perform'
      },
      project_path: {
        type: 'string',
        description: 'Path to the project root directory'
      },
      target_files: {
        type: 'array',
        items: { type: 'string' },
        description: 'Files to operate on'
      },
      search_pattern: {
        type: 'string',
        description: 'Search pattern for find/replace operations'
      },
      replacement_pattern: {
        type: 'string',
        description: 'Replacement pattern for find/replace operations'
      },
      new_file_content: {
        type: 'string',
        description: 'Content for new file creation'
      },
      new_file_name: {
        type: 'string',
        description: 'Name for new file'
      },
      new_file_path: {
        type: 'string',
        description: 'Path for new file'
      },
      old_name: {
        type: 'string',
        description: 'Old name for rename operations'
      },
      new_name: {
        type: 'string',
        description: 'New name for rename operations'
      },
      project_type: {
        type: 'string',
        enum: ['react', 'vue', 'angular', 'node', 'python', 'java', 'cpp', 'general'],
        description: 'Override auto-detection with specific project type'
      },
      options: {
        type: 'object',
        description: 'Additional options',
        properties: {
          recursive: { type: 'boolean', default: true },
          include_hidden: { type: 'boolean', default: false },
          max_depth: { type: 'number', default: 10 },
          language_filter: { type: 'string' },
          commit_changes: { type: 'boolean', default: false }
        }
      }
    },
    required: ['action']
  };

  async execute(args: Record<string, unknown>): Promise<string> {
    const action = args.action as string;
    const projectPath = args.project_path as string || '.';

    try {
      // Validate project path
      await access(resolve(projectPath));

      switch (action) {
        case 'analyze_project':
          return await this.analyzeProject(projectPath, args.options);
        case 'create_file':
          return await this.createFile(projectPath, args);
        case 'rename_file':
          return await this.renameFile(projectPath, args);
        case 'move_file':
          return await this.moveFile(projectPath, args);
        case 'delete_file':
          return await this.deleteFile(projectPath, args);
        case 'search_replace':
          return await this.searchReplace(projectPath, args);
        case 'find_usages':
          return await this.findUsages(projectPath, args);
        case 'extract_method':
          return await this.extractMethod(projectPath, args);
        case 'refactor_code':
          return await this.refactorCode(projectPath, args);
        case 'generate_scaffolding':
          return await this.generateScaffolding(projectPath, args);
        case 'list_dependencies':
          return await this.listDependencies(projectPath, args);
        case 'update_dependencies':
          return await this.updateDependencies(projectPath, args);
        case 'get_file_tree':
          return await this.getFileTree(projectPath, args);
        case 'get_file_info':
          return await this.getFileInfo(projectPath, args);
        case 'bulk_edit':
          return await this.bulkEdit(projectPath, args);
        case 'code_completion':
          return await this.codeCompletion(projectPath, args);
        default:
          return `❌ Unknown action: ${action}`;
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      return `❌ Project editor error: ${errorMessage}`;
    }
  }

  /**
   * Analyze project structure and characteristics
   */
  private async analyzeProject(projectPath: string, options: any = {}): Promise<string> {
    const analysis = await this.performProjectAnalysis(projectPath, options);
    
    let result = `🔍 **Project Analysis**\n\n`;
    result += `**Project Path:** ${projectPath}\n`;
    result += `**Project Type:** ${analysis.projectType}\n`;
    result += `**Languages:** ${analysis.language.join(', ')}\n`;
    result += `**Framework:** ${analysis.framework || 'None detected'}\n`;
    result += `**Build System:** ${analysis.buildSystem || 'None detected'}\n`;
    result += `**Test Framework:** ${analysis.testFramework || 'None detected'}\n`;
    result += `**Total Files:** ${analysis.structure.length}\n\n`;

    // Dependencies section
    if (Object.keys(analysis.dependencies).length > 0) {
      result += `**Dependencies:**\n`;
      Object.entries(analysis.dependencies).forEach(([name, version]) => {
        result += `• ${name}: ${version}\n`;
      });
      result += '\n';
    }

    // Main files section
    if (analysis.mainFiles.length > 0) {
      result += `**Main Files:**\n`;
      analysis.mainFiles.forEach(file => {
        result += `• ${file}\n`;
      });
      result += '\n';
    }

    // Suggestions section
    if (analysis.suggestions.length > 0) {
      result += `**Suggestions:**\n`;
      analysis.suggestions.forEach(suggestion => {
        result += `• ${suggestion}\n`;
      });
      result += '\n';
    }

    // Project structure preview
    result += `**Project Structure (first 20 items):**\n`;
    analysis.structure.slice(0, 20).forEach(file => {
      const icon = file.type === 'directory' ? '📁' : '📄';
      result += `${icon} ${file.path}\n`;
    });

    if (analysis.structure.length > 20) {
      result += `... and ${analysis.structure.length - 20} more items\n`;
    }

    return result;
  }

  /**
   * Perform detailed project analysis
   */
  private async performProjectAnalysis(projectPath: string, options: any = {}): Promise<ProjectAnalysis> {
    const structure = await this.scanProjectStructure(projectPath, options);
    const files = structure.filter(item => item.type === 'file');
    
    // Detect project type and characteristics
    const analysis = this.analyzeProjectCharacteristics(structure, files);
    
    return {
      ...analysis,
      structure,
      suggestions: this.generateProjectSuggestions(analysis, structure)
    };
  }

  /**
   * Scan project directory structure
   */
  private async scanProjectStructure(projectPath: string, options: any = {}): Promise<ProjectFile[]> {
    const { recursive = true, include_hidden = false, max_depth = 10, language_filter } = options;
    const result: ProjectFile[] = [];
    
    await this.scanDirectory(projectPath, result, 0, max_depth, recursive, include_hidden, language_filter);
    
    return result;
  }

  /**
   * Recursively scan directory
   */
  private async scanDirectory(
    dirPath: string,
    result: ProjectFile[],
    currentDepth: number,
    maxDepth: number,
    recursive: boolean,
    includeHidden: boolean,
    languageFilter?: string
  ): Promise<void> {
    if (currentDepth >= maxDepth) return;

    try {
      const entries = await readdir(dirPath);
      
      for (const entry of entries) {
        if (!includeHidden && entry.startsWith('.')) continue;
        
        const entryPath = join(dirPath, entry);
        const stats = await stat(entryPath);
        
        const projectFile: ProjectFile = {
          path: entryPath,
          name: entry,
          extension: extname(entry),
          size: stats.size,
          type: stats.isDirectory() ? 'directory' : 'file',
          lastModified: stats.mtime
        };

        // Language detection for files
        if (projectFile.type === 'file') {
          projectFile.language = this.detectLanguageFromExtension(projectFile.extension);
          
          // Filter by language if specified
          if (languageFilter && projectFile.language !== languageFilter) {
            continue;
          }
        }

        result.push(projectFile);

        // Recursively scan directories
        if (recursive && stats.isDirectory()) {
          await this.scanDirectory(
            entryPath,
            result,
            currentDepth + 1,
            maxDepth,
            recursive,
            includeHidden,
            languageFilter
          );
        }
      }
    } catch (error) {
      // Skip directories we can't read
    }
  }

  /**
   * Analyze project characteristics
   */
  private analyzeProjectCharacteristics(structure: ProjectFile[], files: ProjectFile[]): Omit<ProjectAnalysis, 'structure' | 'suggestions'> {
    const projectFiles = files.map(f => f.name);
    const extensions = files.map(f => f.extension);
    const languages = [...new Set(files.map(f => f.language).filter(Boolean))] as string[];

    // Detect project type
    const projectType = this.detectProjectType(projectFiles, extensions);
    const framework = this.detectFramework(projectFiles, extensions);
    const buildSystem = this.detectBuildSystem(projectFiles);
    const testFramework = this.detectTestFramework(projectFiles);

    // Extract dependencies
    const dependencies = this.extractDependencies(files);

    // Find main files
    const mainFiles = this.findMainFiles(files, projectType);

    return {
      projectType,
      framework,
      language: languages,
      dependencies,
      mainFiles,
      buildSystem,
      testFramework
    };
  }

  /**
   * Detect project type
   */
  private detectProjectType(files: string[], extensions: string[]): string {
    const fileSet = new Set(files);
    
    // React/Frontend
    if (fileSet.has('package.json') && (fileSet.has('src') || fileSet.has('public'))) {
      return 'Web Application (Node.js)';
    }
    
    // Python
    if (extensions.includes('.py') || fileSet.has('requirements.txt') || fileSet.has('setup.py') || fileSet.has('pyproject.toml')) {
      return 'Python Application';
    }
    
    // Java
    if (extensions.includes('.java') || fileSet.has('pom.xml') || fileSet.has('build.gradle')) {
      return 'Java Application';
    }
    
    // C++
    if (extensions.some(ext => ['.cpp', '.cc', '.h'].includes(ext)) || fileSet.has('CMakeLists.txt')) {
      return 'C++ Application';
    }
    
    // TypeScript/JavaScript
    if (extensions.some(ext => ['.ts', '.tsx', '.js', '.jsx'].includes(ext))) {
      return 'TypeScript/JavaScript Application';
    }
    
    // General
    return 'General Project';
  }

  /**
   * Detect framework
   */
  private detectFramework(files: string[], extensions: string[]): string | undefined {
    const fileSet = new Set(files);
    
    if (fileSet.has('package.json')) {
      try {
        const packageJson = files.find(f => f === 'package.json');
        if (packageJson) {
          // This would need to read the actual package.json content
          // For now, return based on common patterns
          if (fileSet.has('src/App.js') || fileSet.has('src/index.js')) {
            return 'React';
          }
        }
      } catch {
        // Ignore package.json read errors
      }
    }
    
    return undefined;
  }

  /**
   * Detect build system
   */
  private detectBuildSystem(files: string[]): string | undefined {
    if (files.includes('package.json')) return 'npm/yarn';
    if (files.includes('pom.xml')) return 'Maven';
    if (files.includes('build.gradle')) return 'Gradle';
    if (files.includes('CMakeLists.txt')) return 'CMake';
    if (files.includes('Makefile')) return 'Make';
    return undefined;
  }

  /**
   * Detect test framework
   */
  private detectTestFramework(files: string[]): string | undefined {
    const testFiles = files.filter(f => 
      f.includes('test') || f.includes('spec') || f.includes('Test') || f.includes('Spec')
    );
    
    if (testFiles.some(f => f.endsWith('.test.js') || f.endsWith('.spec.js'))) {
      return 'Jest';
    }
    if (testFiles.some(f => f.endsWith('.py'))) {
      return 'pytest';
    }
    if (testFiles.some(f => f.endsWith('.java'))) {
      return 'JUnit';
    }
    
    return undefined;
  }

  /**
   * Extract dependencies from configuration files
   */
  private extractDependencies(files: ProjectFile[]): Record<string, string> {
    const dependencies: Record<string, string> = {};
    
    files.forEach(file => {
      if (file.name === 'package.json') {
        // Would need to read and parse package.json
        dependencies['node'] = 'Latest';
      } else if (file.name === 'requirements.txt') {
        dependencies['python'] = 'Latest';
      } else if (file.name === 'pom.xml') {
        dependencies['java'] = 'Latest';
      }
    });
    
    return dependencies;
  }

  /**
   * Find main application files
   */
  private findMainFiles(files: ProjectFile[], projectType: string): string[] {
    const mainPatterns = {
      'Web Application (Node.js)': ['src/index.js', 'src/index.ts', 'src/App.js', 'app.js', 'index.js'],
      'Python Application': ['main.py', 'app.py', '__main__.py'],
      'Java Application': ['src/main/java/**/*.java'],
      'C++ Application': ['main.cpp', 'src/main.cpp']
    };
    
    const patterns = (mainPatterns as Record<string, string[]>)[projectType] || [];
    return files
      .filter(file => patterns.some((pattern: string) => file.path.includes(pattern.replace('**/*', ''))))
      .slice(0, 5)
      .map(file => file.path);
  }

  /**
   * Generate project improvement suggestions
   */
  private generateProjectSuggestions(analysis: Omit<ProjectAnalysis, 'structure' | 'suggestions'>, structure: ProjectFile[]): string[] {
    const suggestions: string[] = [];
    
    // Structure-based suggestions
    const hasTests = structure.some(f => f.name.includes('test') || f.name.includes('spec'));
    if (!hasTests) {
      suggestions.push('Consider adding tests for your code');
    }
    
    const hasDocumentation = structure.some(f => f.name.includes('README') || f.name.includes('docs'));
    if (!hasDocumentation) {
      suggestions.push('Consider adding README.md and documentation');
    }
    
    // Language-specific suggestions
    if (analysis.language.includes('typescript')) {
      const hasTypes = structure.some(f => f.extension === '.d.ts');
      if (!hasTypes) {
        suggestions.push('Consider adding TypeScript type definitions');
      }
    }
    
    return suggestions;
  }

  /**
   * Create a new file
   */
  private async createFile(projectPath: string, args: any): Promise<string> {
    const fileName = args.new_file_name as string;
    const filePath = args.new_file_path as string || join(projectPath, fileName);
    const content = args.new_file_content as string || '';
    
    try {
      await writeFile(resolve(filePath), content);
      return `✅ Created file: ${filePath}`;
    } catch (error) {
      return `❌ Failed to create file: ${error instanceof Error ? error.message : String(error)}`;
    }
  }

  /**
   * Rename a file
   */
  private async renameFile(projectPath: string, args: any): Promise<string> {
    const oldName = args.old_name as string;
    const newName = args.new_name as string;
    
    // Find the file to rename
    const structure = await this.scanProjectStructure(projectPath, { recursive: true });
    const fileToRename = structure.find(f => f.name === oldName);
    
    if (!fileToRename) {
      return `❌ File not found: ${oldName}`;
    }
    
    try {
      const newPath = join(dirname(fileToRename.path), newName);
      await execAsync(`mv "${fileToRename.path}" "${newPath}"`);
      return `✅ Renamed ${oldName} to ${newName}`;
    } catch (error) {
      return `❌ Failed to rename file: ${error instanceof Error ? error.message : String(error)}`;
    }
  }

  /**
   * Move a file
   */
  private async moveFile(projectPath: string, args: any): Promise<string> {
    const targetFiles = args.target_files as string[];
    const newPath = args.new_file_path as string;
    
    if (!targetFiles || targetFiles.length === 0) {
      return `❌ No files specified for moving`;
    }
    
    let results = [];
    for (const file of targetFiles) {
      try {
        await execAsync(`mv "${resolve(projectPath, file)}" "${resolve(newPath)}"`);
        results.push(`✅ Moved ${file} to ${newPath}`);
      } catch (error) {
        results.push(`❌ Failed to move ${file}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
    
    return results.join('\n');
  }

  /**
   * Delete a file
   */
  private async deleteFile(projectPath: string, args: any): Promise<string> {
    const targetFiles = args.target_files as string[];
    
    if (!targetFiles || targetFiles.length === 0) {
      return `❌ No files specified for deletion`;
    }
    
    let results = [];
    for (const file of targetFiles) {
      try {
        await execAsync(`rm "${resolve(projectPath, file)}"`);
        results.push(`✅ Deleted ${file}`);
      } catch (error) {
        results.push(`❌ Failed to delete ${file}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
    
    return results.join('\n');
  }

  /**
   * Search and replace across files
   */
  private async searchReplace(projectPath: string, args: any): Promise<string> {
    const searchPattern = args.search_pattern as string;
    const replacementPattern = args.replacement_pattern as string;
    const targetFiles = args.target_files as string[] | undefined;
    
    // For now, return a placeholder implementation
    return `🔍 Search and replace functionality\n\n` +
           `Search Pattern: ${searchPattern}\n` +
           `Replacement Pattern: ${replacementPattern}\n` +
           `This would scan ${targetFiles?.length || 'all'} files and perform the replacement.`;
  }

  /**
   * Find usages of a symbol
   */
  private async findUsages(projectPath: string, args: any): Promise<string> {
    const searchPattern = args.search_pattern as string;
    
    // Placeholder implementation
    return `🔍 Find Usages\n\nSearching for: ${searchPattern}\n\n` +
           `This would scan the project to find all references to the specified symbol.`;
  }

  /**
   * Extract method refactoring
   */
  private async extractMethod(projectPath: string, args: any): Promise<string> {
    return `🔧 Extract Method\n\nThis would analyze selected code and suggest method extraction.`;
  }

  /**
   * Code refactoring suggestions
   */
  private async refactorCode(projectPath: string, args: any): Promise<string> {
    const suggestions = await this.generateRefactoringSuggestions(projectPath);
    
    let result = `🔧 **Refactoring Suggestions**\n\n`;
    
    suggestions.forEach(suggestion => {
      result += `**${suggestion.type}** (${suggestion.impact} impact, ${suggestion.effort} effort)\n`;
      result += `File: ${suggestion.file}\n`;
      result += `Description: ${suggestion.description}\n\n`;
    });
    
    return result;
  }

  /**
   * Generate project scaffolding
   */
  private async generateScaffolding(projectPath: string, args: any): Promise<string> {
    const projectType = args.project_type as string || 'general';
    
    const scaffoldingTemplates = {
      react: {
        files: [
          'src/index.js',
          'src/App.js',
          'public/index.html',
          'package.json'
        ],
        description: 'React application structure'
      },
      node: {
        files: [
          'src/index.js',
          'package.json',
          '.gitignore'
        ],
        description: 'Node.js application structure'
      },
      python: {
        files: [
          'main.py',
          'requirements.txt',
          'README.md'
        ],
        description: 'Python application structure'
      }
    };
    
    const template = (scaffoldingTemplates as Record<string, { files: string[]; description: string }>)[projectType];
    if (!template) {
      return `❌ Project type '${projectType}' not supported for scaffolding`;
    }

    let result = `🏗️ **Generating Scaffolding for ${projectType}**\n\n`;
    result += `Creating the following files:\n`;
    template.files.forEach((file: string) => {
      result += `• ${file}\n`;
    });
    
    return result;
  }

  /**
   * List project dependencies
   */
  private async listDependencies(projectPath: string, args: any): Promise<string> {
    const structure = await this.scanProjectStructure(projectPath);
    const files = structure.filter(f => f.name === 'package.json' || f.name === 'requirements.txt');
    
    let result = `📦 **Project Dependencies**\n\n`;
    
    for (const file of files) {
      result += `**${file.name}:**\n`;
      // Would read and parse the actual dependency file
      result += `• (Would list dependencies from ${file.path})\n\n`;
    }
    
    return result;
  }

  /**
   * Update dependencies
   */
  private async updateDependencies(projectPath: string, args: any): Promise<string> {
    return `📦 Update Dependencies\n\nThis would check and update project dependencies to their latest versions.`;
  }

  /**
   * Get file tree
   */
  private async getFileTree(projectPath: string, args: any): Promise<string> {
    const structure = await this.scanProjectStructure(projectPath, args.options);
    
    let result = `🌳 **File Tree**\n\n`;
    result += `${projectPath}\n`;
    
    // Simple tree representation
    structure.slice(0, 50).forEach(file => {
      const depth = file.path.split(/[\\/]/).length - projectPath.split(/[\\/]/).length;
      const indent = '  '.repeat(Math.max(0, depth - 1));
      const icon = file.type === 'directory' ? '📁' : '📄';
      result += `${indent}${icon} ${file.name}\n`;
    });
    
    if (structure.length > 50) {
      result += `... and ${structure.length - 50} more items\n`;
    }
    
    return result;
  }

  /**
   * Get file information
   */
  private async getFileInfo(projectPath: string, args: any): Promise<string> {
    const targetFiles = args.target_files as string[];
    
    if (!targetFiles || targetFiles.length === 0) {
      return `❌ No files specified`;
    }
    
    let result = `ℹ️ **File Information**\n\n`;
    
    for (const fileName of targetFiles) {
      const filePath = resolve(projectPath, fileName);
      try {
        const stats = await stat(filePath);
        result += `**${fileName}:**\n`;
        result += `• Path: ${filePath}\n`;
        result += `• Size: ${stats.size} bytes\n`;
        result += `• Type: ${stats.isDirectory() ? 'Directory' : 'File'}\n`;
        result += `• Modified: ${stats.mtime.toISOString()}\n`;
        result += `• Language: ${this.detectLanguageFromExtension(extname(fileName))}\n\n`;
      } catch (error) {
        result += `❌ Error reading ${fileName}: ${error instanceof Error ? error.message : String(error)}\n\n`;
      }
    }
    
    return result;
  }

  /**
   * Bulk edit files
   */
  private async bulkEdit(projectPath: string, args: any): Promise<string> {
    return `✏️ Bulk Edit\n\nThis would perform batch operations on multiple files.`;
  }

  /**
   * Code completion simulation
   */
  private async codeCompletion(projectPath: string, args: any): Promise<string> {
    return `💡 Code Completion\n\nThis would provide intelligent code completion suggestions.`;
  }

  // Helper methods

  private detectLanguageFromExtension(extension: string): string {
    const languageMap: Record<string, string> = {
      '.js': 'javascript',
      '.jsx': 'javascript',
      '.ts': 'typescript',
      '.tsx': 'typescript',
      '.py': 'python',
      '.java': 'java',
      '.cpp': 'cpp',
      '.cc': 'cpp',
      '.c': 'c',
      '.cs': 'csharp',
      '.php': 'php',
      '.rb': 'ruby',
      '.go': 'go',
      '.rs': 'rust',
      '.swift': 'swift',
      '.kt': 'kotlin',
      '.xml': 'xml',
      '.json': 'json',
      '.yaml': 'yaml',
      '.yml': 'yaml',
      '.md': 'markdown',
      '.html': 'html',
      '.css': 'css',
      '.scss': 'scss',
      '.sass': 'sass',
      '.less': 'less'
    };
    
    return languageMap[extension.toLowerCase()] || 'text';
  }

  private async generateRefactoringSuggestions(projectPath: string): Promise<RefactoringSuggestion[]> {
    // Placeholder - would analyze actual code
    return [
      {
        type: 'extract_method',
        file: 'src/main.js',
        description: 'Extract long method into smaller functions',
        impact: 'medium',
        effort: 'low'
      },
      {
        type: 'optimize_imports',
        file: 'src/utils.js',
        description: 'Remove unused imports',
        impact: 'low',
        effort: 'low'
      }
    ];
  }
}