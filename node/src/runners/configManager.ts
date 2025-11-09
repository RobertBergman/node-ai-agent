/**
 * Configuration Manager
 *
 * Handles persistent configuration, settings management, and interactive configuration
 * similar to Claude Code's .claude/settings.json approach
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';

export interface CLIConfig {
  // Display settings
  theme: 'default' | 'dark' | 'light' | 'colorful';
  prompt: 'simple' | 'enhanced' | 'minimal';
  colors: boolean;
  animations: boolean;
  
  // Behavior settings
  confirmEdits: boolean;
  autoSave: boolean;
  autosaveInterval: number; // seconds
  multilineDefault: boolean;
  historySize: number;
  
  // Agent settings
  defaultModel: string;
  maxTokens: number;
  temperature: number;
  enableTools: boolean;
  
  // Hook system
  enableHooks: boolean;
  hookTimeout: number; // seconds
  
  // File operations
  defaultFileEncoding: string;
  createBackups: boolean;
  backupDirectory: string;
  
  // Search and indexing
  enableFileIndexing: boolean;
  indexDirectory: string;
  
  // Performance
  cacheSize: number; // MB
  maxConcurrentTasks: number;
  
  // Custom settings (for extensions)
  custom: Record<string, any>;
}

export interface ConfigEvent {
  type: 'get' | 'set' | 'reset' | 'import' | 'export';
  key?: string;
  oldValue?: any;
  newValue?: any;
  timestamp: number;
}

export class ConfigManager {
  private config: CLIConfig;
  private configPath: string;
  private configDir: string;
  private listeners: Map<string, ((event: ConfigEvent) => void)[]> = new Map();
  private defaultConfig: CLIConfig = {
    theme: 'default',
    prompt: 'enhanced',
    colors: true,
    animations: true,
    confirmEdits: true,
    autoSave: true,
    autosaveInterval: 30,
    multilineDefault: false,
    historySize: 100,
    defaultModel: 'minimax/minimax-m2:free',
    maxTokens: 1000,
    temperature: 0.2,
    enableTools: true,
    enableHooks: true,
    hookTimeout: 10,
    defaultFileEncoding: 'utf8',
    createBackups: true,
    backupDirectory: '.backups',
    enableFileIndexing: false,
    indexDirectory: '.index',
    cacheSize: 100,
    maxConcurrentTasks: 3,
    custom: {},
  };

  constructor(configPath?: string) {
    this.configDir = configPath ? dirname(configPath) : '.claude';
    this.configPath = configPath || join(this.configDir, 'settings.json');
    this.config = this.loadConfig();
  }

  /**
   * Load configuration from file
   */
  private loadConfig(): CLIConfig {
    try {
      if (existsSync(this.configPath)) {
        const fileContent = readFileSync(this.configPath, 'utf8');
        const userConfig = JSON.parse(fileContent);
        return this.mergeConfigs(this.defaultConfig, userConfig);
      }
    } catch (error) {
      console.warn(`Failed to load config from ${this.configPath}:`, error);
    }

    return { ...this.defaultConfig };
  }

  /**
   * Save configuration to file
   */
  private saveConfig(): void {
    try {
      // Ensure config directory exists
      if (!existsSync(this.configDir)) {
        mkdirSync(this.configDir, { recursive: true });
      }

      // Create backup if file exists
      if (existsSync(this.configPath) && this.config.createBackups) {
        this.createBackup();
      }

      // Save config
      const configContent = JSON.stringify(this.config, null, 2);
      writeFileSync(this.configPath, configContent, 'utf8');
    } catch (error) {
      console.error('Failed to save config:', error);
    }
  }

  /**
   * Create a backup of the current config
   */
  private createBackup(): void {
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const backupPath = join(
        this.configDir,
        this.config.backupDirectory,
        `settings-${timestamp}.json`
      );

      // Ensure backup directory exists
      const backupDir = dirname(backupPath);
      if (!existsSync(backupDir)) {
        mkdirSync(backupDir, { recursive: true });
      }

      if (existsSync(this.configPath)) {
        const currentConfig = readFileSync(this.configPath, 'utf8');
        writeFileSync(backupPath, currentConfig, 'utf8');
      }
    } catch (error) {
      console.warn('Failed to create backup:', error);
    }
  }

  /**
   * Merge two configuration objects
   */
  private mergeConfigs(defaultConfig: CLIConfig, userConfig: Partial<CLIConfig>): CLIConfig {
    const merged = { ...defaultConfig };
    
    Object.entries(userConfig).forEach(([key, value]) => {
      if (key === 'custom' && value && typeof value === 'object') {
        merged.custom = { ...merged.custom, ...value };
      } else if (key in merged) {
        (merged as any)[key] = value;
      }
    });

    return merged;
  }

  /**
   * Get a configuration value
   */
  get<T extends keyof CLIConfig>(key: T): CLIConfig[T] {
    return this.config[key];
  }

  /**
   * Set a configuration value
   */
  set<T extends keyof CLIConfig>(key: T, value: CLIConfig[T]): void {
    const oldValue = this.config[key];
    this.config[key] = value;
    
    // Auto-save if enabled
    if (this.config.autoSave) {
      this.saveConfig();
    }

    // Notify listeners
    this.notifyListeners('set', key, oldValue, value);
  }

  /**
   * Get the entire configuration
   */
  getAll(): CLIConfig {
    return { ...this.config };
  }

  /**
   * Update multiple configuration values
   */
  update(updates: Partial<CLIConfig>): void {
    const oldConfig = { ...this.config };
    this.config = this.mergeConfigs(this.config, updates);
    
    // Auto-save if enabled
    if (this.config.autoSave) {
      this.saveConfig();
    }

    // Notify listeners
    Object.entries(updates).forEach(([key, value]) => {
      this.notifyListeners('set', key, (oldConfig as any)[key], value);
    });
  }

  /**
   * Reset configuration to defaults
   */
  reset(): void {
    this.config = { ...this.defaultConfig };
    this.saveConfig();
    
    // Notify listeners
    this.notifyListeners('reset', undefined, undefined, undefined);
  }

  /**
   * Reset a specific configuration key to default
   */
  resetKey<T extends keyof CLIConfig>(key: T): void {
    const oldValue = this.config[key];
    this.config[key] = this.defaultConfig[key];
    
    this.saveConfig();
    this.notifyListeners('reset', key, oldValue, this.config[key]);
  }

  /**
   * Export configuration to JSON
   */
  exportConfig(pretty: boolean = true): string {
    return JSON.stringify(this.config, null, pretty ? 2 : 0);
  }

  /**
   * Import configuration from JSON
   */
  importConfig(configJson: string): boolean {
    try {
      const importedConfig = JSON.parse(configJson);
      const oldConfig = { ...this.config };
      this.config = this.mergeConfigs(this.defaultConfig, importedConfig);
      
      this.saveConfig();
      this.notifyListeners('import', undefined, oldConfig, this.config);
      
      return true;
    } catch (error) {
      console.error('Failed to import config:', error);
      return false;
    }
  }

  /**
   * Add a configuration change listener
   */
  onChange(key: string, callback: (event: ConfigEvent) => void): void {
    if (!this.listeners.has(key)) {
      this.listeners.set(key, []);
    }
    this.listeners.get(key)!.push(callback);
  }

  /**
   * Remove a configuration change listener
   */
  offChange(key: string, callback: (event: ConfigEvent) => void): void {
    const callbacks = this.listeners.get(key);
    if (callbacks) {
      const index = callbacks.indexOf(callback);
      if (index !== -1) {
        callbacks.splice(index, 1);
      }
    }
  }

  /**
   * Notify all listeners for a config change
   */
  private notifyListeners(
    type: ConfigEvent['type'],
    key: string | undefined,
    oldValue: any,
    newValue: any
  ): void {
    const event: ConfigEvent = {
      type,
      key,
      oldValue,
      newValue,
      timestamp: Date.now(),
    };

    // Notify specific key listeners
    if (key && this.listeners.has(key)) {
      this.listeners.get(key)!.forEach(callback => callback(event));
    }

    // Notify global listeners
    if (this.listeners.has('*')) {
      this.listeners.get('*')!.forEach(callback => callback(event));
    }
  }

  /**
   * Get configuration schema with descriptions
   */
  getSchema(): Record<keyof CLIConfig, { type: string; description: string; default: any }> {
    return {
      theme: {
        type: 'string',
        description: 'Color theme for the terminal UI',
        default: this.defaultConfig.theme,
      },
      prompt: {
        type: 'string',
        description: 'Style of the command prompt',
        default: this.defaultConfig.prompt,
      },
      colors: {
        type: 'boolean',
        description: 'Enable colored output in terminal',
        default: this.defaultConfig.colors,
      },
      animations: {
        type: 'boolean',
        description: 'Enable animations and transitions',
        default: this.defaultConfig.animations,
      },
      confirmEdits: {
        type: 'boolean',
        description: 'Ask for confirmation before file edits',
        default: this.defaultConfig.confirmEdits,
      },
      autoSave: {
        type: 'boolean',
        description: 'Automatically save configuration changes',
        default: this.defaultConfig.autoSave,
      },
      autosaveInterval: {
        type: 'number',
        description: 'Seconds between automatic saves',
        default: this.defaultConfig.autosaveInterval,
      },
      multilineDefault: {
        type: 'boolean',
        description: 'Start in multiline mode by default',
        default: this.defaultConfig.multilineDefault,
      },
      historySize: {
        type: 'number',
        description: 'Number of commands to keep in history',
        default: this.defaultConfig.historySize,
      },
      defaultModel: {
        type: 'string',
        description: 'Default LLM model to use',
        default: this.defaultConfig.defaultModel,
      },
      maxTokens: {
        type: 'number',
        description: 'Maximum tokens for LLM requests',
        default: this.defaultConfig.maxTokens,
      },
      temperature: {
        type: 'number',
        description: 'Temperature for LLM generation',
        default: this.defaultConfig.temperature,
      },
      enableTools: {
        type: 'boolean',
        description: 'Enable tool execution capabilities',
        default: this.defaultConfig.enableTools,
      },
      enableHooks: {
        type: 'boolean',
        description: 'Enable automation hooks system',
        default: this.defaultConfig.enableHooks,
      },
      hookTimeout: {
        type: 'number',
        description: 'Timeout for hook execution (seconds)',
        default: this.defaultConfig.hookTimeout,
      },
      defaultFileEncoding: {
        type: 'string',
        description: 'Default encoding for file operations',
        default: this.defaultConfig.defaultFileEncoding,
      },
      createBackups: {
        type: 'boolean',
        description: 'Create backups before file modifications',
        default: this.defaultConfig.createBackups,
      },
      backupDirectory: {
        type: 'string',
        description: 'Directory to store backup files',
        default: this.defaultConfig.backupDirectory,
      },
      enableFileIndexing: {
        type: 'boolean',
        description: 'Enable file indexing for faster search',
        default: this.defaultConfig.enableFileIndexing,
      },
      indexDirectory: {
        type: 'string',
        description: 'Directory to store file index',
        default: this.defaultConfig.indexDirectory,
      },
      cacheSize: {
        type: 'number',
        description: 'Cache size in megabytes',
        default: this.defaultConfig.cacheSize,
      },
      maxConcurrentTasks: {
        type: 'number',
        description: 'Maximum number of concurrent tasks',
        default: this.defaultConfig.maxConcurrentTasks,
      },
      custom: {
        type: 'object',
        description: 'Custom configuration values',
        default: this.defaultConfig.custom,
      },
    };
  }

  /**
   * Validate a configuration value
   */
  validate(key: keyof CLIConfig, value: any): { valid: boolean; error?: string } {
    const schema = this.getSchema()[key];
    
    if (!schema) {
      return { valid: false, error: `Unknown configuration key: ${key}` };
    }

    // Type validation
    if (typeof value !== schema.type) {
      return {
        valid: false,
        error: `Expected ${schema.type}, got ${typeof value}`,
      };
    }

    // Specific validations
    switch (key) {
      case 'theme':
        if (!['default', 'dark', 'light', 'colorful'].includes(value)) {
          return { valid: false, error: 'Invalid theme value' };
        }
        break;
      
      case 'prompt':
        if (!['simple', 'enhanced', 'minimal'].includes(value)) {
          return { valid: false, error: 'Invalid prompt value' };
        }
        break;
      
      case 'temperature':
        if (value < 0 || value > 2) {
          return { valid: false, error: 'Temperature must be between 0 and 2' };
        }
        break;
      
      case 'autosaveInterval':
      case 'historySize':
      case 'maxTokens':
      case 'hookTimeout':
      case 'cacheSize':
      case 'maxConcurrentTasks':
        if (value < 0) {
          return { valid: false, error: 'Value must be positive' };
        }
        break;
    }

    return { valid: true };
  }

  /**
   * Get configuration path
   */
  getConfigPath(): string {
    return this.configPath;
  }

  /**
   * Check if config file exists
   */
  configExists(): boolean {
    return existsSync(this.configPath);
  }

  /**
   * Get configuration statistics
   */
  getStatistics(): {
    totalKeys: number;
    modifiedKeys: number;
    lastModified: number;
    configPath: string;
    autoSaveEnabled: boolean;
  } {
    const totalKeys = Object.keys(this.defaultConfig).length;
    let modifiedKeys = 0;

    Object.keys(this.defaultConfig).forEach(key => {
      if (JSON.stringify(this.config[key as keyof CLIConfig]) !== 
          JSON.stringify(this.defaultConfig[key as keyof CLIConfig])) {
        modifiedKeys++;
      }
    });

    let lastModified = 0;
    if (existsSync(this.configPath)) {
      try {
        const stats = require('fs').statSync(this.configPath);
        lastModified = stats.mtimeMs;
      } catch {
        // Ignore stat errors
      }
    }

    return {
      totalKeys,
      modifiedKeys,
      lastModified,
      configPath: this.configPath,
      autoSaveEnabled: this.config.autoSave,
    };
  }
}