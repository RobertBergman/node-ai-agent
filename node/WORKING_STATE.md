# Working State - Iterative Problem Solving

## Overview

The **Working State** is a new state in the FSM that represents the agent actively working through tasks. This is where the agent exhibits intelligent behavior by iteratively using tools and reasoning to solve problems.

## State Flow

```
User Input
    ↓
Listening State
    ↓
[WORKING STATE] ← Main problem-solving loop
    ↓
    ├─→ Thinking (Processing LLM) → Tool Use → Continue Working
    ├─→ Multiple iterations of thinking and tool use
    ├─→ Can handle interrupts (future feature)
    └─→ Final Response
```

## Key Features

### 1. **Iterative Thinking Loop**

The agent now implements a proper think → act → observe loop:

```
While working:
  1. Think about the problem (call LLM)
  2. Decide if tools are needed
  3. If tools needed:
     - Execute tool(s)
     - Observe results
     - Think about results
     - Repeat until solution found
  4. Move to next task or finish
```

### 2. **Automatic Iteration Tracking**

The working state tracks:
- **Iteration count** - How many think/act cycles
- **Working duration** - Total time spent in working state
- **Tool usage** - Which tools were used and when

### 3. **Prevents Infinite Loops**

Built-in safeguards:
- Maximum 10 iterations per task
- Logs warnings if max iterations reached
- Gracefully exits and provides best available answer

### 4. **Interrupt Support (Future)**

Framework for handling interrupts:
```typescript
// User can interrupt working agent
await agent.interrupt();
// Agent cleanly stops current task and returns to listening
```

## State Transitions

### Entering Working State

**From:** `ListeningState`
**Event:** `process_message`
**What happens:**
- Agent state → `'working'`
- System state → `'busy'`
- Initializes working context
- Records start time
- Resets iteration counter

### Within Working State

**Events:**
- `start_thinking` → Transitions to ProcessingLLMState
- `use_tool` → Transitions to ExecutingToolState
- `processing_task` → Stays in working (processing current task)
- `task_completed` → Checks if more tasks exist
  - If yes: Stay in working
  - If no: Move to responding
- `interrupt` → Returns to ListeningState
- `error` → ErrorHandlingState
- `shutdown` → ShutdownState

### Exiting Working State

**What happens:**
- Logs working session statistics
- Clears working context
- Reports iteration count and duration

## Code Example

### Simple Task (No Tools)

```
User: "Explain how React hooks work"

Working State:
  Iteration 1:
    Think: Generate explanation
    No tools needed
    → Complete
```

### Complex Task (With Tools)

```
User: "Read package.json and tell me the dependencies"

Working State:
  Iteration 1:
    Think: Need to read file
    Tool: read_file(package.json)
    Result: File contents

  Iteration 2:
    Think: Analyze contents
    Extract dependencies section
    No more tools needed
    → Complete with analysis
```

### Multi-Tool Task

```
User: "Add a tool that uses perplexity API"

Working State:
  Iteration 1:
    Think: Need to check existing tools
    Tool: list_files(src/)

  Iteration 2:
    Think: Read tools.ts to understand pattern
    Tool: read_file(src/tools.ts)

  Iteration 3:
    Think: Create new tool code
    No more tools needed
    → Complete with code example
```

## Benefits

### 1. **Transparent Problem Solving**

Users can see:
- When agent is thinking
- Which tools are being used
- How many iterations it takes
- Progress through complex tasks

### 2. **More Intelligent Behavior**

Agent can:
- Use multiple tools in sequence
- Reflect on tool results
- Adjust strategy based on outcomes
- Find creative solutions

### 3. **Better Resource Management**

System can:
- Track how long agent works
- Monitor iteration counts
- Detect stuck agents
- Implement timeouts

### 4. **Future Extensibility**

Framework supports:
- User interrupts
- Parallel tool execution
- Planning and replanning
- Learning from iterations

## Console Output Example

