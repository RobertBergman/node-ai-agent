/**
 * Unified Agent combining FSM, Task Queue, and Tool Execution.
 *
 * This agent provides:
 * - State machine-based flow control
 * - Task queue management for multi-step requests
 * - Tool execution capabilities
 * - Conversation history management
 *
 * SOLID Principles Applied:
 * - SRP: Agent coordinates but delegates to specialized components
 * - DIP: Depends on interfaces (LLMClient, ToolRegistry)
 * - OCP: Easy to extend with new capabilities
 */

import type { LLMClient } from '../core/protocols.js';
import type { ChatCompletionMessageParam } from 'openai/resources/chat/completions.js';
import { AgentStateMachine, type StateContext } from '../state-machine/stateMachine.js';
import { ToolRegistry } from '../tools/toolRegistry.js';
import { ToolExecutor } from '../tools/toolExecutor.js';
import { TaskQueue, TaskBreakdown, Task, TaskStatus, TaskPriority } from '../task-queue/taskQueue.js';
import { ConversationContext } from '../core/context.js';

/**
 * Agent statistics for monitoring
 */
export interface AgentStatistics {
  totalMessages: number;
  totalTasksCreated: number;
  totalTasksCompleted: number;
  totalToolExecutions: number;
  currentQueueSize: number;
  uptime: number;
}

/**
 * Unified Agent that combines FSM, task queue, and tools
 */
export class UnifiedAgent {
  private llmClient: LLMClient;
  private toolRegistry: ToolRegistry;
  private toolExecutor: ToolExecutor;
  private stateMachine: AgentStateMachine;
  private taskQueue: TaskQueue;
  private context: ConversationContext;
  private startTime: number;
  private statistics: AgentStatistics;

  constructor(
    llmClient: LLMClient,
    toolRegistry: ToolRegistry,
    context: ConversationContext
  ) {
    this.llmClient = llmClient;
    this.toolRegistry = toolRegistry;
    this.toolExecutor = new ToolExecutor(toolRegistry);
    this.stateMachine = new AgentStateMachine();
    this.taskQueue = new TaskQueue();
    this.context = context;
    this.startTime = Date.now();
    this.statistics = {
      totalMessages: 0,
      totalTasksCreated: 0,
      totalTasksCompleted: 0,
      totalToolExecutions: 0,
      currentQueueSize: 0,
      uptime: 0,
    };
  }

