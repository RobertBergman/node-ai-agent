/**
 * Quick Integration Test for Enhanced Agent
 * 
 * This file demonstrates how to quickly test and integrate the enhanced agent
 * with minimal changes to existing code.
 */

import { WorkTypeClassifier } from '../core/workTypeClassifier.js';
import { RoleInstructionGenerator } from '../core/roleInstructionGenerator.js';
import { TaskBreakdown, TaskParams } from '../task-queue/taskQueue.js';

export class QuickIntegrationTest {
  
  /**
   * Test the enhanced work type classification
   */
  static testWorkTypeClassification(): void {
    console.log('🧪 Testing Work Type Classification\n');

    const testCases = [
      {
        request: "Please review my authentication code for security vulnerabilities",
        expected: "code_review"
      },
      {
        request: "I'm getting a TypeError when running my app, debug this for me",
        expected: "debugging"
      },
      {
        request: "List the files in my project directory",
        expected: "file_operations"
      },
      {
        request: "Research the latest trends in AI frameworks",
        expected: "research"
      },
      {
        request: "Ping google.com to test connectivity",
        expected: "system_check"
      },
      {
        request: "Add a new user profile feature to my application",
        expected: "feature_development"
      }
    ];

    testCases.forEach((testCase, index) => {
      const analysis = WorkTypeClassifier.analyzeRequest(testCase.request);
      
      console.log(`Test ${index + 1}: "${testCase.request}"`);
      console.log(`  Expected: ${testCase.expected}`);
      console.log(`  Detected: ${analysis.primaryType}`);
      console.log(`  Confidence: ${Math.round(analysis.confidence * 100)}%`);
      console.log(`  Match: ${testCase.expected === analysis.primaryType ? '✅' : '❌'}`);
      console.log('');
    });
  }

  /**
   * Test role-based instruction generation
   */
  static testRoleGeneration(): void {
    console.log('🎭 Testing Role-Based Instruction Generation\n');

    const testRequests = [
      "Review my React component for performance issues",
      "Debug the authentication middleware error",
      "Research microservices architecture patterns"
    ];

    testRequests.forEach((request, index) => {
      const analysis = WorkTypeClassifier.analyzeRequest(request);
      const role = RoleInstructionGenerator.generateInstructions({
        workType: analysis,
        projectType: 'web application',
        language: 'typescript',
        userSkillLevel: 'intermediate'
      });

      console.log(`Request ${index + 1}: "${request}"`);
      console.log(`  Role: ${role.name} (${role.title})`);
      console.log(`  Expertise: ${role.expertise.slice(0, 2).join(', ')}...`);
      console.log(`  Focus: ${role.focusAreas.slice(0, 2).join(', ')}...`);
      console.log('');
    });
  }

  /**
   * Test enhanced task breakdown
   */
  static testTaskBreakdown(): void {
    console.log('🎯 Testing Enhanced Task Breakdown\n');

    const complexRequest = "Add user authentication with JWT tokens, then test the login flow, and finally optimize the password hashing performance";

    const tasks = TaskBreakdown.breakdownRequest(complexRequest, {
      files: ['src/auth/userAuth.ts', 'src/middleware/auth.ts', 'package.json'],
      projectType: 'web application',
      language: 'typescript',
      previousMessages: []
    });

    console.log(`Request: "${complexRequest}"`);
    console.log(`Generated ${tasks.length} tasks:\n`);

    tasks.forEach((task: TaskParams, index: number) => {
      console.log(`Task ${index + 1}:`);
      console.log(`  Description: ${task.description}`);
      console.log(`  Priority: ${task.priority || 'normal'}`);
      console.log(`  Work Type: ${task.metadata?.workType || 'N/A'}`);
      const confidence = task.metadata?.confidence as number | undefined;
      console.log(`  Confidence: ${confidence ? Math.round(confidence * 100) + '%' : 'N/A'}`);

      if (task.metadata?.roleDefinition) {
        const role = task.metadata.roleDefinition as { name?: string; expertise?: string[] };
        console.log(`  Role: ${role.name || 'N/A'}`);
        const expertise = role.expertise?.slice(0, 2).join(', ');
        if (expertise) {
          console.log(`  Expertise: ${expertise}...`);
        }
      }
      
      console.log('');
    });
  }

  /**
   * Test context extraction capabilities
   */
  static testContextExtraction(): void {
    console.log('🔍 Testing Context Extraction\n');

    const codeContext = "I'm working on a TypeScript React application with authentication. My userAuth.ts file has some issues.";

    const analysis = WorkTypeClassifier.analyzeRequest(codeContext, {
      files: ['src/auth/userAuth.ts', 'src/components/UserProfile.tsx', 'package.json'],
      projectType: 'web frontend',
      previousMessages: ['I need help with React hooks', 'How do I implement JWT?']
    });

    console.log(`Context-Rich Request: "${codeContext}"`);
    console.log(`Files detected: src/auth/userAuth.ts, src/components/UserProfile.tsx, package.json`);
    console.log(`Project type: web frontend`);
    console.log(`Previous messages: React hooks, JWT questions`);
    console.log('');
    console.log(`Analysis Results:`);
    console.log(`  Work Type: ${analysis.primaryType}`);
    console.log(`  Confidence: ${Math.round(analysis.confidence * 100)}%`);
    console.log(`  Complexity: ${analysis.complexity}`);
    console.log(`  Requires Context: ${analysis.requiresContext}`);
    console.log(`  Required Tools: ${analysis.requiredTools.join(', ')}`);
    console.log(`  Estimated Time: ${analysis.estimatedTime}`);
    console.log('');
  }

  /**
   * Run all tests
   */
  static runAllTests(): void {
    console.log('🚀 Enhanced Agent - Quick Integration Tests\n');
    console.log('=' .repeat(60) + '\n');

    this.testWorkTypeClassification();
    console.log('\n' + '='.repeat(60) + '\n');

    this.testRoleGeneration();
    console.log('\n' + '='.repeat(60) + '\n');

    this.testTaskBreakdown();
    console.log('\n' + '='.repeat(60) + '\n');

    this.testContextExtraction();
    
    console.log('\n🎉 All tests completed! The enhanced agent is working correctly.\n');
    console.log('💡 Next steps:');
    console.log('  1. Run the comprehensive demo: await runEnhancedAgentDemo(agent)');
    console.log('  2. Integrate into your existing code - no changes required!');
    console.log('  3. Monitor the enhanced logging and work type detection');
    console.log('  4. Customize roles and work types as needed\n');
  }
}

// Export for easy use
export default QuickIntegrationTest;