# CLI Comparison

This project includes multiple CLI interfaces, each designed for different use cases.

## Available CLIs

### 1. Custom CLI (Recommended) ⭐
**Command:** `npm run custom`

**Best for:** Daily use, multimodal interactions, image analysis

**Features:**
- ✅ Seamless multiline paste (just paste!)
- ✅ Image attachment system (`/attach <file>`)
- ✅ Rich colored output
- ✅ Visual feedback for all actions
- ✅ File size display for images
- ✅ Auto-clear attachments after send
- ✅ Comprehensive `/help` system
- ✅ Beautiful formatting

**Usage:**
```bash
npm run custom
```

**Example:**
```
💬 You: /attach ./error.png
✅ Image attached: error.png (234.5 KB)

💬 You: What's causing this error?
🖼️  Including 1 image(s)
⚙️  Processing...

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🤖 Assistant:

Looking at your error screenshot...
```

---

### 2. Unified CLI (Standard)
**Command:** `npm run dev`

**Best for:** Development, testing, debugging

**Features:**
- ✅ Automatic paste detection
- ✅ Inline image detection (file paths in text)
- ✅ FSM + Task Queue architecture
- ✅ Agent status monitoring
- ⚠️ Basic formatting
- ⚠️ No attachment system

**Usage:**
```bash
npm run dev
```

**Example:**
```
🤖 > [paste your code here]
📋 Pasted 5 lines

⚙️  Processing your request...
```

---

### 3. Enhanced CLI
**Command:** `npm run enhanced`

**Best for:** Advanced workflows, scripting, automation

**Features:**
- ✅ Verbose mode
- ✅ Config file support
- ✅ Work type classification
- ✅ Role-based instructions
- ✅ Hook system
- ⚠️ More complex interface

**Usage:**
```bash
npm run enhanced
npm run enhanced:verbose
npm run enhanced:config
```

---

## Feature Comparison

| Feature | Custom CLI | Unified CLI | Enhanced CLI |
|---------|-----------|-------------|--------------|
| **Multiline Paste** | ✅ Auto | ✅ Auto | ✅ Auto |
| **Image Attachments** | ✅ `/attach` | ❌ | ❌ |
| **Inline Images** | ✅ | ✅ | ✅ |
| **Colored Output** | ✅ Rich | ⚠️ Basic | ⚠️ Basic |
| **File Size Display** | ✅ | ❌ | ❌ |
| **Auto-clear Attachments** | ✅ | N/A | N/A |
| **Task Queue** | ✅ | ✅ | ✅ |
| **FSM State Machine** | ✅ | ✅ | ✅ |
| **Config Files** | ❌ | ❌ | ✅ |
| **Hooks** | ❌ | ❌ | ✅ |
| **Verbose Mode** | ❌ | ❌ | ✅ |
| **Work Type Analysis** | ❌ | ❌ | ✅ |

---

## When to Use Which?

### Use **Custom CLI** when:
- 🖼️ You need to work with images frequently
- 📝 You paste code/text often
- 🎨 You want a beautiful, polished interface
- 🚀 You want the best user experience
- 💬 You're having conversations with the AI

**Recommended for:** Most users, daily use, demos

---

### Use **Unified CLI** when:
- 🔧 You're developing/debugging the agent
- 📊 You need to monitor agent state closely
- ⚡ You want a lightweight interface
- 🧪 You're testing new features

**Recommended for:** Developers, testing

---

### Use **Enhanced CLI** when:
- 🤖 You need work type classification
- 📋 You're automating workflows with hooks
- ⚙️ You need custom configuration
- 🎯 You want role-based instructions
- 📈 You need detailed logging

**Recommended for:** Advanced users, automation

---

## Quick Start Guide

### First Time Users
Start with the **Custom CLI**:
```bash
npm run custom
```

Then try:
1. Type a simple message
2. Paste some multiline text
3. Attach an image: `/attach <path>`
4. Type `/help` to see all commands

### Developers
Use the **Unified CLI** for development:
```bash
npm run dev
```

Check agent status with `status`, `queue`, `tools` commands.

### Advanced Users
Explore the **Enhanced CLI**:
```bash
npm run enhanced:verbose
```

Set up hooks and configurations.

---

## Commands Comparison

### Custom CLI Commands
```
/attach <file>   - Attach image
/images          - List attachments
/clear           - Clear attachments
/status          - Agent status
/queue           - Task queue
/tools           - List tools
/reset           - Reset conversation
/help            - Show help
/exit            - Exit
```

### Unified CLI Commands
```
status           - Agent status
queue            - Task queue
tools            - List tools
clear            - Clear tasks
reset            - Reset agent
help             - Show help
quit/exit        - Exit
```

### Enhanced CLI Commands
*(Depends on configuration)*
```
/process <work>  - Process with work type
/config          - Show config
/hooks           - List hooks
/verbose         - Toggle verbose
(+ standard commands)
```

---

## Examples

### Custom CLI - Image Analysis
```bash
$ npm run custom

💬 You: /attach ./diagram.png
✅ Image attached: diagram.png (456.7 KB)

💬 You: /attach ./code.png
✅ Image attached: code.png (234.1 KB)

💬 You: /images
📎 Attached Images (2):
  1. diagram.png - 456.7 KB
  2. code.png - 234.1 KB

💬 You: Compare these two images
🖼️  Including 2 image(s)
⚙️  Processing...

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🤖 Assistant:

[Analysis of both images]

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📎 Attachments cleared
```

### Unified CLI - Code Review
```bash
$ npm run dev

🤖 > [paste code snippet]
📋 Pasted 15 lines

⚙️  Processing your request...

💬 [Code review response]

🤖 > status

╔════════════════════════════════════════╗
║          AGENT STATUS                  ║
╠════════════════════════════════════════╣
║ State: idle                            ║
║ Messages: 4                            ║
║ Tasks Completed: 2                     ║
╚════════════════════════════════════════╝
```

### Enhanced CLI - Workflow Automation
```bash
$ npm run enhanced:config

[Enhanced CLI with custom config]
[Automatic work type detection]
[Hook-based automation]
```

---

## Tips & Tricks

### Custom CLI
- **Reuse attachments**: Attach multiple images, then reference them in messages
- **Clear screen**: Type `/help` shows fresh help screen
- **Quick reset**: `/reset` clears everything instantly

### Unified CLI
- **Batch commands**: Type commands quickly one after another
- **Status monitoring**: Use `status` and `queue` to track progress
- **Multiline**: Just paste - ``` delimiters are optional

### Enhanced CLI
- **Config files**: Create custom `.json` configs for different workflows
- **Hooks**: Automate repetitive tasks
- **Verbose mode**: See detailed execution logs

---

## Migration Guide

### From Unified to Custom CLI
1. Learn new commands: `/attach`, `/images`, `/clear`
2. Colors and formatting are automatic
3. Images are attached before sending (not inline)

### From Enhanced to Custom CLI
1. Simplified command set
2. No config files needed
3. Focus on conversational interface
4. Hooks not available

---

## Summary

**For most users:** Start with `npm run custom` for the best experience.

**For developers:** Use `npm run dev` for development and testing.

**For automation:** Use `npm run enhanced` with custom configs.

All CLIs support:
- ✅ Multiline paste
- ✅ Code execution
- ✅ System-aware tool execution
- ✅ Conversation history
- ✅ Task queue management

Choose the one that fits your workflow! 🚀
