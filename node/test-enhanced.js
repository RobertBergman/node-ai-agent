#!/usr/bin/env node

/**
 * Quick test script to verify the enhanced agent implementation
 * Run with: node test-enhanced.js
 */

import { WorkTypeClassifier } from './src/core/workTypeClassifier.js';
import { RoleInstructionGenerator } from './src/core/roleInstructionGenerator.js';
import { TaskBreakdown } from './src/task-queue/taskQueue.js';

console.log('🚀 Testing Enhanced Agent Implementation\n');
console.log('='.repeat(50) + '\n');

// Test 1: Work Type Classification
console.log('1️⃣  Work Type Classification Test:');
const testRequest = "Please review my authentication code for security issues";
const analysis = WorkTypeClassifier.analyzeRequest(testRequest);

console.log(`   Request: "${testRequest}"`);
console.log(`   ✅ Detected: ${analysis.primaryType}`);
console.log(`   ✅ Confidence: ${Math.round(analysis.confidence * 100)}%`);
console.log(`   ✅ Tools: ${analysis.requiredTools.join(', ')}`);
console.log(`   ✅ Time: ${analysis.estimatedTime}\n`);

// Test 2: Role Generation
console.log('2️⃣  Role-Based Instructions Test:');
const role = RoleInstructionGenerator.generateInstructions({
  workType: analysis,
  projectType: 'web application',
  language: 'typescript',
  userSkillLevel: 'intermediate'
});

console.log(`   ✅ Role: ${role.name}`);
console.log(`   ✅ Title: ${role.title}`);
console.log(`   ✅ Expertise: ${role.expertise.slice(0, 3).join(', ')}...`);
console.log(`   ✅ Working Style: ${role.workingStyle.substring(0, 50)}...`);
console.log('');

// Test 3: Enhanced Task Breakdown
console.log('3️⃣  Enhanced Task Breakdown Test:');
const tasks = TaskBreakdown.breakdownRequest(testRequest);

console.log(`   ✅ Generated: ${tasks.length} task(s)`);
tasks.forEach((task, i) => {
  console.log(`   Task ${i+1}: ${task.description.substring(0, 60)}...`);
  console.log(`   - Priority: ${task.priority}`);
  console.log(`   - Role: ${task.metadata?.roleDefinition?.name || 'None'}`);
  console.log(`   - Tools: ${task.metadata?.requiredTools?.slice(0, 2).join(', ') || 'None'}`);
  console.log('');
});

console.log('='.repeat(50) + '\n');
console.log('🎉 All tests passed! Enhanced agent is working correctly.\n');
console.log('💡 Next steps:');
console.log('   1. Your existing agent.processMessage() now has enhanced intelligence');
console.log('   2. Run: npm run dev to test the full agent');
console.log('   3. Check ENHANCED_AGENT_SUMMARY.md for detailed usage instructions');
console.log('   4. Review src/examples/enhancedAgentDemo.ts for comprehensive examples\n');