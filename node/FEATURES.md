# New Features

## 1. Multimodal Input Support (Claude Code-like)

The CLI now supports **multimodal input** - you can include images along with text in your messages, just like Claude Code.

### Features:
- **Paste Support**: Just paste multiple lines directly - no need for special delimiters!
  - Automatically detects when you paste content
  - Preserves line breaks and formatting
  - Shows feedback: "📋 Pasted N lines"
- **Image Detection**: Automatically detects image file paths in your input
- **Multiple Formats Supported**:
  - Local file paths (e.g., `./screenshot.png`, `C:\Users\user\image.jpg`)
  - HTTP/HTTPS URLs (e.g., `https://example.com/image.png`)
  - Base64 data URIs (e.g., `data:image/png;base64,...`)
- **Supported Image Types**: JPG, JPEG, PNG, GIF, WebP, BMP
- **Automatic Conversion**: Local images are automatically converted to base64 data URIs
- **Manual Multiline Mode**: Type ``` to enter/exit multiline mode (optional)

### Usage Examples:

```bash
# Include an image with your message
🤖 > Analyze this screenshot: ./debug_error.png

# Multiple images
🤖 > Compare these two designs: design1.png design2.png

# Image URL
🤖 > What's in this image? https://example.com/photo.jpg

# Paste multiple lines directly (just paste!)
🤖 > [paste your code or text - it will automatically detect the paste]
📋 Pasted 5 lines

⚙️  Processing your request...

# Example of what you might paste:
Please review this code:

function fibonacci(n) {
  if (n <= 1) return n;
  return fibonacci(n-1) + fibonacci(n-2);
}
```

### How It Works:

**Paste Detection:**
1. Monitors timing between line events (lines arriving < 50ms apart = paste)
2. Buffers all pasted lines together
3. Processes the complete pasted content as a single message
4. Shows feedback when paste is detected

**Image Processing:**
1. Parses your input for potential image references (file paths or URLs)
2. Validates and reads image files from disk
3. Converts them to base64 data URIs for the API
4. Creates multimodal content with text + images

### Files Added:
- [src/utils/imageUtils.ts](src/utils/imageUtils.ts:1) - Image processing utilities
- [src/core/context.ts](src/core/context.ts:1) - Updated to support multimodal messages

---

## 2. Code Execution Tool (System-Aware)

The agent can now **execute code** in various programming languages with automatic runtime detection.

### Features:
- **System Detection**: Automatically detects your OS and available runtimes
- **Supported Languages**:
  - **JavaScript/TypeScript** (Node.js, Deno, Bun)
  - **Python** (Python 2 & 3)
  - **Java** (compile + run)
  - **C/C++** (GCC/G++ compile + run)
  - **Bash** (shell scripts)
  - **PowerShell** (Windows)
  - **Ruby, Go, Rust, PHP** (if installed)
- **Smart Execution**:
  - Creates temporary files for execution
  - Compiles code for compiled languages (C/C++/Java)
  - Handles stdin input
  - Timeout protection (default 30s)
  - Automatic cleanup
- **Detailed Output**: Shows exit codes, stdout, stderr, and execution errors

### Available Tools:

#### 1. `execute_code`
Execute code in various programming languages.

**Parameters:**
- `code` (required): The code to execute
- `language` (required): Programming language (javascript, python, java, c, cpp, bash, etc.)
- `timeout` (optional): Execution timeout in milliseconds (default: 30000)
- `stdin` (optional): Input to provide to the program

**Example Usage:**
```javascript
// Agent can call this tool:
{
  "name": "execute_code",
  "parameters": {
    "code": "console.log('Hello, World!');",
    "language": "javascript"
  }
}
```

#### 2. `get_system_info`
Get information about the system including OS, architecture, and available runtimes.

**Example Output:**
```
**System Information**

- OS: windows (win32)
- Architecture: x64

