# Unified Agent with FSM and Task Queue

## Overview

The **Unified Agent** is a sophisticated LLM agent that combines three powerful components:

1. **Finite State Machine (FSM)** - For managing agent state and behavior
2. **Task Queue System** - For handling multi-step user requests
3. **Tool Execution** - For performing actions like file operations and network checks

This architecture enables the agent to:
- Break down complex requests into manageable tasks
- Maintain proper state throughout execution
- Handle dependencies between tasks
- Track progress and statistics
- Provide robust error handling

## Architecture

```
┌─────────────────────────────────────────────────────┐
│              Unified Agent                          │
├─────────────────────────────────────────────────────┤
│                                                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────┐ │
│  │     FSM      │  │  Task Queue  │  │  Tools   │ │
│  │              │  │              │  │          │ │
│  │ State        │  │ Priority     │  │ Read     │ │
│  │ Management   │  │ Dependencies │  │ Write    │ │
│  │              │  │ Breakdown    │  │ Edit     │ │
│  └──────────────┘  └──────────────┘  │ List     │ │
│                                       │ Ping     │ │
│  ┌──────────────────────────────┐    └──────────┘ │
│  │  LLM Client (OpenAI/Router)  │                  │
│  └──────────────────────────────┘                  │
│                                                     │
└─────────────────────────────────────────────────────┘
```

## Key Features

### 1. Task Queue Management

The agent automatically breaks down user requests into tasks:

```typescript
// User: "Read package.json, then list files, then ping google.com"
// Creates 3 tasks:
// - Task 1: Read package.json
// - Task 2: List files (depends on Task 1)
// - Task 3: Ping google.com (depends on Task 2)
```

**Features:**
- Automatic request breakdown
- Task prioritization (LOW, NORMAL, HIGH, URGENT)
- Dependency management
- Status tracking (PENDING, IN_PROGRESS, COMPLETED, FAILED)
- Parent-child task relationships

### 2. Finite State Machine

Manages agent behavior through well-defined states:

**States:**
- `idle` - Ready to receive input
- `listening` - Processing user input
- `processing_llm` - Calling the LLM
- `executing_tool` - Running tools
- `processing_results` - Handling tool results
- `responding` - Sending response
- `error_handling` - Managing errors
- `shutdown` - Graceful termination

### 3. Tool Execution

Built-in tools for common operations:
- **read_file** - Read file contents
- **write_file** - Create or overwrite files
- **edit_file** - Replace text in files
- **list_files** - List directory contents
- **ping** - Check network connectivity

## Usage

### Quick Start

```bash
# Run the unified agent
npm run dev:unified

# Alternative: Run FSM agent
npm run dev:fsm

# Run demo
npm run demo:fsm
```

### Example Interactions

#### Simple Request
```
User: "List the files in the current directory"
Agent: Creates 1 task, executes it, returns results
```

#### Multi-Step Request
```
User: "Read package.json and then tell me the project name"
Agent:
- Task 1: Read package.json
- Task 2: Analyze content and extract project name
- Returns: "The project name is llm-agent"
```

#### Complex Request with Dependencies
```
User: "First ping google.com, then if successful, read README.md"
Agent:
- Task 1: Ping google.com (priority: HIGH)
- Task 2: Read README.md (depends on Task 1, priority: NORMAL)
- Executes in order, handles dependencies
```

### Available Commands

While running the agent, you can use:

- **status** - Show agent state and statistics
- **queue** - Display current task queue
- **tools** - List available tools
- **clear** - Remove completed tasks
- **reset** - Reset agent and conversation
- **help** - Show help message
- **quit/exit** - Shutdown agent

## Code Structure

### Main Components

```
src/
├── unifiedAgent.ts       # Main unified agent class
├── unifiedMain.ts        # Entry point with CLI
├── taskQueue.ts          # Task queue system
├── stateMachine.ts       # FSM implementation
├── tools.ts              # Tool implementations
├── toolRegistry.ts       # Tool management
├── toolExecutor.ts       # Tool execution
├── context.ts            # Conversation history
├── llmClients.ts         # LLM provider clients
└── protocols.ts          # Type definitions
```

### SOLID Principles Applied

**Single Responsibility Principle (SRP)**
- `TaskQueue` - Only manages tasks
- `StateMachine` - Only manages states
- `ToolExecutor` - Only executes tools
- Each tool class handles one operation

**Open/Closed Principle (OCP)**
- Easy to add new tools without modifying existing code
- Easy to add new states to FSM
- New task breakdown strategies can be added

**Liskov Substitution Principle (LSP)**
- All tools implement `Tool` interface
- All states implement `State` interface
- LLM clients are interchangeable

