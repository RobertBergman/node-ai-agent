/**
 * Hook Manager for Automation
 *
 * Provides a hook system similar to Claude Code for running custom commands
 * and automation at various points in the CLI workflow
 */

import { CLISession } from './enhancedCLI.js';

export interface Hook {
  name: string;
  event: HookEvent;
  command: string;
  enabled: boolean;
  description?: string;
  conditions?: HookCondition[];
}

export type HookEvent =
  | 'pre-command'
  | 'post-command'
  | 'pre-agent'
  | 'post-agent'
  | 'pre-file-edit'
  | 'post-file-edit'
  | 'pre-shutdown'
  | 'shutdown'
  | 'startup'
  | 'error';

export interface HookCondition {
  type: 'command' | 'state' | 'error';
  value: string;
  operator: 'equals' | 'contains' | 'starts-with' | 'regex';
}

export interface HookContext {
  command?: string;
  session: CLISession;
  error?: Error;
  state?: any;
  data?: any;
  success?: boolean;
}

export class HookManager {
  private hooks: Map<string, Hook> = new Map();
  private eventHooks: Map<HookEvent, Hook[]> = new Map();

  constructor() {
    this.initializeDefaultHooks();
  }

  private initializeDefaultHooks(): void {
    // Default hooks for common automation
    this.registerHook({
      name: 'prettier-pre-command',
      event: 'pre-command',
      command: 'npx prettier --check',
      enabled: false,
      description: 'Run Prettier before each command',
      conditions: [
        {
          type: 'command',
          value: 'file',
          operator: 'starts-with'
        }
      ]
    });

    this.registerHook({
      name: 'typescript-check-post-agent',
      event: 'post-agent',
      command: 'npx tsc --noEmit',
      enabled: false,
      description: 'TypeScript check after agent processing',
    });

    this.registerHook({
      name: 'git-status-post-command',
      event: 'post-command',
      command: 'git status --porcelain',
      enabled: false,
      description: 'Show git status after file operations',
      conditions: [
        {
          type: 'command',
          value: 'file',
          operator: 'starts-with'
        }
      ]
    });
  }

  /**
   * Register a new hook
   */
  registerHook(hook: Hook): void {
    this.hooks.set(hook.name, hook);
    
    if (!this.eventHooks.has(hook.event)) {
      this.eventHooks.set(hook.event, []);
    }
    
    this.eventHooks.get(hook.event)!.push(hook);
  }

  /**
   * Unregister a hook
   */
  unregisterHook(name: string): boolean {
    const hook = this.hooks.get(name);
    if (!hook) return false;

    this.hooks.delete(name);
    
    const eventList = this.eventHooks.get(hook.event);
    if (eventList) {
      const index = eventList.findIndex(h => h.name === name);
      if (index !== -1) {
        eventList.splice(index, 1);
      }
    }

    return true;
  }

  /**
   * Enable a hook
   */
  enableHook(name: string): boolean {
    const hook = this.hooks.get(name);
    if (!hook) return false;
    
    hook.enabled = true;
    return true;
  }

  /**
   * Disable a hook
   */
  disableHook(name: string): boolean {
    const hook = this.hooks.get(name);
    if (!hook) return false;
    
    hook.enabled = false;
    return true;
  }

  /**
   * Run hooks for a specific event
   */
  async runHooks(event: HookEvent, context: HookContext): Promise<void> {
    const hooks = this.eventHooks.get(event) || [];
    
    for (const hook of hooks) {
      if (!hook.enabled) continue;
      
      if (!this.shouldRunHook(hook, context)) continue;
      
      try {
        console.log(`\n🔗 Running hook: ${hook.name} (${hook.event})`);
        await this.executeHook(hook, context);
        console.log(`✅ Hook completed: ${hook.name}`);
      } catch (error) {
        console.error(`❌ Hook failed: ${hook.name} - ${error instanceof Error ? error.message : String(error)}`);
        
        // Run error hooks if this isn't already an error hook
        if (event !== 'error') {
          await this.runHooks('error', { ...context, error: error as Error });
        }
      }
    }
  }

  /**
   * Check if a hook should run based on conditions
   */
  private shouldRunHook(hook: Hook, context: HookContext): boolean {
    if (!hook.conditions || hook.conditions.length === 0) {
      return true;
    }

    return hook.conditions.every(condition => {
      switch (condition.type) {
        case 'command':
          if (!context.command) return false;
          return this.evaluateCondition(context.command, condition.operator, condition.value);
        
        case 'state':
          if (!context.state) return false;
          return this.evaluateCondition(JSON.stringify(context.state), condition.operator, condition.value);
        
        case 'error':
          return !!context.error;
        
        default:
          return true;
      }
    });
  }

  /**
   * Evaluate a condition
   */
  private evaluateCondition(value: string, operator: string, expected: string): boolean {
    switch (operator) {
      case 'equals':
        return value === expected;
      
      case 'contains':
        return value.includes(expected);
      
      case 'starts-with':
        return value.startsWith(expected);
      
      case 'regex':
        try {
          const regex = new RegExp(expected);
          return regex.test(value);
        } catch {
          return false;
        }
      
      default:
        return false;
    }
  }

