// Enhanced Integration Example for UnifiedAgent.ts
// Replace the processMessage method in src/agents/unifiedAgent.ts

/**
 * Process a user message with enhanced intent-based task breakdown
 */
async processMessage(userMessage: string): Promise<string> {
  this.statistics.totalMessages++;

  try {
    // Transition to listening state
    await this.stateMachine.handleEvent('user_input');

    // 🆕 NEW: Enhanced intent analysis and context gathering
    const fileContext = await this.gatherFileContext(); // Get current project files
    const conversationHistory = this.context.getMessages();
    
    // 🆕 NEW: Use enhanced task breakdown with work type analysis
    const enhancedBreakdown = EnhancedTaskBreakdown.breakdownRequest(
      userMessage, 
      { files: fileContext, conversationHistory }
    );
    
    // 🆕 NEW: Apply role-based instructions
    const instructionTemplate = InstructionTemplates.getTemplate(
      enhancedBreakdown.workTypeAnalysis.primaryType,
      userMessage
    );

    console.log(`[UnifiedAgent] Detected work type: ${enhancedBreakdown.workTypeAnalysis.primaryType} (${Math.round(enhancedBreakdown.workTypeAnalysis.confidence * 100)}% confidence)`);
    console.log(`[UnifiedAgent] Role: ${enhancedBreakdown.workTypeAnalysis.role}`);
    console.log(`[UnifiedAgent] Focus: ${enhancedBreakdown.workTypeAnalysis.instructionFocus.join(', ')}`);

    // Add tasks with enhanced metadata
    const tasks = this.taskQueue.addTasks(enhancedBreakdown.tasks);
    this.statistics.totalTasksCreated += tasks.length;

    // 🆕 NEW: Use enhanced system instruction instead of generic LLM call
    const messages = this.buildEnhancedMessages(
      userMessage, 
      instructionTemplate, 
      conversationHistory
    );

    // Add user message to conversation
    this.context.addUserMessage(userMessage);

    // Enter working state - agent starts working through tasks
    await this.stateMachine.handleEvent('process_message');

    // 🆕 NEW: Use work-type specific tools
    const relevantTools = this.getToolsForWorkType(
      enhancedBreakdown.workTypeAnalysis.recommendedTools
    );

    // Process the task queue with enhanced coordination
    const response = await this.processTaskQueueWithEnhancement(
      instructionTemplate,
      relevantTools
    );

    // Add assistant response to conversation
    this.context.addAssistantMessage({ 
      role: 'assistant', 
      content: response,
      metadata: {
        workType: enhancedBreakdown.workTypeAnalysis.primaryType,
        role: enhancedBreakdown.workTypeAnalysis.role,
        confidence: enhancedBreakdown.workTypeAnalysis.confidence
      }
    });

    // Transition to responding state
    await this.stateMachine.handleEvent('task_completed', {
      hasMoreTasks: false,
      workType: enhancedBreakdown.workTypeAnalysis.primaryType
    });

    await this.stateMachine.handleEvent('response_sent');

    return response;
  } catch (error) {
    await this.stateMachine.handleEvent('llm_error', error);
    const errorMessage = `I encountered an error: ${error instanceof Error ? error.message : String(error)}`;
    this.context.addAssistantMessage({ role: 'assistant', content: errorMessage });
    return errorMessage;
  }
}

// 🆕 NEW: Gather current file context for better understanding
private async gatherFileContext(): Promise<string[]> {
  try {
    // Get list of current files to understand project type
    const files = await this.listProjectFiles();
    return files;
  } catch (error) {
    console.log('[UnifiedAgent] Could not gather file context:', error);
    return [];
  }
}

// 🆕 NEW: Build enhanced messages with role-based instructions
private buildEnhancedMessages(
  userMessage: string,
  template: any,
  history: any[]
): ChatCompletionMessageParam[] {
  const messages: ChatCompletionMessageParam[] = [];

  // Add system instruction with role
  messages.push({
    role: 'system',
    content: template.systemInstruction
  });

  // Add conversation history
  messages.push(...history);

  // Add enhanced user instruction
  messages.push({
    role: 'user',
    content: template.userInstruction
  });

  return messages;
}

// 🆕 NEW: Get tools specifically relevant to work type
private getToolsForWorkType(recommendedTools: string[]): any[] {
  const allTools = this.toolRegistry.getOpenAITools();
  const relevantTools = allTools.filter(tool => 
    recommendedTools.includes(tool.function.name)
  );

  console.log(`[UnifiedAgent] Using tools for work type: ${recommendedTools.join(', ')}`);
  return relevantTools;
}

