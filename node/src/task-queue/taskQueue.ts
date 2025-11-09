/**
 * Task Queue System for managing user requests and sub-tasks.
 *
 * SOLID Principles:
 * - SRP: Each class has one responsibility
 * - OCP: Easy to extend with new task types
 * - LSP: All task types are substitutable
 * - ISP: Clean, focused interfaces
 * - DIP: Depends on abstractions, not concretions
 */

import { WorkTypeClassifier, type WorkTypeAnalysis } from '../core/workTypeClassifier.js';
import { RoleInstructionGenerator, type InstructionContext } from '../core/roleInstructionGenerator.js';

/**
 * Task priority levels
 */
export enum TaskPriority {
  LOW = 0,
  NORMAL = 1,
  HIGH = 2,
  URGENT = 3,
}

/**
 * Task status
 */
export enum TaskStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  FAILED = 'failed',
  BLOCKED = 'blocked',
  CANCELLED = 'cancelled',
}

/**
 * Task interface - defines what a task must have
 */
export interface Task {
  readonly id: string;
  readonly description: string;
  priority: TaskPriority;
  status: TaskStatus;
  createdAt: number;
  startedAt?: number;
  completedAt?: number;
  parentTaskId?: string;
  dependencies: string[];
  metadata: Record<string, unknown>;
  result?: string;
  error?: string;
}

/**
 * Task creation parameters
 */
export interface TaskParams {
  description: string;
  priority?: TaskPriority;
  parentTaskId?: string;
  dependencies?: string[];
  metadata?: Record<string, unknown>;
}

/**
 * SRP: Handles ONLY task queue management
 */
export class TaskQueue {
  private tasks: Map<string, Task> = new Map();
  private taskCounter = 0;

  /**
   * Add a new task to the queue
   */
  addTask(params: TaskParams): Task {
    const task: Task = {
      id: this.generateTaskId(),
      description: params.description,
      priority: params.priority ?? TaskPriority.NORMAL,
      status: TaskStatus.PENDING,
      createdAt: Date.now(),
      parentTaskId: params.parentTaskId,
      dependencies: params.dependencies ?? [],
      metadata: params.metadata ?? {},
    };

    this.tasks.set(task.id, task);
    return task;
  }

  /**
   * Add multiple tasks at once
   */
  addTasks(taskParams: TaskParams[]): Task[] {
    return taskParams.map((params) => this.addTask(params));
  }

  /**
   * Get the next task that can be executed
   */
  getNextTask(): Task | null {
    // Find pending tasks with no unmet dependencies
    const pendingTasks = Array.from(this.tasks.values())
      .filter((task) => task.status === TaskStatus.PENDING)
      .filter((task) => this.areDependenciesMet(task));

    if (pendingTasks.length === 0) {
      return null;
    }

    // Sort by priority (highest first), then by creation time (oldest first)
    pendingTasks.sort((a, b) => {
      if (a.priority !== b.priority) {
        return b.priority - a.priority;
      }
      return a.createdAt - b.createdAt;
    });

    return pendingTasks[0];
  }

  /**
   * Mark a task as in progress
   */
  startTask(taskId: string): boolean {
    const task = this.tasks.get(taskId);
    if (!task || task.status !== TaskStatus.PENDING) {
      return false;
    }

    task.status = TaskStatus.IN_PROGRESS;
    task.startedAt = Date.now();
    return true;
  }

  /**
   * Mark a task as completed
   */
  completeTask(taskId: string, result?: string): boolean {
    const task = this.tasks.get(taskId);
    if (!task || task.status !== TaskStatus.IN_PROGRESS) {
      return false;
    }

    task.status = TaskStatus.COMPLETED;
    task.completedAt = Date.now();
    task.result = result;
    return true;
  }

  /**
   * Mark a task as failed
   */
  failTask(taskId: string, error: string): boolean {
    const task = this.tasks.get(taskId);
    if (!task) {
      return false;
    }

    task.status = TaskStatus.FAILED;
    task.completedAt = Date.now();
    task.error = error;
    return true;
  }

