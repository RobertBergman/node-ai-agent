#!/usr/bin/env node

/**
 * Quick Test Script for PerplexitySearchTool
 * 
 * This script demonstrates the simplest way to use the new PerplexitySearchTool
 * with direct OpenAI TypeScript library integration.
 */

import 'dotenv/config';
import { PerplexitySearchTool } from './tools.js';

async function testPerplexityTool() {
  console.log('🚀 Testing PerplexitySearchTool\n');

  // Check API key
  if (!process.env.OPENROUTER_API_KEY) {
    console.error('❌ Error: OPENROUTER_API_KEY not found in environment variables');
    console.log('Please set your OpenRouter API key in the .env file');
    process.exit(1);
  }

  // Create the tool instance
  const searchTool = new PerplexitySearchTool();

  console.log(`Tool Name: ${searchTool.name}`);
  console.log(`Description: ${searchTool.description}`);
  console.log(`Parameters:`, JSON.stringify(searchTool.parameters, null, 2));
  console.log('\n' + '='.repeat(60) + '\n');

  // Test query
  const testQuery = 'What are the latest developments in quantum computing?';

  console.log(`🔍 Searching for: "${testQuery}"\n`);
  console.log('⏳ Please wait...\n');

  try {
    const result = await searchTool.execute({
      query: testQuery,
      system_prompt: 'You are a helpful research assistant. Provide accurate, up-to-date information.',
      temperature: 0.2,
      max_tokens: 800,
    });

    console.log('✅ Search completed!\n');
    console.log(result);
    console.log('\n' + '='.repeat(60));
    console.log('🎉 PerplexitySearchTool test completed successfully!');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  }
}

// Run the test
testPerplexityTool();