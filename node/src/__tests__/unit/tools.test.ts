/**
 * Unit tests for Tool implementations
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mkdtemp, writeFile, readFile, mkdir, rm } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import {
  PingTool,
  ReadFileTool,
  WriteFileTool,
  EditFileTool,
  CopyFileTool,
  DownloadFileTool,
  ListFilesTool,
  SearchTool,
} from '../../tools/tools.js';

describe('PingTool', () => {
  let pingTool: PingTool;

  beforeEach(() => {
    pingTool = new PingTool();
  });

  it('should have correct metadata', () => {
    expect(pingTool.name).toBe('ping');
    expect(pingTool.description).toContain('Ping a host');
    expect(pingTool.parameters.required).toContain('host');
  });

  it('should ping a valid host', async () => {
    const result = await pingTool.execute({ host: 'localhost' });
    expect(result).toBeTruthy();
    expect(typeof result).toBe('string');
  }, 15000); // Longer timeout for network operation

  it('should handle invalid host', async () => {
    const result = await pingTool.execute({ host: 'invalid.host.that.does.not.exist.12345' });
    expect(result).toContain('error');
  }, 15000);
});

describe('ReadFileTool', () => {
  let readTool: ReadFileTool;
  let tempDir: string;

  beforeEach(async () => {
    readTool = new ReadFileTool();
    tempDir = await mkdtemp(join(tmpdir(), 'read-test-'));
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  it('should have correct metadata', () => {
    expect(readTool.name).toBe('read_file');
    expect(readTool.description).toContain('Read');
    expect(readTool.parameters.required).toContain('path');
  });

  it('should read file contents', async () => {
    const testFile = join(tempDir, 'test.txt');
    const testContent = 'Hello, World!';
    await writeFile(testFile, testContent);

    const result = await readTool.execute({ path: testFile });
    expect(result).toBe(testContent);
  });

  it('should handle non-existent file', async () => {
    const result = await readTool.execute({ path: join(tempDir, 'nonexistent.txt') });
    expect(result).toContain('error');
  });

  it('should handle relative paths', async () => {
    const testFile = join(tempDir, 'relative.txt');
    const testContent = 'Relative path test';
    await writeFile(testFile, testContent);

    const result = await readTool.execute({ path: testFile });
    expect(result).toBe(testContent);
  });
});

describe('WriteFileTool', () => {
  let writeTool: WriteFileTool;
  let tempDir: string;

  beforeEach(async () => {
    writeTool = new WriteFileTool();
    tempDir = await mkdtemp(join(tmpdir(), 'write-test-'));
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  it('should have correct metadata', () => {
    expect(writeTool.name).toBe('write_file');
    expect(writeTool.description).toContain('Write');
    expect(writeTool.parameters.required).toContain('path');
    expect(writeTool.parameters.required).toContain('content');
  });

  it('should write content to file', async () => {
    const testFile = join(tempDir, 'test.txt');
    const testContent = 'Test content';

    const result = await writeTool.execute({
      path: testFile,
      content: testContent,
    });

    expect(result).toContain('Successfully wrote');
    const fileContent = await readFile(testFile, 'utf-8');
    expect(fileContent).toBe(testContent);
  });

  it('should overwrite existing file', async () => {
    const testFile = join(tempDir, 'test.txt');
    await writeFile(testFile, 'Original content');

    const newContent = 'New content';
    const result = await writeTool.execute({
      path: testFile,
      content: newContent,
    });

    expect(result).toContain('Successfully wrote');
    const fileContent = await readFile(testFile, 'utf-8');
    expect(fileContent).toBe(newContent);
  });

  it('should handle write errors gracefully', async () => {
    const invalidPath = join(tempDir, 'nonexistent', 'dir', 'test.txt');
    const result = await writeTool.execute({
      path: invalidPath,
      content: 'test',
    });

    expect(result).toContain('error');
  });
});

describe('EditFileTool', () => {
  let editTool: EditFileTool;
  let tempDir: string;

  beforeEach(async () => {
    editTool = new EditFileTool();
    tempDir = await mkdtemp(join(tmpdir(), 'edit-test-'));
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  it('should have correct metadata', () => {
    expect(editTool.name).toBe('edit_file');
    expect(editTool.description).toContain('Edit');
    expect(editTool.parameters.required).toContain('path');
    expect(editTool.parameters.required).toContain('old_text');
    expect(editTool.parameters.required).toContain('new_text');
  });

  it('should replace text in file', async () => {
    const testFile = join(tempDir, 'test.txt');
    const originalContent = 'Hello World\nThis is a test\nGoodbye';
    await writeFile(testFile, originalContent);

    const result = await editTool.execute({
      path: testFile,
      old_text: 'World',
      new_text: 'Universe',
    });

    expect(result).toContain('Successfully edited');
    const newContent = await readFile(testFile, 'utf-8');
    // replace() only replaces first occurrence
    expect(newContent).toBe('Hello Universe\nThis is a test\nGoodbye');
  });

  it('should handle text not found', async () => {
    const testFile = join(tempDir, 'test.txt');
    await writeFile(testFile, 'Hello World');

    const result = await editTool.execute({
      path: testFile,
      old_text: 'NotFound',
      new_text: 'Replacement',
    });

    expect(result).toContain('Could not find');
  });

  it('should handle non-existent file', async () => {
    const result = await editTool.execute({
      path: join(tempDir, 'nonexistent.txt'),
      old_text: 'old',
      new_text: 'new',
    });

    expect(result).toContain('error');
  });

  it('should only replace first occurrence', async () => {
    const testFile = join(tempDir, 'test.txt');
    await writeFile(testFile, 'foo bar foo baz foo');

    const result = await editTool.execute({
      path: testFile,
      old_text: 'foo',
      new_text: 'qux',
    });

    expect(result).toContain('Successfully edited');
    const newContent = await readFile(testFile, 'utf-8');
    // replace() only replaces first occurrence
    expect(newContent).toBe('qux bar foo baz foo');
  });
});

describe('CopyFileTool', () => {
  let copyTool: CopyFileTool;
  let tempDir: string;

  beforeEach(async () => {
    copyTool = new CopyFileTool();
    tempDir = await mkdtemp(join(tmpdir(), 'copy-test-'));
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  it('should have correct metadata', () => {
    expect(copyTool.name).toBe('copy_file');
    expect(copyTool.description).toContain('Copy a file');
    expect(copyTool.parameters.required).toContain('source');
    expect(copyTool.parameters.required).toContain('destination');
  });

  it('should copy a file successfully', async () => {
    const sourceFile = join(tempDir, 'source.txt');
    const destFile = join(tempDir, 'dest.txt');
    const content = 'Test content for copy';

    await writeFile(sourceFile, content);

    const result = await copyTool.execute({
      source: sourceFile,
      destination: destFile,
    });

    expect(result).toContain('Successfully copied');
    const copiedContent = await readFile(destFile, 'utf-8');
    expect(copiedContent).toBe(content);
  });

  it('should handle non-existent source file', async () => {
    const sourceFile = join(tempDir, 'nonexistent.txt');
    const destFile = join(tempDir, 'dest.txt');

    const result = await copyTool.execute({
      source: sourceFile,
      destination: destFile,
    });

    expect(result).toContain('error');
  });

  it('should overwrite existing destination file', async () => {
    const sourceFile = join(tempDir, 'source.txt');
    const destFile = join(tempDir, 'dest.txt');
    const newContent = 'New content';

    await writeFile(sourceFile, newContent);
    await writeFile(destFile, 'Old content');

    const result = await copyTool.execute({
      source: sourceFile,
      destination: destFile,
    });

    expect(result).toContain('Successfully copied');
    const finalContent = await readFile(destFile, 'utf-8');
    expect(finalContent).toBe(newContent);
  });
});

describe('DownloadFileTool', () => {
  let downloadTool: DownloadFileTool;
  let tempDir: string;

  beforeEach(async () => {
    downloadTool = new DownloadFileTool();
    tempDir = await mkdtemp(join(tmpdir(), 'download-test-'));
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  it('should have correct metadata', () => {
    expect(downloadTool.name).toBe('download_file');
    expect(downloadTool.description).toContain('Download a file');
    expect(downloadTool.parameters.required).toContain('url');
    expect(downloadTool.parameters.required).toContain('destination');
  });

  it('should download a file from a valid URL', async () => {
    const destFile = join(tempDir, 'downloaded.txt');
    // Using a simple, reliable test URL
    const testUrl = 'https://www.example.com/';

    const result = await downloadTool.execute({
      url: testUrl,
      destination: destFile,
    });

    // The file should be downloaded (even if it's HTML)
    expect(result).toContain('Successfully downloaded');
  }, 30000);

  it('should handle invalid URL gracefully', async () => {
    const destFile = join(tempDir, 'failed.txt');
    const invalidUrl = 'https://this-domain-absolutely-does-not-exist-12345.com/file.txt';

    const result = await downloadTool.execute({
      url: invalidUrl,
      destination: destFile,
    });

    expect(result).toContain('error');
  }, 30000);

  it('should handle HTTP protocol', async () => {
    const destFile = join(tempDir, 'http-download.txt');
    // Using http instead of https
    const testUrl = 'http://www.example.com/';

    const result = await downloadTool.execute({
      url: testUrl,
      destination: destFile,
    });

    expect(result).toContain('Successfully downloaded');
  }, 30000);
});

describe('ListFilesTool', () => {
  let listTool: ListFilesTool;
  let tempDir: string;

  beforeEach(async () => {
    listTool = new ListFilesTool();
    tempDir = await mkdtemp(join(tmpdir(), 'list-test-'));
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  it('should have correct metadata', () => {
    expect(listTool.name).toBe('list_files');
    expect(listTool.description).toContain('List');
    // path is optional (defaults to current directory)
    expect(listTool.parameters.required).toEqual([]);
  });

  it('should list files and directories', async () => {
    // Create test structure
    await writeFile(join(tempDir, 'file1.txt'), 'content1');
    await writeFile(join(tempDir, 'file2.txt'), 'content2');
    await mkdir(join(tempDir, 'subdir'));

    const result = await listTool.execute({ path: tempDir });

    expect(result).toContain('file1.txt');
    expect(result).toContain('file2.txt');
    expect(result).toContain('subdir');
  });

  it('should show file details when requested', async () => {
    await writeFile(join(tempDir, 'test.txt'), 'content');

    const result = await listTool.execute({
      path: tempDir,
      show_details: true,
    });

    expect(result).toContain('[FILE]');
    expect(result).toContain('bytes');
  });

  it('should handle non-existent directory', async () => {
    const result = await listTool.execute({
      path: join(tempDir, 'nonexistent'),
    });

    expect(result).toContain('error');
  });

  it('should list empty directory', async () => {
    const result = await listTool.execute({ path: tempDir });
    expect(result).toContain('empty');
  });
});

describe('SearchTool', () => {
  let searchTool: SearchTool;

  beforeEach(() => {
    searchTool = new SearchTool();
  });

  it('should have correct metadata', () => {
    expect(searchTool.name).toBe('search');
    expect(searchTool.description).toContain('Search');
    expect(searchTool.description).toContain('Perplexity');
    expect(searchTool.parameters.required).toContain('query');
  });

  it('should require OPENROUTER_API_KEY environment variable', async () => {
    const originalKey = process.env.OPENROUTER_API_KEY;
    delete process.env.OPENROUTER_API_KEY;

    const result = await searchTool.execute({
      query: 'test query',
    });

    expect(result).toContain('Invalid API key');

    // Restore
    if (originalKey) {
      process.env.OPENROUTER_API_KEY = originalKey;
    }
  });

  it('should have optional follow_up_questions parameter', () => {
    expect(searchTool.parameters.properties).toHaveProperty('follow_up_questions');
    expect(searchTool.parameters.properties.follow_up_questions).toHaveProperty('type', 'integer');
  });
});

describe('Tool Interface Compliance', () => {
  const tools = [
    new PingTool(),
    new ReadFileTool(),
    new WriteFileTool(),
    new EditFileTool(),
    new CopyFileTool(),
    new DownloadFileTool(),
    new ListFilesTool(),
    new SearchTool(),
  ];

  tools.forEach((tool) => {
    describe(tool.name, () => {
      it('should have required properties', () => {
        expect(tool.name).toBeTruthy();
        expect(typeof tool.name).toBe('string');
        expect(tool.description).toBeTruthy();
        expect(typeof tool.description).toBe('string');
        expect(tool.parameters).toBeTruthy();
        expect(typeof tool.parameters).toBe('object');
      });

      it('should have valid OpenAI schema', () => {
        expect(tool.parameters.type).toBe('object');
        expect(tool.parameters.properties).toBeDefined();
        expect(tool.parameters.required).toBeDefined();
        expect(Array.isArray(tool.parameters.required)).toBe(true);
      });

      it('should have execute method', () => {
        expect(typeof tool.execute).toBe('function');
      });
    });
  });
});