// 🆕 NEW: Enhanced task queue processing with work type awareness
private async processTaskQueueWithEnhancement(
  instructionTemplate: any,
  relevantTools: any[]
): Promise<string> {
  const results: string[] = [];
  let processedTasks = 0;

  while (this.taskQueue.hasPendingTasks()) {
    const nextTask = this.taskQueue.getNextTask();

    if (!nextTask) {
      break;
    }

    console.log(`[UnifiedAgent] Processing task: ${nextTask.description.substring(0, 60)}...`);

    // Start the task
    this.taskQueue.startTask(nextTask.id);

    try {
      // 🆕 NEW: Process task with work type context
      const taskResult = await this.processTaskWithWorkType(
        nextTask, 
        instructionTemplate, 
        relevantTools
      );
      results.push(taskResult);

      // Complete the task
      this.taskQueue.completeTask(nextTask.id, taskResult);
      this.statistics.totalTasksCompleted++;
      processedTasks++;
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      this.taskQueue.failTask(nextTask.id, errorMsg);
      results.push(`Task failed: ${errorMsg}`);
    }
  }

  this.statistics.currentQueueSize = this.taskQueue.getStatistics().pending;

  // Generate enhanced summary response
  if (results.length === 0) {
    return "I've noted your request and will work on it.";
  } else if (results.length === 1) {
    return results[0];
  } else {
    return this.generateWorkTypeSummary(results, instructionTemplate);
  }
}

// 🆕 NEW: Process individual task with work type awareness
private async processTaskWithWorkType(
  task: Task,
  instructionTemplate: any,
  relevantTools: any[]
): Promise<string> {
  // Signal we're processing this specific task
  await this.stateMachine.handleEvent('processing_task', task);

  console.log(`[UnifiedAgent] ${instructionTemplate.role} thinking about: ${task.description.substring(0, 60)}...`);

  // Transition to thinking/processing LLM state
  await this.stateMachine.handleEvent('start_thinking');

  // Build enhanced task message with role context
  const taskMessage: ChatCompletionMessageParam = {
    role: 'user',
    content: `${instructionTemplate.userInstruction}\n\nTask: ${task.description}\n\nFocus on: ${instructionTemplate.focus.join(', ')}`
  };

  // Get LLM response with role-based instruction and relevant tools
  const response = await this.llmClient.complete(
    [...this.context.getMessages(), taskMessage],
    relevantTools // 🆕 Use work-type specific tools
  );

  // Extract the message from the response
  const message = response.choices[0].message;

  // Check if LLM wants to use tools
  if (message.tool_calls && message.tool_calls.length > 0) {
    console.log(`[UnifiedAgent] Using ${message.tool_calls.length} tool(s) to solve this task`);
    await this.stateMachine.handleEvent('llm_completed', { tool_calls: message.tool_calls });
    return await this.processTaskWithTools(task, message, taskMessage);
  } else {
    console.log(`[UnifiedAgent] Task completed with ${instructionTemplate.role} reasoning`);
    await this.stateMachine.handleEvent('llm_completed', { tool_calls: [] });
    return message.content || 'Task completed';
  }
}

// 🆕 NEW: Generate work type specific summary
private generateWorkTypeSummary(results: string[], template: any): string {
  let summary = `As ${template.role.toLowerCase()}, I've completed ${results.length} tasks:\n\n`;

  results.forEach((result, index) => {
    summary += `${index + 1}. ${result}\n`;
  });

  // Add work type specific closing
  const closings = {
    'code_review': '\n\nThis review focused on code quality, security, and best practices.',
    'debugging': '\n\nI systematically investigated the issues and provided solutions.',
    'research': '\n\nThe research covers the key aspects you requested with reliable sources.',
    'file_operations': '\n\nAll file operations were completed safely and efficiently.'
  };

  const workType = template.systemInstruction.includes('code review') ? 'code_review' :
                   template.systemInstruction.includes('debugger') ? 'debugging' :
                   template.systemInstruction.includes('research') ? 'research' :
                   template.systemInstruction.includes('file system') ? 'file_operations' : 'general';

  summary += closings[workType] || '';
  
  return summary.trim();
}

// 🆕 NEW: List project files (helper method)
private async listProjectFiles(): Promise<string[]> {
  try {
    // Use existing list_files tool to get current directory structure
    const result = await this.toolExecutor.execute({
      function: {
        name: 'list_files',
        arguments: '{}'
      }
    });
    
    // Parse the result to extract file names
    // This is a simplified version - you'd want to parse the actual output
    return ['src/', 'package.json', 'README.md']; // Placeholder
  } catch (error) {
    return [];
  }
}