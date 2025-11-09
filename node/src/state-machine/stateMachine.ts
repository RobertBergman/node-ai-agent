/**
 * Finite State Machine implementation for managing agent states.
 * This can orchestrate different aspects of the agent's behavior.
 */

import type { ChatCompletionMessageParam, ChatCompletionTool } from 'openai/resources/chat/completions.js';

// Define all possible states for different aspects of the agent
export type AgentState =
  | 'idle'
  | 'listening'
  | 'working'
  | 'processing_llm'
  | 'executing_tool'
  | 'processing_results'
  | 'responding'
  | 'error_handling'
  | 'shutdown';

export type ConversationState =
  | 'greeting'
  | 'active'
  | 'awaiting_clarification'
  | 'tool_required'
  | 'completed'
  | 'error';

export type SystemState =
  | 'initializing'
  | 'ready'
  | 'busy'
  | 'maintenance'
  | 'offline';

/**
 * Base State interface
 */
export interface State {
  readonly name: string;
  enter(context: StateContext): Promise<void>;
  exit(context: StateContext): Promise<void>;
  handleEvent(event: string, data: unknown, context: StateContext): Promise<State>;
}

/**
 * Context that gets passed to all states
 */
export interface StateContext {
  currentState: State;
  setState(newState: State): void;
  getData(key: string): unknown;
  setData(key: string, value: unknown): void;
  agentState: AgentState;
  conversationState: ConversationState;
  systemState: SystemState;
  messages: ChatCompletionMessageParam[];
  tools: ChatCompletionTool[];
  lastError?: Error;
}

/**
 * Base State class providing common functionality
 */
export abstract class BaseState implements State {
  abstract readonly name: string;

  async enter(context: StateContext): Promise<void> {
    console.log(`[FSM] Entering state: ${this.name}`);
  }

  async exit(context: StateContext): Promise<void> {
    console.log(`[FSM] Exiting state: ${this.name}`);
  }

  abstract handleEvent(event: string, data: unknown, context: StateContext): Promise<State>;
}

/**
 * Concrete state implementations for the agent
 */
export class IdleState extends BaseState {
  readonly name = 'idle';

  async enter(context: StateContext): Promise<void> {
    await super.enter(context);
    context.systemState = 'ready';
  }

  async handleEvent(event: string, data: unknown, context: StateContext): Promise<State> {
    switch (event) {
      case 'user_input':
        return new ListeningState();
      case 'shutdown':
        return new ShutdownState();
      default:
        return this;
    }
  }
}

export class ListeningState extends BaseState {
  readonly name = 'listening';

  async enter(context: StateContext): Promise<void> {
    await super.enter(context);
    context.conversationState = 'active';
  }

  async handleEvent(event: string, data: unknown, context: StateContext): Promise<State> {
    switch (event) {
      case 'process_message':
        return new WorkingState();
      case 'shutdown':
        return new ShutdownState();
      default:
        return this;
    }
  }
}

/**
 * Working State - Agent is actively working through tasks
 * This is where the agent:
 * - Processes tasks from the queue
 * - Uses tools iteratively
 * - Thinks through problems
 * - Can be interrupted if needed
 */
export class WorkingState extends BaseState {
  readonly name = 'working';

  async enter(context: StateContext): Promise<void> {
    await super.enter(context);
    context.agentState = 'working';
    context.conversationState = 'active';
    context.systemState = 'busy';

    // Initialize working context
    context.setData('working_start', Date.now());
    context.setData('iteration_count', 0);
  }

  async exit(context: StateContext): Promise<void> {
    await super.exit(context);

    // Log working session stats
    const startTime = context.getData('working_start') as number;
    const duration = Date.now() - startTime;
    const iterations = context.getData('iteration_count') as number;

    console.log(`[FSM] Working session: ${iterations} iterations in ${duration}ms`);
  }

  async handleEvent(event: string, data: unknown, context: StateContext): Promise<State> {
    // Increment iteration count
    const iterations = (context.getData('iteration_count') as number) || 0;
    context.setData('iteration_count', iterations + 1);

    switch (event) {
      case 'start_thinking':
        // Agent needs to think/call LLM
        return new ProcessingLLMState();

      case 'use_tool':
        // Agent needs to use a tool
        return new ExecutingToolState();

      case 'processing_task':
        // Continue working on current task
        return this;

      case 'task_completed':
        // Check if more tasks exist
        const hasMoreTasks = (data as { hasMoreTasks?: boolean })?.hasMoreTasks ?? false;
        if (hasMoreTasks) {
          return this; // Continue working
        } else {
          return new RespondingState(); // All done
        }

      case 'interrupt':
        // Handle interruption (future feature)
        console.log('[FSM] Working state interrupted');
        context.setData('interrupted', true);
        return new ListeningState();

      case 'error':
        return new ErrorHandlingState();

      case 'shutdown':
        return new ShutdownState();

      default:
        return this;
    }
  }
}

export class ProcessingLLMState extends BaseState {
  readonly name = 'processing_llm';