**Interface Segregation Principle (ISP)**
- Minimal, focused interfaces
- Tools only implement what they need
- States only implement required methods

**Dependency Inversion Principle (DIP)**
- Agent depends on `LLMClient` interface, not concrete implementation
- Components depend on abstractions

## Task Queue API

### Creating Tasks

```typescript
// Manual task creation
const task = agent.addTask("Read configuration file", TaskPriority.HIGH);

// Automatic breakdown from user input
const tasks = TaskBreakdown.breakdownRequest(userMessage);
```

### Task Properties

```typescript
interface Task {
  id: string;              // Unique identifier
  description: string;     // What to do
  priority: TaskPriority;  // LOW, NORMAL, HIGH, URGENT
  status: TaskStatus;      // Current state
  dependencies: string[];  // Task IDs this depends on
  parentTaskId?: string;   // Parent task if subtask
  createdAt: number;       // Timestamp
  completedAt?: number;    // Completion timestamp
  result?: string;         // Task result
  error?: string;          // Error message if failed
}
```

### Queue Operations

```typescript
// Get next executable task
const nextTask = taskQueue.getNextTask();

// Get queue statistics
const stats = taskQueue.getStatistics();
// { total, pending, inProgress, completed, failed }

// Get specific task
const task = agent.getTask(taskId);

// Cancel task
agent.cancelTask(taskId);
```

## Statistics and Monitoring

The agent tracks comprehensive statistics:

```typescript
const stats = agent.getStatistics();
// {
//   totalMessages: number,
//   totalTasksCreated: number,
//   totalTasksCompleted: number,
//   totalToolExecutions: number,
//   currentQueueSize: number,
//   uptime: number
// }
```

## State Information

Get current agent state:

```typescript
const state = agent.getStateInfo();
// {
//   currentState: string,
//   agentState: AgentState,
//   conversationState: ConversationState,
//   systemState: SystemState,
//   messageCount: number
// }
```

## Error Handling

The agent provides robust error handling:

1. **Tool Execution Errors** - Captured and reported
2. **LLM Errors** - Handled with state transitions
3. **Task Failures** - Marked and tracked
4. **Dependency Failures** - Blocks dependent tasks

## Configuration

### LLM Provider

Switch between OpenAI and OpenRouter:

```typescript
// OpenAI
const llmClient = new OpenAIClient('gpt-4o-mini');

// OpenRouter (free models available)
const llmClient = new OpenRouterClient({
  model: 'minimax/minimax-m2:free',
  siteUrl: 'https://github.com/yourusername/project',
  siteName: 'My Agent'
});
```

### Adding Custom Tools

1. Create a tool class implementing `Tool` interface:

```typescript
export class MyCustomTool implements Tool {
  readonly name = 'my_custom_tool';
  readonly description = 'Does something custom';

  readonly parameters = {
    type: 'object',
    properties: {
      param1: {
        type: 'string',
        description: 'Description of param1'
      }
    },
    required: ['param1']
  };

  async execute(args: Record<string, unknown>): Promise<string> {
    const param1 = args.param1 as string;
    // Your implementation here
    return 'Result';
  }
}
```

2. Register it:

```typescript
toolRegistry.register(new MyCustomTool());
```

## Performance

The unified agent is optimized for:
- **Fast task breakdown** - Instant request analysis
- **Efficient queue management** - O(n log n) for priority sorting
- **Minimal state transitions** - Only when needed
- **Conversation history** - Managed automatically

## Testing

Run typecheck to validate all code:

```bash
npm run typecheck
```

## Benefits of This Architecture

1. **Maintainability** - Clear separation of concerns
2. **Extensibility** - Easy to add new features
3. **Testability** - Each component can be tested independently
4. **Robustness** - Comprehensive error handling
5. **Transparency** - Full visibility into agent state and progress
6. **User-Friendly** - Automatic breakdown of complex requests

## Future Enhancements

Potential additions:
- Task scheduling and delays
- Parallel task execution
- Task rollback/undo capabilities
- Persistent task queue
- Web interface for monitoring
- Multi-agent coordination
- Learning from task patterns

## Troubleshooting

### Agent not responding
- Check LLM API key in `.env`
- Verify network connectivity
- Check agent state with `status` command

### Tasks not executing
- View queue with `queue` command
- Check for dependency issues
- Verify task status

### Tool execution failures
- Check file permissions
- Verify paths are correct
- Review error messages in output

## License

MIT

## Contributing

Contributions welcome! The codebase follows SOLID principles and includes comprehensive documentation.
