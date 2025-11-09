# Enhanced Claude Code Style CLI

This enhanced version duplicates the sophisticated input system from Claude Code, providing an advanced command-line interface with rich features for AI agent interaction.

## 🎯 Features

### Advanced Command System
- **Hierarchical Commands**: Main commands with subcommands (e.g., `file read`, `task list`)
- **Context-Aware Processing**: Commands adapt based on current state and context
- **Rich Help System**: Detailed help with usage examples for all commands
- **Command Aliases**: Shortcuts for commonly used commands

### Rich Terminal UI
- **Color-Coded Output**: Theme-based color system for better readability
- **Visual Elements**: Progress bars, tables, status indicators, and formatted boxes
- **Interactive Elements**: File trees, visual diffs, and status displays
- **Animation Support**: Smooth transitions and loading indicators

### Hook System for Automation
- **Event-Driven Hooks**: Run custom commands at specific points in the workflow
- **Conditional Execution**: Hooks can run based on command type, state, or conditions
- **Template System**: Pre-built hook templates for common automation tasks
- **Custom Hooks**: Create and manage your own automation workflows

### Configuration Management
- **Persistent Settings**: Configuration stored in `.claude/settings.json`
- **Interactive Configuration**: Change settings through CLI commands
- **Backup System**: Automatic backups before configuration changes
- **Schema Validation**: Type checking and validation for all settings

### File Operation Interface
- **Visual File Management**: File trees, diffs, and structured output
- **Safe Operations**: Confirmation prompts and backup creation
- **Batch Operations**: Multiple file operations with progress tracking
- **Search Integration**: File search with indexed results

## 🚀 Quick Start

### Basic Usage
```bash
# Start the enhanced CLI
npm run enhanced

# Start with verbose output
npm run enhanced:verbose

# Start with custom config
npm run enhanced:config
```

### Command Line Options
```bash
tsx src/runners/enhancedMain.ts --config .claude/settings.json --verbose
```

## 📋 Command Reference

### System Commands
```bash
help [command]     # Show help for commands
status [detailed]  # Show agent status
clear              # Clear the screen
reset --confirm    # Reset agent state
quit/exit          # Shutdown agent
```

### Agent Interaction
```bash
process <message>  # Send message to agent (alias: p, ask)
<any text>         # Direct text is automatically processed
```

### Task Management
```bash
task list          # List all tasks in queue
task show <id>     # Show details of specific task
task clear         # Clear completed tasks
task cancel <id>   # Cancel a running task
```

### Tool Management
```bash
tool list          # List all available tools
tool info <name>   # Show information about a tool
tool execute <name> [args]  # Execute a tool directly
```

### File Operations
```bash
file read <path>        # Read file contents
file write <path> <content>  # Write content to file
file edit <path> <old> <new>  # Edit file content
file diff <path> <old> <new>  # Show visual diff
file search <pattern> [path]  # Search in files
file list [path]        # List files in directory
```

### Configuration Management
```bash
config show            # Show all configuration
config get <key>       # Get specific config value
config set <key> <value>  # Set config value
config reset           # Reset to defaults
```

### Hook Management
```bash
hook list              # List all registered hooks
hook add <name> <command>  # Add a new hook
hook remove <name>     # Remove a hook
hook test <name>       # Test a hook
```

### Search Commands
```bash
search web <query>     # Search the web
search file <pattern>  # Search in files
search code <query>    # Search in codebase
```

## 🔧 Configuration

### Default Configuration
The enhanced CLI uses a comprehensive configuration system. Default settings are stored in `claude-settings.json`:

```json
{
  "theme": "default",
  "prompt": "enhanced",
  "colors": true,
  "animations": true,
  "confirmEdits": true,
  "autoSave": true,
  "autosaveInterval": 30,
  "defaultModel": "minimax/minimax-m2:free",
  "enableHooks": true,
  "createBackups": true
}
```

### Configuration Categories

#### Display Settings
- `theme`: Color theme (default, dark, light, colorful)
- `prompt`: Prompt style (simple, enhanced, minimal)
- `colors`: Enable colored output
- `animations`: Enable animations

#### Behavior Settings
- `confirmEdits`: Ask confirmation before file changes
- `autoSave`: Automatically save configuration
- `multilineDefault`: Start in multiline mode
- `historySize`: Command history size

#### Agent Settings
- `defaultModel`: LLM model to use
- `maxTokens`: Maximum tokens for requests
- `temperature`: LLM temperature
- `enableTools`: Enable tool execution

#### Hook System
- `enableHooks`: Enable automation hooks
- `hookTimeout`: Hook execution timeout
- Custom hook configurations

## 🔗 Hook System

### Available Hook Events
- `pre-command`: Before each command
- `post-command`: After each command
- `pre-agent`: Before agent processing
- `post-agent`: After agent processing
- `pre-file-edit`: Before file modifications
- `post-file-edit`: After file modifications
- `startup`: On CLI startup
- `shutdown`: On CLI shutdown
- `error`: On errors