  async enter(context: StateContext): Promise<void> {
    await super.enter(context);
    context.agentState = 'processing_llm';
  }

  async handleEvent(event: string, data: unknown, context: StateContext): Promise<State> {
    switch (event) {
      case 'llm_completed':
        const hasToolCalls = ((data as { tool_calls?: unknown[] })?.tool_calls?.length ?? 0) > 0;
        const isWorking = context.getData('working_start') !== undefined;

        if (hasToolCalls) {
          return new ExecutingToolState();
        } else if (isWorking) {
          // Return to working state to process next task
          return new WorkingState();
        } else {
          return new RespondingState();
        }
      case 'llm_error':
        return new ErrorHandlingState();
      case 'shutdown':
        return new ShutdownState();
      default:
        return this;
    }
  }
}

export class ExecutingToolState extends BaseState {
  readonly name = 'executing_tool';

  async enter(context: StateContext): Promise<void> {
    await super.enter(context);
    context.agentState = 'executing_tool';
    context.conversationState = 'tool_required';
  }

  async handleEvent(event: string, data: unknown, context: StateContext): Promise<State> {
    switch (event) {
      case 'tool_completed':
        return new ProcessingResultsState();
      case 'tool_error':
        return new ErrorHandlingState();
      case 'shutdown':
        return new ShutdownState();
      default:
        return this;
    }
  }
}

export class ProcessingResultsState extends BaseState {
  readonly name = 'processing_results';

  async handleEvent(event: string, data: unknown, context: StateContext): Promise<State> {
    const isWorking = context.getData('working_start') !== undefined;

    switch (event) {
      case 'continue_conversation':
        // Continue processing with LLM
        return new ProcessingLLMState();
      case 'continue_working':
        // Return to working state
        return new WorkingState();
      case 'final_response':
        return new RespondingState();
      case 'error':
        return new ErrorHandlingState();
      case 'shutdown':
        return new ShutdownState();
      default:
        // Default: return to working if we were working, otherwise stay here
        return isWorking ? new WorkingState() : this;
    }
  }
}

export class RespondingState extends BaseState {
  readonly name = 'responding';

  async enter(context: StateContext): Promise<void> {
    await super.enter(context);
    context.conversationState = 'completed';
  }

  async handleEvent(event: string, data: unknown, context: StateContext): Promise<State> {
    switch (event) {
      case 'response_sent':
        return new ListeningState();
      case 'shutdown':
        return new ShutdownState();
      default:
        return this;
    }
  }
}

export class ErrorHandlingState extends BaseState {
  readonly name = 'error_handling';

  async enter(context: StateContext): Promise<void> {
    await super.enter(context);
    context.conversationState = 'error';
    context.systemState = 'maintenance';
  }

  async handleEvent(event: string, data: unknown, context: StateContext): Promise<State> {
    switch (event) {
      case 'error_recovered':
        return new ListeningState();
      case 'shutdown':
        return new ShutdownState();
      default:
        return this;
    }
  }
}

export class ShutdownState extends BaseState {
  readonly name = 'shutdown';

  async enter(context: StateContext): Promise<void> {
    await super.enter(context);
    context.systemState = 'offline';
    context.agentState = 'shutdown';
  }

  async handleEvent(event: string, data: unknown, context: StateContext): Promise<State> {
    // Once shutdown, stay in shutdown state
    return this;
  }
}

/**
 * The actual FSM that manages state transitions
 */
export class AgentStateMachine {
  private currentState: State;
  private context: StateContext;

  constructor() {
    this.context = {
      currentState: null as any,
      setState: (newState: State) => this.setState(newState),
      getData: (key: string) => this.getData(key),
      setData: (key: string, value: unknown) => this.setData(key, value),
      agentState: 'idle',
      conversationState: 'greeting',
      systemState: 'initializing',
      messages: [],
      tools: [],
    };

    this.currentState = new IdleState();
    this.context.currentState = this.currentState;
    
    // Initialize
    this.currentState.enter(this.context).catch(console.error);
  }

  getContext(): StateContext {
    return this.context;
  }

  getCurrentStateName(): string {
    return this.currentState.name;
  }

  getStates(): { agent: AgentState; conversation: ConversationState; system: SystemState } {
    return {
      agent: this.context.agentState,
      conversation: this.context.conversationState,
      system: this.context.systemState,
    };
  }

  async handleEvent(event: string, data?: unknown): Promise<void> {
    const newState = await this.currentState.handleEvent(event, data, this.context);
    if (newState !== this.currentState) {
      await this.currentState.exit(this.context);
      this.currentState = newState;
      this.context.currentState = newState;
      await this.currentState.enter(this.context);
    }
  }

  private dataStore = new Map<string, unknown>();

  private getData(key: string): unknown {
    return this.dataStore.get(key);
  }

  private setData(key: string, value: unknown): void {
    this.dataStore.set(key, value);
  }

  private setState(newState: State): void {
    this.currentState = newState;
    this.context.currentState = newState;
  }

  async shutdown(): Promise<void> {
    await this.handleEvent('shutdown');
  }
}