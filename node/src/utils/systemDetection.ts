/**
 * System Detection Utilities
 *
 * Detects operating system, available runtimes, and execution capabilities
 */

import { platform, arch, type as osType } from 'os';
import { spawn } from 'child_process';
import { promisify } from 'util';
import { exec } from 'child_process';

const execAsync = promisify(exec);

export interface SystemInfo {
  os: 'windows' | 'linux' | 'macos' | 'unknown';
  arch: string;
  platform: string;
  availableRuntimes: RuntimeInfo[];
}

export interface RuntimeInfo {
  name: string;
  command: string;
  version: string | null;
  available: boolean;
}

export interface ExecutionConfig {
  language: string;
  command: string[];
  fileExtension: string;
  requiresFile: boolean;
}

/**
 * Detect the operating system
 */
export function detectOS(): 'windows' | 'linux' | 'macos' | 'unknown' {
  const p = platform();

  if (p === 'win32') return 'windows';
  if (p === 'darwin') return 'macos';
  if (p === 'linux') return 'linux';

  return 'unknown';
}

/**
 * Check if a runtime is available and get its version
 */
async function checkRuntime(command: string, versionFlag: string = '--version'): Promise<{ available: boolean; version: string | null }> {
  try {
    const { stdout } = await execAsync(`${command} ${versionFlag}`, { timeout: 5000 });
    const version = stdout.trim().split('\n')[0];
    return { available: true, version };
  } catch (error) {
    return { available: false, version: null };
  }
}

/**
 * Detect all available runtimes on the system
 */
export async function detectRuntimes(): Promise<RuntimeInfo[]> {
  const runtimes = [
    { name: 'Node.js', command: 'node', versionFlag: '--version' },
    { name: 'Python', command: 'python', versionFlag: '--version' },
    { name: 'Python3', command: 'python3', versionFlag: '--version' },
    { name: 'Java', command: 'java', versionFlag: '--version' },
    { name: 'Deno', command: 'deno', versionFlag: '--version' },
    { name: 'Bun', command: 'bun', versionFlag: '--version' },
    { name: 'Ruby', command: 'ruby', versionFlag: '--version' },
    { name: 'Go', command: 'go', versionFlag: 'version' },
    { name: 'Rust', command: 'rustc', versionFlag: '--version' },
    { name: 'PHP', command: 'php', versionFlag: '--version' },
    { name: 'GCC', command: 'gcc', versionFlag: '--version' },
    { name: 'G++', command: 'g++', versionFlag: '--version' },
    { name: 'Bash', command: 'bash', versionFlag: '--version' },
    { name: 'PowerShell', command: 'powershell', versionFlag: '-Version' },
  ];

  const results: RuntimeInfo[] = [];

  for (const runtime of runtimes) {
    const { available, version } = await checkRuntime(runtime.command, runtime.versionFlag);
    results.push({
      name: runtime.name,
      command: runtime.command,
      version,
      available,
    });
  }

  return results;
}

/**
 * Get full system information
 */
export async function getSystemInfo(): Promise<SystemInfo> {
  return {
    os: detectOS(),
    arch: arch(),
    platform: platform(),
    availableRuntimes: await detectRuntimes(),
  };
}

/**
 * Get execution configuration for a given language
 */
export function getExecutionConfig(language: string, systemInfo: SystemInfo): ExecutionConfig | null {
  const lang = language.toLowerCase();

  // JavaScript/TypeScript (Node.js)
  if (['javascript', 'js', 'typescript', 'ts'].includes(lang)) {
    const nodeRuntime = systemInfo.availableRuntimes.find(r => r.name === 'Node.js' && r.available);
    if (nodeRuntime) {
      return {
        language: 'javascript',
        command: ['node'],
        fileExtension: '.js',
        requiresFile: true,
      };
    }
  }

  // Python
  if (['python', 'py'].includes(lang)) {
    const python3 = systemInfo.availableRuntimes.find(r => r.name === 'Python3' && r.available);
    const python = systemInfo.availableRuntimes.find(r => r.name === 'Python' && r.available);

    if (python3) {
      return {
        language: 'python',
        command: ['python3'],
        fileExtension: '.py',
        requiresFile: true,
      };
    } else if (python) {
      return {
        language: 'python',
        command: ['python'],
        fileExtension: '.py',
        requiresFile: true,
      };
    }
  }

  // Java
  if (['java'].includes(lang)) {
    const java = systemInfo.availableRuntimes.find(r => r.name === 'Java' && r.available);
    if (java) {
      return {
        language: 'java',
        command: ['java'],
        fileExtension: '.java',
        requiresFile: true,
      };
    }
  }

  // C/C++
  if (['c', 'cpp', 'c++'].includes(lang)) {
    const compiler = lang === 'c'
      ? systemInfo.availableRuntimes.find(r => r.name === 'GCC' && r.available)
      : systemInfo.availableRuntimes.find(r => r.name === 'G++' && r.available);

    if (compiler) {
      return {
        language: lang,
        command: lang === 'c' ? ['gcc'] : ['g++'],
        fileExtension: lang === 'c' ? '.c' : '.cpp',
        requiresFile: true,
      };
    }
  }

  // Shell scripts
  if (['bash', 'sh', 'shell'].includes(lang)) {
    const bash = systemInfo.availableRuntimes.find(r => r.name === 'Bash' && r.available);
    if (bash) {
      return {
        language: 'bash',
        command: ['bash'],
        fileExtension: '.sh',
        requiresFile: true,
      };
    }
  }

  // PowerShell (Windows)
  if (['powershell', 'ps1'].includes(lang) && systemInfo.os === 'windows') {
    const ps = systemInfo.availableRuntimes.find(r => r.name === 'PowerShell' && r.available);
    if (ps) {
      return {
        language: 'powershell',
        command: ['powershell', '-Command'],
        fileExtension: '.ps1',
        requiresFile: false, // Can execute inline
      };
    }
  }

  return null;
}

/**
 * Format system info as a readable string
 */
export function formatSystemInfo(info: SystemInfo): string {
  let output = `**System Information**\n\n`;
  output += `- OS: ${info.os} (${info.platform})\n`;
  output += `- Architecture: ${info.arch}\n\n`;
  output += `**Available Runtimes:**\n`;

  const available = info.availableRuntimes.filter(r => r.available);
  const unavailable = info.availableRuntimes.filter(r => !r.available);

  if (available.length > 0) {
    available.forEach(runtime => {
      output += `✅ ${runtime.name}: ${runtime.version || 'installed'}\n`;
    });
  }

  if (unavailable.length > 0) {
    output += `\n**Unavailable Runtimes:**\n`;
    unavailable.forEach(runtime => {
      output += `❌ ${runtime.name}\n`;
    });
  }

  return output;
}
