/**
 * Enhanced Terminal UI System
 *
 * Provides advanced terminal formatting, colors, and visual elements
 * similar to Claude Code's interface
 */

export interface UITheme {
  primary: string;
  secondary: string;
  success: string;
  warning: string;
  error: string;
  info: string;
  muted: string;
  highlight: string;
  reset: string;
}

export class TerminalUI {
  private theme: UITheme = {
    primary: '\x1b[36m',    // Cyan
    secondary: '\x1b[90m',  // Gray
    success: '\x1b[32m',    // Green
    warning: '\x1b[33m',    // Yellow
    error: '\x1b[31m',      // Red
    info: '\x1b[34m',       // Blue
    muted: '\x1b[37m',      // White
    highlight: '\x1b[1m',   // Bold
    reset: '\x1b[0m',       // Reset
  };

  private readonly MAX_WIDTH = 80;

  /**
   * Create a formatted box with title and content
   */
  createBox(title: string, content: string[]): string {
    const width = this.MAX_WIDTH;
    const lines: string[] = [];

    // Top border
    lines.push('╔' + '═'.repeat(width - 2) + '╗');

    // Title
    const titleText = ` ${title} `;
    const padding = width - 2 - titleText.length;
    const leftPad = Math.floor(padding / 2);
    const rightPad = padding - leftPad;
    
    lines.push('║' + ' '.repeat(leftPad) + this.theme.highlight + titleText + this.theme.reset + ' '.repeat(rightPad) + '║');

    // Separator
    lines.push('╠' + '═'.repeat(width - 2) + '╣');

    // Content
    content.forEach(line => {
      const paddedLine = line.length > width - 4 
        ? line.substring(0, width - 7) + '...'
        : line;
      lines.push('║ ' + paddedLine.padEnd(width - 4) + ' ║');
    });

    // Bottom border
    lines.push('╚' + '═'.repeat(width - 2) + '╝');

    return lines.join('\n');
  }

  /**
   * Format success message
   */
  formatSuccess(message: string): string {
    return `${this.theme.success}✓ ${message}${this.theme.reset}`;
  }

  /**
   * Format warning message
   */
  formatWarning(message: string): string {
    return `${this.theme.warning}⚠ ${message}${this.theme.reset}`;
  }

  /**
   * Format error message
   */
  formatError(message: string): string {
    return `${this.theme.error}✗ ${message}${this.theme.reset}`;
  }

  /**
   * Format info message
   */
  formatInfo(message: string): string {
    return `${this.theme.info}ℹ ${message}${this.theme.reset}`;
  }

  /**
   * Format highlight
   */
  formatHighlight(message: string): string {
    return `${this.theme.highlight}${message}${this.theme.reset}`;
  }

  /**
   * Create a progress bar
   */
  createProgressBar(
    current: number, 
    total: number, 
    width: number = 40
  ): string {
    const percentage = Math.round((current / total) * 100);
    const filled = Math.floor((current / total) * width);
    const bar = '█'.repeat(filled) + '░'.repeat(width - filled);
    return `[${bar}] ${percentage}% (${current}/${total})`;
  }

  /**
   * Create a table with headers and rows
   */
  createTable(headers: string[], rows: string[][], maxWidth: number = this.MAX_WIDTH): string {
    const columnWidths = headers.map((header, index) => {
      const maxContentWidth = Math.max(
        header.length,
        ...rows.map(row => (row[index] || '').length)
      );
      return Math.min(maxContentWidth, Math.floor((maxWidth - headers.length - 1) / headers.length));
    });

    const lines: string[] = [];

    // Header
    const headerRow = headers.map((header, i) => 
      header.padEnd(columnWidths[i])
    ).join(' | ');
    lines.push(headerRow);
    lines.push('-'.repeat(headerRow.length));

    // Rows
    rows.forEach(row => {
      const paddedRow = row.map((cell, i) => 
        (cell || '').padEnd(columnWidths[i])
      ).join(' | ');
      lines.push(paddedRow);
    });

    return lines.join('\n');
  }

