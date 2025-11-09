/**
 * Demo: Enhanced Code Processing Capabilities
 * 
 * This demo showcases the new Claude-like code input system
 * with advanced code analysis, refactoring, and assistance features.
 */

import { createClaudeLikeAssistant } from './claudeLikeAssistant.js';
import { exampleScenarios } from './claudeLikeAssistant.js';

// Mock LLM client for demo purposes
class MockLLMClient {
  async complete(messages: any[], tools: any[]) {
    // Simulate LLM response
    return {
      choices: [{
        message: {
          role: 'assistant',
          content: 'This is a mock response from the enhanced code assistant.',
          tool_calls: []
        }
      }]
    };
  }
}

/**
 * Run a specific demo scenario
 */
async function runDemo(scenarioName: keyof typeof exampleScenarios, description: string) {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`🚀 DEMO: ${description}`);
  console.log('='.repeat(60));

  const llmClient = new MockLLMClient();
  const assistant = createClaudeLikeAssistant(llmClient);

  const request = exampleScenarios[scenarioName];
  
  console.log(`\n📝 User Request:`);
  console.log(request);
  console.log(`\n🤖 Assistant Response:`);
  
  try {
    const response = await assistant.assistWithCode(request);
    console.log(response);
  } catch (error) {
    console.error('❌ Demo failed:', error instanceof Error ? error.message : String(error));
  }
}

/**
 * Run all demo scenarios
 */
async function runAllDemos() {
  console.log('🎯 Claude-like Code Assistant Demo');
  console.log('=====================================');
  console.log('This demo showcases the enhanced code processing capabilities:');
  console.log('• Advanced code analysis and context understanding');
  console.log('• Intelligent debugging assistance');
  console.log('• Refactoring suggestions and improvements');
  console.log('• Performance optimization recommendations');
  console.log('• Code documentation generation');
  console.log('• Test case suggestions');
  console.log('• Architecture review and analysis');

  // Run individual scenarios
  await runDemo('codeReview', 'Code Review and Analysis');
  await runDemo('debugging', 'Debugging Assistance');
  await runDemo('refactoring', 'Code Refactoring');
  await runDemo('optimization', 'Performance Optimization');
  await runDemo('documentation', 'Code Documentation');
  await runDemo('testing', 'Test Generation');
  await runDemo('architecture', 'Architecture Review');

  console.log(`\n${'='.repeat(60)}`);
  console.log('✅ Demo completed!');
  console.log('='.repeat(60));

  // Show available tools
  const llmClient = new MockLLMClient();
  const assistant = createClaudeLikeAssistant(llmClient);
  
  console.log(`\n🛠️ Available Enhanced Tools:`);
  const tools = assistant.getAvailableTools();
  tools.forEach(tool => {
    console.log(`• ${tool.name}: ${tool.description}`);
  });

  console.log(`\n📊 Agent Status:`);
  const status = assistant.getStatus();
  console.log(`• Current State: ${status.state?.currentState || 'active'}`);
  console.log(`• Available Tools: ${tools.length}`);
  console.log(`• Message Count: ${status.state?.messageCount || 0}`);
}

/**
 * Interactive code assistant demo
 */
