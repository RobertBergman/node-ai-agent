/**
 * Demo of New Features:
 * 1. Multimodal Input (text + images)
 * 2. Code Execution with System Detection
 */

import { CodeExecutionTool, SystemInfoTool } from '../tools/codeExecution.js';
import { parseMultimodalInput, createMultimodalContent } from '../utils/imageUtils.js';
import { getSystemInfo, formatSystemInfo } from '../utils/systemDetection.js';

console.log('╔════════════════════════════════════════════════════════════╗');
console.log('║          NEW FEATURES DEMONSTRATION                        ║');
console.log('╚════════════════════════════════════════════════════════════╝\n');

/**
 * Demo 1: System Detection
 */
async function demoSystemDetection() {
  console.log('📊 **Demo 1: System Detection**\n');

  const systemInfo = await getSystemInfo();
  console.log(formatSystemInfo(systemInfo));
  console.log('─'.repeat(60) + '\n');
}

/**
 * Demo 2: Code Execution
 */
async function demoCodeExecution() {
  console.log('⚙️  **Demo 2: Code Execution**\n');

  const executionTool = new CodeExecutionTool();

  // Example 1: JavaScript
  console.log('Example 1: JavaScript (Hello World)\n');
  const jsResult = await executionTool.execute({
    code: `
      const greeting = 'Hello from Node.js!';
      console.log(greeting);
      console.log('Current time:', new Date().toLocaleString());
    `,
    language: 'javascript',
  });
  console.log(jsResult);
  console.log('─'.repeat(60) + '\n');

  // Example 2: Python
  console.log('Example 2: Python (Fibonacci)\n');
  const pythonResult = await executionTool.execute({
    code: `
def fibonacci(n):
    a, b = 0, 1
    result = []
    for _ in range(n):
        result.append(a)
        a, b = b, a + b
    return result

print(', '.join(map(str, fibonacci(15))))
    `,
    language: 'python',
  });
  console.log(pythonResult);
  console.log('─'.repeat(60) + '\n');

  // Example 3: Error handling
  console.log('Example 3: Error Handling\n');
  const errorResult = await executionTool.execute({
    code: 'console.log(undefinedVariable);',
    language: 'javascript',
  });
  console.log(errorResult);
  console.log('─'.repeat(60) + '\n');
}

/**
 * Demo 3: Multimodal Input Parsing
 */
async function demoMultimodalInput() {
  console.log('🖼️  **Demo 3: Multimodal Input Parsing**\n');

  // Example 1: Text with image file path
  const input1 = 'Analyze this screenshot: ./test.png and tell me what you see';
  const parsed1 = await parseMultimodalInput(input1);
  console.log('Input:', input1);
  console.log('Parsed Text:', parsed1.text);
  console.log('Images Detected:', parsed1.images.length);
  console.log('');

  // Example 2: Text with image URL
  const input2 = 'Compare these: https://example.com/img1.jpg https://example.com/img2.png';
  const parsed2 = await parseMultimodalInput(input2);
  console.log('Input:', input2);
  console.log('Parsed Text:', parsed2.text);
  console.log('Images Detected:', parsed2.images.length);
  console.log('Image URLs:');
  parsed2.images.forEach((img, i) => {
    console.log(`  ${i + 1}. ${img.url}`);
  });
  console.log('');

  // Example 3: Creating multimodal content
  const content = createMultimodalContent('What is in these images?', parsed2.images);
  console.log('Multimodal Content Parts:', content.length);
  content.forEach((part, i) => {
    console.log(`  ${i + 1}. Type: ${part.type}`);
  });

  console.log('─'.repeat(60) + '\n');
}

/**
 * Demo 4: SystemInfoTool
 */
async function demoSystemInfoTool() {
  console.log('🔍 **Demo 4: System Info Tool**\n');

  const systemInfoTool = new SystemInfoTool();
  const result = await systemInfoTool.execute({});
  console.log(result);
  console.log('─'.repeat(60) + '\n');
}

/**
 * Demo 5: Advanced Code Execution (with stdin)
 */
async function demoAdvancedExecution() {
  console.log('💻 **Demo 5: Code Execution with stdin**\n');

  const executionTool = new CodeExecutionTool();

  // Python script that reads from stdin
  const result = await executionTool.execute({
    code: `
name = input()
print(f"Hello, {name}!")
    `,
    language: 'python',
    stdin: 'World',
  });
  console.log(result);
  console.log('─'.repeat(60) + '\n');
}

/**
 * Main demo runner
 */
async function main() {
  try {
    await demoSystemDetection();
    await demoCodeExecution();
    await demoMultimodalInput();
    await demoSystemInfoTool();
    await demoAdvancedExecution();

    console.log('✅ **All demos completed successfully!**\n');
    console.log('💡 **Try it yourself:**');
    console.log('   npm run dev\n');
  } catch (error) {
    console.error('❌ Demo failed:', error);
    process.exit(1);
  }
}

// Run demos
main();