  /**
   * Create a status indicator
   */
  createStatus(
    name: string, 
    status: 'running' | 'completed' | 'error' | 'waiting',
    details?: string
  ): string {
    const statusSymbols = {
      running: '⚙️',
      completed: '✓',
      error: '✗',
      waiting: '⏳'
    };

    const statusColors = {
      running: this.theme.info,
      completed: this.theme.success,
      error: this.theme.error,
      waiting: this.theme.warning
    };

    const symbol = statusSymbols[status];
    const color = statusColors[status];
    
    let result = `${color}${symbol} ${name}${this.theme.reset}`;
    
    if (details) {
      result += ` ${this.theme.muted}(${details})${this.theme.reset}`;
    }

    return result;
  }

  /**
   * Clear the terminal
   */
  clear(): void {
    console.clear();
  }

  /**
   * Show interrupt message
   */
  showInterrupt(): void {
    console.log(`\n${this.theme.warning}Received interrupt signal (Ctrl+C)${this.theme.reset}`);
    console.log(`${this.theme.info}Use 'quit' or 'exit' to properly shutdown${this.theme.reset}\n`);
  }

  /**
   * Create a visual diff display
   */
  createDiff(oldContent: string, newContent: string): string {
    const oldLines = oldContent.split('\n');
    const newLines = newContent.split('\n');
    const maxLines = Math.max(oldLines.length, newLines.length);
    
    const diffLines: string[] = [];
    diffLines.push(this.theme.highlight + 'Visual Diff:' + this.theme.reset);
    diffLines.push('');

    for (let i = 0; i < maxLines; i++) {
      const oldLine = oldLines[i] || '';
      const newLine = newLines[i] || '';
      
      if (oldLine === newLine) {
        diffLines.push(`  ${oldLine}`);
      } else {
        if (oldLine && !newLine) {
          diffLines.push(`${this.theme.error}- ${oldLine}${this.theme.reset}`);
        } else if (!oldLine && newLine) {
          diffLines.push(`${this.theme.success}+ ${newLine}${this.theme.reset}`);
        } else {
          diffLines.push(`${this.theme.error}- ${oldLine}${this.theme.reset}`);
          diffLines.push(`${this.theme.success}+ ${newLine}${this.theme.reset}`);
        }
      }
    }

    return diffLines.join('\n');
  }

  /**
   * Create a file tree display
   */
  createFileTree(paths: string[], basePath: string = ''): string {
    const lines: string[] = [];
    const tree = this.buildFileTree(paths, basePath);
    
    lines.push(this.theme.highlight + 'File Structure:' + this.theme.reset);
    lines.push('');
    
    this.renderFileTree(tree, lines, 0);
    
    return lines.join('\n');
  }

  private buildFileTree(paths: string[], basePath: string): any {
    const tree: any = {};
    
    paths.forEach(path => {
      const parts = path.replace(basePath, '').split('/').filter(p => p);
      let current = tree;
      
      parts.forEach((part, index) => {
        if (index === parts.length - 1) {
          current[part] = null; // File
        } else {
          current[part] = current[part] || {}; // Directory
          current = current[part];
        }
      });
    });
    
    return tree;
  }

  private renderFileTree(tree: any, lines: string[], depth: number): void {
    const indent = '  '.repeat(depth);
    const entries = Object.entries(tree).sort(([a], [b]) => a.localeCompare(b));
    
    entries.forEach(([name, content]) => {
      if (content === null) {
        // File
        lines.push(`${indent}📄 ${name}`);
      } else {
        // Directory
        lines.push(`${indent}📁 ${name}/`);
        this.renderFileTree(content, lines, depth + 1);
      }
    });
  }

  /**
   * Get theme colors
   */
  getTheme(): UITheme {
    return { ...this.theme };
  }

  /**
   * Set custom theme
   */
  setTheme(theme: Partial<UITheme>): void {
    this.theme = { ...this.theme, ...theme };
  }
}