  /**
   * Process a user message with enhanced work type classification and role-based instructions
   */
  async processMessage(userMessage: string): Promise<string> {
    this.statistics.totalMessages++;

    try {
      // Transition to listening state
      await this.stateMachine.handleEvent('user_input');

      // Extract context from conversation history
      const conversationContext = this.extractConversationContext();
      
      // Break down the request into tasks with work type analysis
      const taskParams = TaskBreakdown.breakdownRequest(userMessage, conversationContext);
      const tasks = this.taskQueue.addTasks(taskParams);
      this.statistics.totalTasksCreated += tasks.length;

      // Log work type analysis for first task
      if (tasks.length > 0 && tasks[0].metadata?.workType) {
        const workType = tasks[0].metadata.workType as string;
        const confidence = tasks[0].metadata.confidence as number;
        const roleDefinition = tasks[0].metadata.roleDefinition as { name?: string } | undefined;
        const roleName = roleDefinition?.name || 'General Assistant';
        console.log(`[UnifiedAgent] Work type: ${workType} (${Math.round(confidence * 100)}% confidence) - Role: ${roleName}`);
      }

      console.log(`[UnifiedAgent] Created ${tasks.length} task(s) from user request`);

      // Add user message to conversation
      this.context.addUserMessage(userMessage);

      // Enter working state - agent starts working through tasks
      await this.stateMachine.handleEvent('process_message');

      // Process the task queue with working state coordination
      const response = await this.processTaskQueue();

      // Add assistant response to conversation
      this.context.addAssistantMessage({ role: 'assistant', content: response });

      // Transition to responding state
      await this.stateMachine.handleEvent('task_completed', {
        hasMoreTasks: false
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

  /**
   * Extract context information from conversation for better work type classification
   */
  private extractConversationContext(): {
    files?: string[];
    projectType?: string;
    previousMessages?: string[];
    language?: string;
  } {
    const messages = this.context.getMessages();
    
    // Extract file mentions from recent messages
    const recentMessages = messages.slice(-5);
    const fileMentions = this.extractFileMentions(recentMessages.map(m => m.content || '').join(' '));
    
    // Try to determine project type
    const projectType = this.inferProjectType(messages);
    
    // Get programming language hints
    const language = this.detectLanguage(messages);

    return {
      files: fileMentions,
      projectType,
      previousMessages: recentMessages.map(m => {
        if (typeof m.content === 'string') return m.content;
        if (Array.isArray(m.content)) return m.content.map(part => 'text' in part ? part.text : '').join(' ');
        return '';
      }),
      language
    };
  }

  /**
   * Extract file mentions from text
   */
  private extractFileMentions(text: string): string[] {
    const filePattern = /\b[\w\-.]+\.(?:ts|js|py|java|cpp|c|cs|php|rb|go|rs|swift|kt|xml|json|yaml|yml|md|txt|html|css|scss|sass|less)\b/gi;
    return Array.from(new Set(text.match(filePattern) || []));
  }

  /**
   * Infer project type from conversation context
   */
  private inferProjectType(messages: any[]): string | undefined {
    const recentText = messages.slice(-10).map(m => m.content || '').join(' ').toLowerCase();
    
    const projectIndicators = {
      'web frontend': ['react', 'vue', 'angular', 'html', 'css', 'javascript', 'frontend'],
      'web backend': ['node', 'express', 'api', 'backend', 'server', 'rest'],
      'mobile': ['react native', 'flutter', 'ios', 'android', 'mobile'],
      'data science': ['pandas', 'numpy', 'matplotlib', 'jupyter', 'machine learning', 'data'],
      'desktop': ['electron', 'desktop', 'qt', 'wxwidgets'],
      'game': ['unity', 'unreal', 'godot', 'game', 'game development']
    };

    for (const [type, indicators] of Object.entries(projectIndicators)) {
      if (indicators.some(indicator => recentText.includes(indicator))) {
        return type;
      }
    }

    return undefined;
  }

  /**
   * Detect programming language from context
   */
  private detectLanguage(messages: any[]): string | undefined {
    const recentText = messages.slice(-10).map(m => m.content || '').join(' ').toLowerCase();
    
    const languagePatterns = {
      'typescript': ['typescript', 'ts', 'interface ', 'type '],
      'javascript': ['javascript', 'js', 'node.js', 'node '],
      'python': ['python', 'py', 'import ', 'def ', 'class '],
      'java': ['java', 'public class', 'public static void'],
      'csharp': ['csharp', 'c#', 'namespace ', 'using '],
      'cpp': ['cpp', 'c++', '#include', 'std::'],
      'go': ['golang', 'go ', 'package ', 'func '],
      'rust': ['rust', 'rustlang', 'fn ', 'let '],
    };

    for (const [language, patterns] of Object.entries(languagePatterns)) {
      if (patterns.some(pattern => recentText.includes(pattern))) {
        return language;
      }
    }

    return undefined;
  }

  /**
   * Process the task queue until all tasks are complete
   */
  private async processTaskQueue(): Promise<string> {
    const results: string[] = [];
    let processedTasks = 0;

    while (this.taskQueue.hasPendingTasks()) {
      const nextTask = this.taskQueue.getNextTask();

      if (!nextTask) {
        // No executable tasks (blocked by dependencies)
        break;
      }

      console.log(`[UnifiedAgent] Processing task: ${nextTask.description}`);

      // Start the task
      this.taskQueue.startTask(nextTask.id);

      try {
        // Process the task with LLM
        const taskResult = await this.processTask(nextTask);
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

    // Generate summary response
    if (results.length === 0) {
      return "I've noted your request and will work on it.";
    } else if (results.length === 1) {
      return results[0];
    } else {
      return this.generateMultiTaskSummary(results);
    }
  }

  /**
   * Process a single task with role-based context
   */
  private async processTask(task: Task): Promise<string> {
    // Signal we're processing this specific task
    await this.stateMachine.handleEvent('processing_task', task);

    console.log(`[UnifiedAgent] Thinking about: ${task.description.substring(0, 60)}...`);

    // Transition to thinking/processing LLM state
    await this.stateMachine.handleEvent('start_thinking');

    // Enhance task context with role-based instructions if available
    const enhancedTaskContent = this.enhanceTaskContent(task);

    // Build a focused message for this specific task
    const taskMessage: ChatCompletionMessageParam = {
      role: 'user',
      content: enhancedTaskContent,
    };

    // Get LLM response for this task
    const response = await this.llmClient.complete(
      [...this.context.getMessages(), taskMessage],
      this.toolRegistry.getOpenAITools()
    );

    // Extract the message from the response
    const message = response.choices[0].message;

    // Check if LLM wants to use tools
    if (message.tool_calls && message.tool_calls.length > 0) {
      console.log(`[UnifiedAgent] Using ${message.tool_calls.length} tool(s) to solve this task`);
      await this.stateMachine.handleEvent('llm_completed', { tool_calls: message.tool_calls });
      return await this.processTaskWithTools(task, message, taskMessage);
    } else {
      console.log(`[UnifiedAgent] Task completed with reasoning`);
      await this.stateMachine.handleEvent('llm_completed', { tool_calls: [] });
      return message.content || 'Task completed';
    }
  }

  /**
   * Enhance task content with role-based instructions and context
   */
  private enhanceTaskContent(task: Task): string {
    let enhancedContent = task.description;

    // Add role-based context if available
    interface RoleDef {
      name?: string;
      title?: string;
      expertise?: string[];
      workingStyle?: string;
      focusAreas?: string[];
      responseFormat?: string;
      systemPrompt?: string;
      qualityCriteria?: string[];
    }

    const roleDefinition = task.metadata?.roleDefinition as RoleDef | undefined;
    const workType = task.metadata?.workType as string | undefined;
    const confidence = task.metadata?.confidence as number | undefined;
    const estimatedTime = task.metadata?.estimatedTime as string | undefined;
    const suggestedApproach = task.metadata?.suggestedApproach as string | undefined;

    if (roleDefinition) {
      enhancedContent = `**Role Context: ${roleDefinition.name || 'Assistant'}, ${roleDefinition.title || 'General Assistant'}**

${enhancedContent}

**Expertise Areas:** ${roleDefinition.expertise?.join(', ') || 'General technical assistance'}
**Working Style:** ${roleDefinition.workingStyle || 'Systematic and thorough'}
**Focus Areas:** ${roleDefinition.focusAreas?.join(', ') || 'Problem solving and technical support'}
**Response Format:** ${roleDefinition.responseFormat || 'Clear and helpful response'}

${roleDefinition.systemPrompt ? `**System Instructions:**\n${roleDefinition.systemPrompt}\n` : ''}`;
    }

    if (workType && confidence) {
      enhancedContent += `\n\n**Work Type Analysis:** ${workType} (${Math.round(confidence * 100)}% confidence)`;
    }

    if (estimatedTime) {
      enhancedContent += `\n**Estimated Time:** ${estimatedTime}`;
    }

    if (suggestedApproach) {
      enhancedContent += `\n**Suggested Approach:** ${suggestedApproach}`;
    }

    // Add quality criteria if available
    if (roleDefinition?.qualityCriteria) {
      enhancedContent += `\n\n**Quality Standards to Apply:**\n${roleDefinition.qualityCriteria.map((criterion: string) => `• ${criterion}`).join('\n')}`;
    }

    return enhancedContent;
  }

  /**
   * Process a task that requires tool execution
   * This implements the iterative thinking loop:
   * LLM -> Tool -> LLM -> Tool -> ... -> Final Answer
   */
  private async processTaskWithTools(
    _task: Task,
    initialResponse: any,
    taskMessage: ChatCompletionMessageParam
  ): Promise<string> {
    // Signal we're using tools
    await this.stateMachine.handleEvent('use_tool');

    // Create temporary message array for tool execution
    const toolMessages: ChatCompletionMessageParam[] = [
      ...this.context.getMessages(),
      taskMessage,
      {
        role: 'assistant',
        content: initialResponse.content,
        tool_calls: initialResponse.tool_calls,
      },
    ];

    // Iteratively execute tools as the LLM requests them
    let currentResponse = initialResponse;
    let iterationCount = 0;
    const maxIterations = 100; // Prevent infinite loops

    while (currentResponse.tool_calls && currentResponse.tool_calls.length > 0) {
      iterationCount++;

      if (iterationCount > maxIterations) {
        console.log(`[UnifiedAgent] Max iterations (${maxIterations}) reached, stopping`);
        break;
      }

      console.log(`[UnifiedAgent] Iteration ${iterationCount}: Executing ${currentResponse.tool_calls.length} tool(s)`);

      // Execute all tool calls from this iteration
      for (const toolCall of currentResponse.tool_calls) {
        console.log(`[UnifiedAgent]   → ${toolCall.function.name}`);
        await this.stateMachine.handleEvent('executing_tool', { tool: toolCall.function.name });

        const result = await this.toolExecutor.execute(toolCall);
        this.statistics.totalToolExecutions++;

        // Add tool result to messages
        toolMessages.push({
          role: 'tool',
          tool_call_id: toolCall.id,
          content: result.content,
        });

        await this.stateMachine.handleEvent('tool_completed');
      }

      // Get next response with tool results
      console.log(`[UnifiedAgent] Thinking about tool results...`);
      await this.stateMachine.handleEvent('continue_conversation');

      const nextResponse = await this.llmClient.complete(
        toolMessages,
        this.toolRegistry.getOpenAITools()
      );

      currentResponse = nextResponse.choices[0].message;

      // Add assistant response to conversation
      toolMessages.push({
        role: 'assistant',
        content: currentResponse.content,
        tool_calls: currentResponse.tool_calls,
      });

      // If no more tool calls, we're done
      if (!currentResponse.tool_calls || currentResponse.tool_calls.length === 0) {
        console.log(`[UnifiedAgent] Reached final answer after ${iterationCount} iteration(s)`);
        break;
      }
    }

    await this.stateMachine.handleEvent('final_response');

    return currentResponse.content || 'Task completed with tools';
  }

  /**
   * Generate a summary for multiple completed tasks
   */
  private generateMultiTaskSummary(results: string[]): string {
    let summary = `I've completed ${results.length} tasks:\n\n`;

    results.forEach((result, index) => {
      summary += `${index + 1}. ${result}\n`;
    });

    return summary.trim();
  }

  /**
   * Get current task queue status
   */
  getTaskQueueStatus() {
    const stats = this.taskQueue.getStatistics();
    const allTasks = this.taskQueue.getAllTasks();

    return {
      statistics: stats,
      pendingTasks: allTasks.filter((t) => t.status === TaskStatus.PENDING),
      inProgressTasks: allTasks.filter((t) => t.status === TaskStatus.IN_PROGRESS),
      completedTasks: allTasks.filter((t) => t.status === TaskStatus.COMPLETED),
      hasWork: this.taskQueue.hasPendingTasks(),
    };
  }

  /**
   * Get specific task details
   */
  getTask(taskId: string): Task | undefined {
    return this.taskQueue.getTask(taskId);
  }

  /**
   * Manually add a task to the queue
   */
  addTask(description: string, priority: TaskPriority = TaskPriority.NORMAL): Task {
    const task = this.taskQueue.addTask({ description, priority });
    this.statistics.totalTasksCreated++;
    return task;
  }

  /**
   * Cancel a specific task
   */
  cancelTask(taskId: string): boolean {
    return this.taskQueue.cancelTask(taskId);
  }

  /**
   * Get current state information
   */
  getStateInfo() {
    const states = this.stateMachine.getStates();
    return {
      currentState: this.stateMachine.getCurrentStateName(),
      agentState: states.agent,
      conversationState: states.conversation,
      systemState: states.system,
      messageCount: this.context.getMessages().length,
    };
  }

  /**
   * Get agent statistics
   */
  getStatistics(): AgentStatistics {
    return {
      ...this.statistics,
      uptime: Date.now() - this.startTime,
      currentQueueSize: this.taskQueue.getStatistics().pending,
    };
  }

  /**
   * Get comprehensive agent status
   */
  getStatus() {
    return {
      state: this.getStateInfo(),
      taskQueue: this.getTaskQueueStatus(),
      statistics: this.getStatistics(),
      availableTools: this.toolRegistry.getAll().map((tool) => tool.name),
    };
  }

  /**
   * Clear completed tasks from the queue
   */
  clearCompletedTasks(): number {
    return this.taskQueue.clearCompleted();
  }

  /**
   * Reset the agent (clear all tasks and conversation)
   */
  async reset(): Promise<void> {
    this.taskQueue.clear();
    this.context = new ConversationContext();
    await this.stateMachine.shutdown();
    this.stateMachine = new AgentStateMachine();
    this.statistics = {
      totalMessages: 0,
      totalTasksCreated: 0,
      totalTasksCompleted: 0,
      totalToolExecutions: 0,
      currentQueueSize: 0,
      uptime: 0,
    };
    this.startTime = Date.now();
  }

  /**
   * Graceful shutdown
   */
  async shutdown(): Promise<void> {
    await this.stateMachine.shutdown();
  }
}