async function runInteractiveDemo() {
  console.log(`\n🎯 Interactive Claude-like Code Assistant`);
  console.log('========================================');
  console.log('Type your code-related questions or requests.');
  console.log('Type "quit" to exit.\n');

  const llmClient = new MockLLMClient();
  const assistant = createClaudeLikeAssistant(llmClient);

  const sampleRequests = [
    "Please analyze this JavaScript code: ```javascript\nfunction bubbleSort(arr) {\n  for (let i = 0; i < arr.length; i++) {\n    for (let j = 0; j < arr.length - 1; j++) {\n      if (arr[j] > arr[j + 1]) {\n        [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];\n      }\n    }\n  }\n  return arr;\n}```",
    
    "I'm getting this error: 'Cannot read property 'map' of undefined'. Help me debug this code: ```javascript\nconst users = getUsers();\nconst names = users.map(user => user.name);```",
    
    "How can I refactor this long function to be more maintainable? ```javascript\nfunction processOrder(order) { /* 100 lines */ }```",
    
    "This React component is rendering slowly. Can you optimize it? ```javascript\nfunction UserList({ users }) {\n  return (\n    <div>\n      {users.map(user => (\n        <div key={user.id}>\n          <h2>{user.name}</h2>\n          <p>{user.email}</p>\n          <p>{user.phone}</p>\n          <p>{user.address}</p>\n          <p>{user.company}</p>\n        </div>\n      ))}\n    </div>\n  );\n}```",
    
    "Generate JSDoc comments for this TypeScript class: ```typescript\nexport class DataService {\n  async fetchData(url: string): Promise<Data[]> {\n    const response = await fetch(url);\n    return response.json();\n  }\n}```",
    
    "Create unit tests for this utility function: ```javascript\nfunction isValidEmail(email) {\n  return /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email);\n}```"
  ];

  for (let i = 0; i < sampleRequests.length; i++) {
    console.log(`\n--- Sample Request ${i + 1} ---`);
    console.log(sampleRequests[i]);
    console.log('\n🤖 Assistant Response:');
    
    try {
      const response = await assistant.assistWithCode(sampleRequests[i]);
      console.log(response.substring(0, 300) + '...');
      console.log('\n[Response truncated for demo purposes]');
    } catch (error) {
      console.error('❌ Error:', error instanceof Error ? error.message : String(error));
    }
    
    if (i < sampleRequests.length - 1) {
      console.log('\n[Press Enter to continue...]');
      // In a real interactive mode, this would wait for user input
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
}

/**
 * Tool capabilities demonstration
 */
async function demonstrateToolCapabilities() {
  console.log(`\n🔧 Tool Capabilities Demonstration`);
  console.log('====================================');

  const capabilities = {
    'Code Processing': [
      'Multi-language syntax detection and highlighting',
      'Automatic code formatting and beautification',
      'Security vulnerability scanning',
      'Performance complexity analysis',
      'Code quality metrics and scoring'
    ],
    'Project Management': [
      'Multi-file project analysis',
      'Intelligent code completion',
      'Project structure optimization',
      'Dependency analysis and mapping',
      'Architecture pattern recognition'
    ],
    'Code Understanding': [
      'Symbol extraction and relationship mapping',
      'Context-aware code suggestions',
      'Error pattern recognition',
      'Debugging strategy recommendations',
      'Design pattern detection'
    ],
    'Development Assistance': [
      'Automated code refactoring suggestions',
      'Performance optimization recommendations',
      'Documentation generation',
      'Test case creation',
      'Architecture review and scoring'
    ]
  };

  for (const [category, features] of Object.entries(capabilities)) {
    console.log(`\n📋 ${category}:`);
    features.forEach(feature => {
      console.log(`  ✓ ${feature}`);
    });
  }
}

// Main demo execution
async function main() {
  const args = process.argv.slice(2);
  const demoType = args[0] || 'all';

  try {
    switch (demoType) {
      case 'all':
        await runAllDemos();
        break;
      case 'interactive':
        await runInteractiveDemo();
        break;
      case 'capabilities':
        await demonstrateToolCapabilities();
        break;
      case 'review':
        await runDemo('codeReview', 'Code Review');
        break;
      case 'debug':
        await runDemo('debugging', 'Debugging');
        break;
      case 'refactor':
        await runDemo('refactoring', 'Refactoring');
        break;
      case 'optimize':
        await runDemo('optimization', 'Optimization');
        break;
      case 'docs':
        await runDemo('documentation', 'Documentation');
        break;
      case 'test':
        await runDemo('testing', 'Testing');
        break;
      case 'architecture':
        await runDemo('architecture', 'Architecture');
        break;
      default:
        console.log(`Usage: node dist/examples/codeAssistantDemo.js [all|interactive|capabilities|review|debug|refactor|optimize|docs|test|architecture]`);
        console.log(`Examples:`);
        console.log(`  npm run demo:claude-like`);
        console.log(`  npm run demo:claude-like interactive`);
        console.log(`  npm run demo:claude-like review`);
        console.log(`  npm run demo:claude-like debug`);
        break;
    }
  } catch (error) {
    console.error('❌ Demo failed:', error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}

// Export for use in other modules
export {
  runDemo,
  runAllDemos,
  runInteractiveDemo,
  demonstrateToolCapabilities
};

// Run if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}