  /**
   * Cancel a task
   */
  cancelTask(taskId: string): boolean {
    const task = this.tasks.get(taskId);
    if (!task || task.status === TaskStatus.COMPLETED) {
      return false;
    }

    task.status = TaskStatus.CANCELLED;
    task.completedAt = Date.now();
    return true;
  }

  /**
   * Get a specific task by ID
   */
  getTask(taskId: string): Task | undefined {
    return this.tasks.get(taskId);
  }

  /**
   * Get all tasks
   */
  getAllTasks(): Task[] {
    return Array.from(this.tasks.values());
  }

  /**
   * Get tasks by status
   */
  getTasksByStatus(status: TaskStatus): Task[] {
    return Array.from(this.tasks.values()).filter((task) => task.status === status);
  }

  /**
   * Get subtasks of a parent task
   */
  getSubtasks(parentTaskId: string): Task[] {
    return Array.from(this.tasks.values()).filter(
      (task) => task.parentTaskId === parentTaskId
    );
  }

  /**
   * Check if all dependencies for a task are met
   */
  private areDependenciesMet(task: Task): boolean {
    if (task.dependencies.length === 0) {
      return true;
    }

    return task.dependencies.every((depId) => {
      const depTask = this.tasks.get(depId);
      return depTask?.status === TaskStatus.COMPLETED;
    });
  }

  /**
   * Generate a unique task ID
   */
  private generateTaskId(): string {
    return `task_${++this.taskCounter}_${Date.now()}`;
  }

  /**
   * Get queue statistics
   */
  getStatistics() {
    const allTasks = Array.from(this.tasks.values());
    return {
      total: allTasks.length,
      pending: allTasks.filter((t) => t.status === TaskStatus.PENDING).length,
      inProgress: allTasks.filter((t) => t.status === TaskStatus.IN_PROGRESS).length,
      completed: allTasks.filter((t) => t.status === TaskStatus.COMPLETED).length,
      failed: allTasks.filter((t) => t.status === TaskStatus.FAILED).length,
      blocked: allTasks.filter((t) => t.status === TaskStatus.BLOCKED).length,
      cancelled: allTasks.filter((t) => t.status === TaskStatus.CANCELLED).length,
    };
  }

  /**
   * Clear all completed tasks
   */
  clearCompleted(): number {
    const completedTasks = Array.from(this.tasks.values()).filter(
      (task) => task.status === TaskStatus.COMPLETED
    );

    completedTasks.forEach((task) => this.tasks.delete(task.id));
    return completedTasks.length;
  }

  /**
   * Clear all tasks
   */
  clear(): void {
    this.tasks.clear();
    this.taskCounter = 0;
  }

  /**
   * Check if queue is empty
   */
  isEmpty(): boolean {
    return this.tasks.size === 0;
  }

  /**
   * Check if there are any pending tasks
   */
  hasPendingTasks(): boolean {
    return this.getTasksByStatus(TaskStatus.PENDING).length > 0;
  }
}

/**
 * SRP: Handles task breakdown from user requests with intelligent work type detection
 * and role-based instruction generation
 */
export class TaskBreakdown {
  