### Hook Templates
Pre-built templates for common automation:

```bash
# Add prettier hook for file operations
hook add prettier "npx prettier --check {{file}}"

# Add TypeScript checking
hook add typescript "npx tsc --noEmit"

# Add git status after file operations
hook add git-status "git status --porcelain"
```

### Creating Custom Hooks
```bash
# Create a hook with conditions
hook add validate "npm run test" --when="command=file" --when="state=editing"
```

## 🎭 Multiline Mode

The enhanced CLI supports sophisticated multiline input:

```bash
# Enter multiline mode
```

Then type your content. Use ```` again to submit.

## 🎨 UI Themes

### Available Themes
- **default**: Standard color scheme
- **dark**: Dark background theme
- **light**: Light background theme
- **colorful**: High-contrast color scheme

### Custom Themes
Create custom themes in your configuration:

```json
{
  "theme": "custom",
  "customTheme": {
    "primary": "#00ff00",
    "secondary": "#ffffff"
  }
}
```

## 🔍 Advanced Features

### Visual File Management
```bash
# File tree view
file list --tree

# Visual diff
file diff --visual

# File search with results
file search --detailed <pattern>
```

### Interactive Configuration
```bash
# Interactive config mode
config interactive

# Auto-complete for config keys
config <tab>
```

### Performance Monitoring
```bash
# Show performance stats
status --performance

# Monitor resource usage
status --resources
```

## 🧪 Demo and Testing

### Run Demos
```bash
# Interactive demo
npm run demo:enhanced

# Automatic demo
npm run demo:enhanced:auto

# Manual CLI demo
npm run demo:enhanced:manual
```

### Test Scenarios
The demo includes several test scenarios:
1. Basic commands
2. File operations
3. Tool management
4. Task management
5. Configuration
6. Hook system

## 📚 Examples

### File Editing Workflow
```bash
# List files
file list src/

# Read a file
file read src/runners/enhancedCLI.ts

# Edit with diff preview
file diff src/runners/enhancedCLI.ts <old_code> <new_code>

# Confirm and apply
file edit src/runners/enhancedCLI.ts <old_code> <new_code>
```

### Development Workflow
```bash
# Set up development hooks
hook add prettier "npx prettier --write {{file}}"
hook add test "npm test"
hook add typecheck "npx tsc --noEmit"

# Enable hooks
config set enableHooks true

# Process with agent
What does the code in src/runners/enhancedCLI.ts do?

# Hooks will run automatically
```

### Configuration Management
```bash
# Show current config
config show

# Enable dark theme
config set theme dark

# Disable confirmations
config set confirmEdits false

# Auto-save changes
config set autoSave true
```

## 🔧 Extension and Customization

### Creating Custom Commands
1. Add command definition to `inputProcessor.ts`
2. Implement handler method
3. Register the command

### Creating Custom Hooks
1. Define hook template in `hookManager.ts`
2. Add execution logic
3. Register with CLI

### Creating Custom UI Themes
1. Extend `TerminalUI` class
2. Add new theme definitions
3. Update configuration schema

## 🚨 Error Handling

The enhanced CLI provides comprehensive error handling:
- Graceful shutdown on interrupts (Ctrl+C)
- Automatic retry for failed operations
- Detailed error messages with suggestions
- Automatic backup creation before risky operations

## 📈 Performance

### Optimization Features
- Command caching
- Lazy loading of tools
- Configurable timeouts
- Resource monitoring

### Monitoring
```bash
# Performance statistics
status --detailed

# Memory usage
status --memory

# Cache statistics
status --cache
```

## 🔐 Security

### Safe File Operations
- Automatic backup creation
- Confirmation prompts for destructive operations
- Path validation and sanitization
- Permission checking

### Secure Hook Execution
- Timeout protection
- Command validation
- Sandbox execution (future)
- Audit logging

## 🎯 Best Practices

### Command Usage
- Use specific commands instead of general text when possible
- Leverage subcommands for complex operations
- Use the hook system for repetitive tasks
- Configure the UI for your preferences

### Configuration
- Enable auto-save for important configuration changes
- Use backup functionality for critical settings
- Set appropriate timeouts for your environment
- Customize themes for better visibility

### Workflow
- Set up hooks for your development workflow
- Use file diff commands for code reviews
- Leverage task management for complex operations
- Monitor performance for optimization opportunities

## 🤝 Contributing

To extend the enhanced CLI:

1. **New Commands**: Add to `inputProcessor.ts`
2. **UI Features**: Extend `terminalUI.ts`
3. **Hooks**: Enhance `hookManager.ts`
4. **Configuration**: Update `configManager.ts`
5. **Integration**: Modify `enhancedCLI.ts`

## 📄 License

MIT License - see LICENSE file for details.