  /**
   * Execute a hook command
   */
  private async executeHook(hook: Hook, context: HookContext): Promise<void> {
    // For now, we'll simulate hook execution
    // In a real implementation, you might want to:
    // 1. Run shell commands
    // 2. Call APIs
    // 3. Execute TypeScript/JavaScript functions
    // 4. Send notifications, etc.
    
    console.log(`  Command: ${hook.command}`);
    
    // Simulate some processing time
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // This is where you'd implement actual execution
    // For example:
    // const { exec } = require('child_process');
    // return new Promise((resolve, reject) => {
    //   exec(hook.command, (error, stdout, stderr) => {
    //     if (error) reject(error);
    //     else resolve(stdout);
    //   });
    // });
  }

  /**
   * Get all hooks for an event
   */
  getHooksForEvent(event: HookEvent): Hook[] {
    return this.eventHooks.get(event) || [];
  }

  /**
   * Get all registered hooks
   */
  getAllHooks(): Hook[] {
    return Array.from(this.hooks.values());
  }

  /**
   * Get hook by name
   */
  getHook(name: string): Hook | undefined {
    return this.hooks.get(name);
  }

  /**
   * Test a hook
   */
  async testHook(name: string, context?: Partial<HookContext>): Promise<boolean> {
    const hook = this.hooks.get(name);
    if (!hook) return false;

    const testContext: HookContext = {
      session: {
        id: 'test-session',
        startTime: Date.now(),
        commandCount: 0,
        lastCommand: '',
        context: new Map(),
        ...context?.session
      },
      ...context
    };

    try {
      console.log(`🧪 Testing hook: ${name}`);
      await this.executeHook(hook, testContext);
      console.log(`✅ Hook test successful: ${name}`);
      return true;
    } catch (error) {
      console.error(`❌ Hook test failed: ${name} - ${error instanceof Error ? error.message : String(error)}`);
      return false;
    }
  }

  /**
   * Create a hook from a template
   */
  createHookFromTemplate(
    name: string,
    template: HookTemplate,
    params: Record<string, string>
  ): Hook {
    let command = template.command;
    
    // Replace parameters in command
    Object.entries(params).forEach(([key, value]) => {
      command = command.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), value);
    });

    return {
      name,
      event: template.event,
      command,
      enabled: template.enabled,
      description: template.description,
      conditions: template.conditions,
    };
  }

  /**
   * Export hooks configuration
   */
  exportConfig(): any {
    return {
      hooks: Array.from(this.hooks.values()).map(hook => ({
        name: hook.name,
        event: hook.event,
        command: hook.command,
        enabled: hook.enabled,
        description: hook.description,
        conditions: hook.conditions,
      })),
    };
  }

  /**
   * Import hooks configuration
   */
  importConfig(config: any): void {
    if (config.hooks && Array.isArray(config.hooks)) {
      config.hooks.forEach((hookConfig: any) => {
        this.registerHook({
          name: hookConfig.name,
          event: hookConfig.event,
          command: hookConfig.command,
          enabled: hookConfig.enabled,
          description: hookConfig.description,
          conditions: hookConfig.conditions,
        });
      });
    }
  }

  /**
   * Get hook statistics
   */
  getStatistics(): {
    total: number;
    enabled: number;
    disabled: number;
    byEvent: Record<HookEvent, number>;
  } {
    const allHooks = this.getAllHooks();
    const byEvent: Record<HookEvent, number> = {
      'pre-command': 0,
      'post-command': 0,
      'pre-agent': 0,
      'post-agent': 0,
      'pre-file-edit': 0,
      'post-file-edit': 0,
      'pre-shutdown': 0,
      'shutdown': 0,
      'startup': 0,
      'error': 0,
    };

    allHooks.forEach(hook => {
      byEvent[hook.event]++;
    });

    return {
      total: allHooks.length,
      enabled: allHooks.filter(h => h.enabled).length,
      disabled: allHooks.filter(h => !h.enabled).length,
      byEvent,
    };
  }
}

// Hook templates for common automation patterns
export interface HookTemplate {
  name: string;
  event: HookEvent;
  command: string;
  enabled: boolean;
  description?: string;
  conditions?: HookCondition[];
}

export const HOOK_TEMPLATES: Record<string, HookTemplate> = {
  prettier: {
    name: 'prettier',
    event: 'pre-command',
    command: 'npx prettier --check {{file}}',
    enabled: false,
    description: 'Format files with Prettier',
  },

  typescript: {
    name: 'typescript',
    event: 'post-agent',
    command: 'npx tsc --noEmit',
    enabled: false,
    description: 'TypeScript type checking',
  },

  eslint: {
    name: 'eslint',
    event: 'pre-command',
    command: 'npx eslint {{file}}',
    enabled: false,
    description: 'Lint files with ESLint',
  },

  gitCommit: {
    name: 'git-commit',
    event: 'post-file-edit',
    command: 'git add . && git status',
    enabled: false,
    description: 'Auto-stage changes after file edits',
  },

  test: {
    name: 'test',
    event: 'post-agent',
    command: 'npm test',
    enabled: false,
    description: 'Run tests after agent processing',
  },

  notify: {
    name: 'notify',
    event: 'post-command',
    command: 'echo "Command completed: {{command}}"',
    enabled: false,
    description: 'Send notifications on command completion',
  },
};