  /**
   * Enhanced task breakdown with sophisticated work type analysis
   */
  static breakdownRequest(
    userRequest: string, 
    context?: { 
      files?: string[]; 
      projectType?: string;
      previousMessages?: string[];
      language?: string;
    }
  ): TaskParams[] {
    const tasks: TaskParams[] = [];

    // 1. Use sophisticated work type classification
    const workTypeAnalysis = WorkTypeClassifier.analyzeRequest(userRequest, context);
    
    // 2. Generate role-based instructions for better LLM responses
    const instructionContext: InstructionContext = {
      workType: workTypeAnalysis,
      projectType: context?.projectType,
      language: context?.language,
      userSkillLevel: this.determineUserSkillLevel(context?.previousMessages || [])
    };
    
    const roleDefinition = RoleInstructionGenerator.generateInstructions(instructionContext);
    
    // 3. Generate context-aware tasks based on analysis
    if (workTypeAnalysis.complexity === 'multi_phase' || workTypeAnalysis.complexity === 'complex') {
      const steps = this.extractIntelligentSteps(userRequest, workTypeAnalysis);
      
      steps.forEach((step, index) => {
        tasks.push({
          description: step.description,
          priority: step.priority,
          dependencies: index > 0 ? [`task_${index - 1}`] : [],
          metadata: { 
            stepIndex: index,
            workType: workTypeAnalysis.primaryType,
            confidence: workTypeAnalysis.confidence,
            requiredTools: step.requiredTools,
            roleDefinition: {
              id: roleDefinition.id,
              name: roleDefinition.name,
              title: roleDefinition.title,
              systemPrompt: roleDefinition.systemPrompt,
              expertise: roleDefinition.expertise
            },
            instructionContext: instructionContext
          },
        });
      });
    } else {
      // Check if request contains simple patterns that suggest multiple steps
      const potentialSteps = this.extractSteps(userRequest);

      if (potentialSteps.length > 1) {
        // Multiple steps detected, create tasks for each
        potentialSteps.forEach((step, index) => {
          tasks.push({
            description: step,
            priority: index === 0 ? TaskPriority.HIGH : TaskPriority.NORMAL,
            dependencies: index > 0 ? [`task_${index - 1}`] : [],
            metadata: {
              stepIndex: index,
              workType: workTypeAnalysis.primaryType,
              confidence: workTypeAnalysis.confidence,
              requiredTools: workTypeAnalysis.requiredTools,
              roleDefinition: {
                id: roleDefinition.id,
                name: roleDefinition.name,
                title: roleDefinition.title,
                systemPrompt: roleDefinition.systemPrompt,
                expertise: roleDefinition.expertise
              },
              instructionContext: instructionContext
            },
          });
        });
      } else {
        // Single task with enhanced metadata and role context
        tasks.push({
          description: userRequest,
          priority: this.determinePriority(userRequest.toLowerCase()),
          metadata: {
            type: 'single',
            workType: workTypeAnalysis.primaryType,
            confidence: workTypeAnalysis.confidence,
            requiresContext: workTypeAnalysis.requiresContext,
            requiredTools: workTypeAnalysis.requiredTools,
            estimatedTime: workTypeAnalysis.estimatedTime,
            suggestedApproach: workTypeAnalysis.suggestedApproach,
            roleDefinition: {
              id: roleDefinition.id,
              name: roleDefinition.name,
              title: roleDefinition.title,
              systemPrompt: roleDefinition.systemPrompt,
              expertise: roleDefinition.expertise,
              personality: roleDefinition.personality,
              workingStyle: roleDefinition.workingStyle,
              focusAreas: roleDefinition.focusAreas,
              responseFormat: roleDefinition.responseFormat,
              qualityCriteria: roleDefinition.qualityCriteria
            },
            instructionContext: instructionContext
          },
        });
      }
    }

    return tasks;
  }

  /**
   * Determine user skill level from conversation context
   */
  private static determineUserSkillLevel(previousMessages: string[]): 'beginner' | 'intermediate' | 'advanced' {
    if (previousMessages.length === 0) {
      return 'intermediate'; // Default assumption
    }

    // Simple heuristic based on language complexity and technical terms
    const recentMessages = previousMessages.slice(-3).join(' ').toLowerCase();
    
    const advancedIndicators = [
      'architecture', 'design pattern', 'optimization', 'scalability',
      'microservices', 'refactor', 'performance', 'algorithm'
    ];
    
    const beginnerIndicators = [
      'how to', 'what is', 'beginner', 'new to', 'learning',
      'simple', 'basic', 'help me', 'explain'
    ];

    const advancedScore = advancedIndicators.filter(indicator => recentMessages.includes(indicator)).length;
    const beginnerScore = beginnerIndicators.filter(indicator => recentMessages.includes(indicator)).length;

    if (advancedScore >= 2) {
      return 'advanced';
    } else if (beginnerScore >= 2) {
      return 'beginner';
    } else {
      return 'intermediate';
    }
  }