```
[FSM] Entering state: working
[UnifiedAgent] Created 1 task(s) from user request
[UnifiedAgent] Thinking about: Add a tool that uses perplexity API...
[UnifiedAgent] Using 2 tool(s) to solve this task

[UnifiedAgent] Iteration 1: Executing 2 tool(s)
[UnifiedAgent]   → list_files
[UnifiedAgent]   → read_file
[UnifiedAgent] Thinking about tool results...

[UnifiedAgent] Iteration 2: Executing 1 tool(s)
[UnifiedAgent]   → read_file
[UnifiedAgent] Thinking about tool results...

[UnifiedAgent] Reached final answer after 2 iteration(s)
[FSM] Working session: 2 iterations in 3421ms
[FSM] Exiting state: working
```

## Statistics Tracking

The working state provides detailed metrics:

```typescript
const stats = agent.getStatistics();
// {
//   totalMessages: 5,
//   totalTasksCreated: 3,
//   totalTasksCompleted: 3,
//   totalToolExecutions: 7,
//   currentQueueSize: 0,
//   uptime: 125432
// }

// FSM context also tracks:
// - working_start: timestamp
// - iteration_count: number
// - interrupted: boolean
```

## Configuration

### Max Iterations

Control iteration limit:

```typescript
// In processTaskWithTools()
const maxIterations = 10; // Adjust as needed
```

### Interrupts (Future)

```typescript
// Enable interrupts
agent.enableInterrupts();

// Handle interrupt signal
process.on('SIGINT', async () => {
  await agent.interrupt();
});
```

## Best Practices

### 1. **Monitor Iterations**

Watch for tasks that hit max iterations:
```bash
[UnifiedAgent] Max iterations (10) reached, stopping
```

This indicates:
- Task may be too complex
- LLM might be confused
- May need better prompting

### 2. **Review Tool Usage**

Check which tools are used:
- Multiple iterations → Complex problem
- No tool convergence → Possible issue
- Same tool repeatedly → Optimization opportunity

### 3. **Track Working Duration**

Long working sessions might indicate:
- Complex multi-step tasks (good!)
- Agent getting stuck (investigate)
- Need for progress updates to user

## Future Enhancements

### 1. **User Interrupts**

```typescript
// User presses Ctrl+C during working
🤖 > [Working on task...] ^C
Agent: Interrupted. Current progress:
  - Task 1: ✓ Completed
  - Task 2: ⏸ In progress (60% complete)
  - Task 3: ⏳ Pending

Continue (y/n)?
```

### 2. **Progress Updates**

```typescript
// Real-time updates during long tasks
🤖 > [Working...]
     Task 1/3: Reading files...
     Task 2/3: Analyzing code...
     Task 3/3: Generating solution...
```

### 3. **Planning State**

```typescript
// Agent plans before working
Planning:
  - Break request into 5 subtasks
  - Estimate 3 tool uses needed
  - Expected duration: ~30 seconds

Proceed with plan? (y/n)
```

### 4. **Learning from Iterations**

```typescript
// Agent learns optimal strategies
Task: "Read and analyze file"
Learned: Usually takes 2 iterations
  1. Read file
  2. Analyze content

Next time: More efficient execution
```

## Troubleshooting

### Agent Not Entering Working State

**Check:**
- Is `process_message` event being triggered?
- Review state transition logs
- Verify task queue has tasks

### Agent Stuck in Working State

**Solutions:**
- Check max iterations setting
- Review tool execution logs
- Verify LLM is responding
- Check for tool errors

### Too Many Iterations

**Possible causes:**
- Task too complex (break it down)
- LLM not understanding task
- Tool results not helpful
- Need better prompts

**Solutions:**
- Simplify user requests
- Improve tool descriptions
- Add better error handling
- Increase max iterations if justified

## Summary

The **Working State** transforms the agent from a simple request-response system into an intelligent problem solver that:

- ✅ Thinks iteratively
- ✅ Uses tools strategically
- ✅ Learns from tool results
- ✅ Tracks progress transparently
- ✅ Handles complex multi-step tasks
- ✅ Can be interrupted (future)

This makes the agent much more capable of handling real-world tasks that require multiple steps and tool uses to solve.