**Available Runtimes:**
✅ Node.js: v20.10.0
✅ Python3: Python 3.11.5
✅ Java: openjdk 17.0.2
✅ GCC: gcc (Rev10, Built by MSYS2 project) 13.2.0
✅ PowerShell: 5.1.19041.3803

**Unavailable Runtimes:**
❌ Deno
❌ Bun
❌ Ruby
```

### How It Works:

1. **System Detection** ([src/utils/systemDetection.ts](src/utils/systemDetection.ts:1)):
   - Detects operating system (Windows, Linux, macOS)
   - Probes for available runtimes by checking `--version` output
   - Caches system information for performance

2. **Code Execution** ([src/tools/codeExecution.ts](src/tools/codeExecution.ts:1)):
   - Creates temporary directory for execution
   - For interpreted languages (JS, Python): writes code to temp file and executes
   - For compiled languages (C, C++, Java): compiles first, then executes
   - Captures stdout, stderr, and exit codes
   - Cleans up temporary files after execution

3. **Security**:
   - Executes in temporary isolated directory
   - Timeout protection prevents infinite loops
   - Process spawning with proper error handling

### Usage Examples:

```bash
# User asks the agent to run code
🤖 > Can you write and execute a Python script that calculates fibonacci numbers?

# Agent response:
✅ I'll write a Python script to calculate Fibonacci numbers.

[Agent uses execute_code tool]

**Code Execution Result (python)**

✅ Exit Code: 0

**Output:**
```
0, 1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233, 377, 610
```

---

# Check System Capabilities
🤖 > What programming languages can you execute on this system?

[Agent uses get_system_info tool to check available runtimes]
```

### Files Added:
- [src/utils/systemDetection.ts](src/utils/systemDetection.ts:1) - OS and runtime detection
- [src/tools/codeExecution.ts](src/tools/codeExecution.ts:1) - Code execution tools

---

## Integration

Both features are fully integrated:

### Tool Registry
The new tools are automatically registered in [src/tools/toolRegistry.ts](src/tools/toolRegistry.ts:1):
```typescript
registry.register(new CodeExecutionTool());
registry.register(new SystemInfoTool());
```

### Unified Main
Updated [src/runners/unifiedMain.ts](src/runners/unifiedMain.ts:1) to:
- Support multimodal input parsing
- Detect images in user messages
- Register new execution tools

### Conversation Context
Updated [src/core/context.ts](src/core/context.ts:1) to:
- Support multimodal messages (text + images)
- Handle content arrays for the OpenAI API
- Provide helper methods for image attachment

---

## Testing

Build Status: ✅ **All checks passed**

```bash
# Run type checking
npm run typecheck  # ✅ Passed

# Build the project
npm run build      # ✅ Passed

# Run tests
npm run test:unit  # ✅ 98 tests passed
```

---

## Usage Guide

### 1. Start the Agent
```bash
npm run dev
```

### 2. Try Multimodal Input
```bash
🤖 > Analyze this screenshot: ./debug_error.png
```

### 3. Execute Code
```bash
🤖 > Write a Python script that prints prime numbers up to 100 and execute it
```

### 4. Check System Info
```bash
🤖 > What programming languages are available on this system?
```

---

## Architecture

```
src/
├── utils/
│   ├── systemDetection.ts  # OS and runtime detection
│   └── imageUtils.ts        # Image processing
├── tools/
│   ├── codeExecution.ts     # Code execution tools
│   └── toolRegistry.ts      # Tool registration (updated)
├── core/
│   └── context.ts           # Multimodal support (updated)
└── runners/
    └── unifiedMain.ts       # CLI with image support (updated)
```

---

## Future Enhancements

Potential improvements:
1. **Image Analysis**: Add vision model support for actual image understanding
2. **Code Sandbox**: Add containerization for safer code execution
3. **More Languages**: Add support for Swift, Kotlin, Scala, etc.
4. **Execution History**: Track and cache execution results
5. **Interactive Input**: Support for interactive programs (REPL-style)
6. **File Uploads**: Drag-and-drop image support in enhanced CLI
7. **Syntax Highlighting**: Colorized code output in terminal