  /**
   * Extract intelligent steps based on work type and complexity
   */
  private static extractIntelligentSteps(
    request: string, 
    workTypeAnalysis: WorkTypeAnalysis
  ): Array<{
    description: string;
    priority: TaskPriority;
    requiredTools: string[];
  }> {
    const steps: Array<{
      description: string;
      priority: TaskPriority;
      requiredTools: string[];
    }> = [];

    // Use work type specific step extraction
    switch (workTypeAnalysis.primaryType) {
      case 'code_review':
        steps.push(...this.extractCodeReviewSteps(request, workTypeAnalysis));
        break;
      
      case 'debugging':
        steps.push(...this.extractDebuggingSteps(request, workTypeAnalysis));
        break;
      
      case 'feature_development':
        steps.push(...this.extractFeatureDevelopmentSteps(request, workTypeAnalysis));
        break;
      
      case 'architecture':
        steps.push(...this.extractArchitectureSteps(request, workTypeAnalysis));
        break;
      
      case 'research':
        steps.push(...this.extractResearchSteps(request, workTypeAnalysis));
        break;
      
      default:
        steps.push(...this.extractGenericSteps(request, workTypeAnalysis));
    }

    return steps;
  }

  /**
   * Extract code review specific steps
   */
  private static extractCodeReviewSteps(
    request: string, 
    workTypeAnalysis: WorkTypeAnalysis
  ): Array<{ description: string; priority: TaskPriority; requiredTools: string[] }> {
    const steps = [];
    
    // Check for specific file mentions
    const filePattern = /(?:read|analyze|review)\s+(?:the\s+)?([^\s,.]+\.(?:ts|js|py|java|cpp|c))/i;
    const match = request.match(filePattern);
    
    if (match) {
      steps.push({
        description: `Read and analyze code in ${match[1]}`,
        priority: TaskPriority.HIGH,
        requiredTools: ['read_file', 'list_files']
      });
      
      steps.push({
        description: 'Perform comprehensive code review focusing on quality, security, and best practices',
        priority: TaskPriority.HIGH,
        requiredTools: []
      });
    } else {
      steps.push({
        description: 'List and identify code files for review',
        priority: TaskPriority.NORMAL,
        requiredTools: ['list_files']
      });
      
      steps.push({
        description: 'Select files for detailed code review',
        priority: TaskPriority.NORMAL,
        requiredTools: []
      });
      
      steps.push({
        description: 'Perform comprehensive code review',
        priority: TaskPriority.HIGH,
        requiredTools: ['read_file']
      });
    }

    return steps;
  }

  /**
   * Extract debugging specific steps
   */
  private static extractDebuggingSteps(
    request: string, 
    workTypeAnalysis: WorkTypeAnalysis
  ): Array<{ description: string; priority: TaskPriority; requiredTools: string[] }> {
    const steps = [];
    
    // Look for error mentions
    const errorPattern = /(?:error|issue|problem|bug|broken|not working)/i;
    if (errorPattern.test(request)) {
      steps.push({
        description: 'Identify and analyze the specific error or issue',
        priority: TaskPriority.URGENT,
        requiredTools: ['read_file', 'ping']
      });
      
      steps.push({
        description: 'Investigate root cause through systematic analysis',
        priority: TaskPriority.HIGH,
        requiredTools: ['read_file', 'search']
      });
      
      steps.push({
        description: 'Propose and validate solutions',
        priority: TaskPriority.HIGH,
        requiredTools: ['edit_file']
      });
    } else {
      steps.push({
        description: 'Gather information about the debugging scenario',
        priority: TaskPriority.NORMAL,
        requiredTools: ['ping', 'list_files']
      });
      
      steps.push({
        description: 'Perform systematic debugging analysis',
        priority: TaskPriority.NORMAL,
        requiredTools: ['read_file']
      });
    }

    return steps;
  }

  /**
   * Extract feature development specific steps
   */
  private static extractFeatureDevelopmentSteps(
    request: string, 
    workTypeAnalysis: WorkTypeAnalysis
  ): Array<{ description: string; priority: TaskPriority; requiredTools: string[] }> {
    return [
      {
        description: 'Analyze current codebase structure and requirements',
        priority: TaskPriority.HIGH,
        requiredTools: ['list_files', 'read_file']
      },
      {
        description: 'Design the feature implementation approach',
        priority: TaskPriority.HIGH,
        requiredTools: []
      },
      {
        description: 'Implement the feature with proper testing',
        priority: TaskPriority.NORMAL,
        requiredTools: ['write_file', 'edit_file', 'read_file']
      },
      {
        description: 'Validate the implementation and ensure quality',
        priority: TaskPriority.NORMAL,
        requiredTools: ['read_file']
      }
    ];
  }

  /**
   * Extract architecture specific steps
   */
  private static extractArchitectureSteps(
    request: string, 
    workTypeAnalysis: WorkTypeAnalysis
  ): Array<{ description: string; priority: TaskPriority; requiredTools: string[] }> {
    return [
      {
        description: 'Analyze current system architecture and design patterns',
        priority: TaskPriority.HIGH,
        requiredTools: ['list_files', 'read_file']
      },
      {
        description: 'Identify architectural strengths and improvement opportunities',
        priority: TaskPriority.HIGH,
        requiredTools: ['read_file', 'search']
      },
      {
        description: 'Propose architectural improvements and refactoring strategies',
        priority: TaskPriority.NORMAL,
        requiredTools: []
      },
      {
        description: 'Create implementation roadmap for architectural changes',
        priority: TaskPriority.NORMAL,
        requiredTools: ['write_file']
      }
    ];
  }

  /**
   * Extract research specific steps
   */
  private static extractResearchSteps(
    request: string, 
    workTypeAnalysis: WorkTypeAnalysis
  ): Array<{ description: string; priority: TaskPriority; requiredTools: string[] }> {
    return [
      {
        description: 'Gather information from relevant sources',
        priority: TaskPriority.NORMAL,
        requiredTools: ['search', 'read_file']
      },
      {
        description: 'Analyze and synthesize the research findings',
        priority: TaskPriority.NORMAL,
        requiredTools: []
      },
      {
        description: 'Provide comprehensive explanation with examples',
        priority: TaskPriority.NORMAL,
        requiredTools: []
      }
    ];
  }

  /**
   * Extract generic steps for other work types
   */
  private static extractGenericSteps(
    request: string, 
    workTypeAnalysis: WorkTypeAnalysis
  ): Array<{ description: string; priority: TaskPriority; requiredTools: string[] }> {
    const steps = [];
    
    // Extract basic steps from request
    const basicSteps = this.extractSteps(request);
    
    basicSteps.forEach((step, index) => {
      steps.push({
        description: step,
        priority: index === 0 ? TaskPriority.HIGH : TaskPriority.NORMAL,
        requiredTools: workTypeAnalysis.requiredTools
      });
    });

    // If no clear steps were extracted, create a general approach
    if (steps.length === 0) {
      steps.push({
        description: 'Analyze the request and provide appropriate assistance',
        priority: TaskPriority.NORMAL,
        requiredTools: workTypeAnalysis.requiredTools
      });
    }

    return steps;
  }

  /**
   * Determine task priority from request
   */
  private static determinePriority(request: string): TaskPriority {
    if (/urgent|asap|immediately|now|critical/i.test(request)) {
      return TaskPriority.URGENT;
    }
    if (/important|high priority|please/i.test(request)) {
      return TaskPriority.HIGH;
    }
    if (/low priority|when you can|eventually/i.test(request)) {
      return TaskPriority.LOW;
    }
    return TaskPriority.NORMAL;
  }

  /**
   * Extract individual steps from a multi-step request
   */
  private static extractSteps(request: string): string[] {
    const steps: string[] = [];

    // Try to split by common delimiters
    const delimiterPatterns = [
      /\d+\.\s*/,  // Numbered list
      /then\s*/i,
      /and then\s*/i,
      /after that\s*/i,
      /next\s*/i,
      /,\s*and\s*/i,
      /step\s+\d+[:.)]/i,
      /stage\s+\d+[:.)]/i
    ];

    // Try each pattern
    for (const pattern of delimiterPatterns) {
      const parts = request.split(pattern).filter((s) => s.trim().length > 0);
      if (parts.length > 1) {
        return parts.map((part) => part.trim());
      }
    }

    // Fallback: split by sentences
    const sentences = request.split(/[.!?]+/).filter((s) => s.trim().length > 0);
    if (sentences.length > 1) {
      return sentences.map((s) => s.trim());
    }

    // If all else fails, return the original request as a single step
    return [request];
  }
}
