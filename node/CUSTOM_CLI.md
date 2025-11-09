# Custom AI Assistant CLI

A beautiful, intuitive CLI experience for multimodal AI interactions with seamless text and image handling.

## ✨ Features

### 🎨 Beautiful Interface
- **Colored output** for better readability
- **Clear visual separators** between messages
- **Styled headers and prompts**
- **Rich formatting** for different message types

### 📝 Seamless Multiline Support
- **Just paste** - no delimiters needed!
- **Automatic detection** of pasted content
- **Visual feedback** showing line count
- **Preserves formatting** and line breaks

### 🖼️ Advanced Image Handling
- **Attach images** before sending: `/attach <path>`
- **View attachments**: `/images`
- **Auto-clear** after sending
- **File size display**
- **Multiple images** in one message

### 🛠️ Rich Commands
All commands start with `/`:
- `/attach <file>` - Attach an image
- `/images` - List attached images
- `/clear` - Clear all attachments
- `/status` - Show agent status
- `/queue` - Show task queue
- `/tools` - List available tools
- `/reset` - Reset conversation
- `/help` - Show help
- `/exit` or `/quit` - Exit the CLI

## 🚀 Quick Start

### Run the Custom CLI
```bash
npm run custom
```

### Example Session

```
╔═══════════════════════════════════════════════════════════════╗
║              🤖 CUSTOM AI ASSISTANT CLI                       ║
╠═══════════════════════════════════════════════════════════════╣
║  Multimodal AI Agent - Paste text, attach images, get help    ║
╚═══════════════════════════════════════════════════════════════╝

💡 Tips:
  • Just paste your text directly (multiline supported)
  • Type /attach <file.png> to attach images
  • Type /images to see attached images
  • Type /clear to remove all attachments
  • Type /help for all commands

💬 You: Hello! Can you help me with some code?

⚙️  Processing...

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🤖 Assistant:

Of course! I'd be happy to help you with your code. What would you like
assistance with?

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

💬 You: [paste the following code]
function fibonacci(n) {
  if (n <= 1) return n;
  return fibonacci(n-1) + fibonacci(n-2);
}

📋 Pasted 4 lines
⚙️  Processing...

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🤖 Assistant:

This is a recursive Fibonacci implementation. Here's an analysis:

**Current Implementation:**
- Time Complexity: O(2^n) - exponential
- Space Complexity: O(n) - call stack depth

**Suggested Optimization:**
[Agent provides optimized version with memoization]

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

💬 You: /attach ./screenshot.png
✅ Image attached: screenshot.png (234.5 KB)

💬 You: What's in this screenshot?
🖼️  Including 1 image(s)
⚙️  Processing...

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🤖 Assistant:

Looking at your screenshot, I can see...

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📎 Attachments cleared

💬 You: /exit
👋 Goodbye!
```

## 📖 Usage Guide

### Sending Messages

#### Single Line
Just type and press Enter:
```
💬 You: What is the weather like?
```

#### Multiple Lines (Paste)
Copy your text and paste it directly:
```
💬 You: [paste]
Please review this code:

def hello():
    print("Hello, World!")

Is this good practice?
```

The CLI automatically detects the paste and shows:
```
📋 Pasted 6 lines
```

### Working with Images

#### Attach an Image
```
💬 You: /attach ./screenshots/error.png
✅ Image attached: error.png (145.2 KB)
```

#### View Attached Images
```
💬 You: /images

📎 Attached Images (2):
  1. error.png - 145.2 KB
     ./screenshots/error.png
  2. diagram.jpg - 523.1 KB
     ./assets/diagram.jpg
```

#### Send Message with Images
```
💬 You: Can you analyze these images?
🖼️  Including 2 image(s)
⚙️  Processing...
```

After sending, attachments are automatically cleared.

#### Clear Attachments Without Sending
```
💬 You: /clear
✅ Cleared 2 attachment(s)
```

### Agent Commands

#### Check Status
```
💬 You: /status

📊 Agent Status:
  State: idle
  Messages: 12
  Tasks Created: 5
  Tasks Completed: 5
```

#### View Task Queue
```
💬 You: /queue

📋 Task Queue:
  Pending: 0
  In Progress: 0
  Completed: 3
```

#### Reset Conversation
```
💬 You: /reset
✅ Conversation reset
```

## 🎯 Key Advantages

### vs Regular CLI
| Feature | Regular CLI | Custom CLI |
|---------|-------------|------------|
| Multiline input | Type ``` delimiter | Just paste |
| Image attachment | Include in message | `/attach` command |
| Visual feedback | Minimal | Rich colors & formatting |
| Image preview | No | Shows size & name |
| Error messages | Plain text | Colored with icons |
| Help system | Basic | Comprehensive `/help` |

### Design Principles

1. **Simplicity**: No need to remember delimiters or special syntax
2. **Clarity**: Color-coded messages and clear separators
3. **Efficiency**: Attach images before sending, reuse them across messages
4. **Feedback**: Visual indicators for every action
5. **Forgiveness**: Easy to clear attachments or reset

## 🔧 Customization

The CLI is built with customization in mind. You can modify:

### Colors
Edit the `colors` object in [src/runners/customCLI.ts](src/runners/customCLI.ts:17-36):
```typescript
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  // ... customize your color scheme
};
```

### Prompts
Change the prompt style:
```typescript
prompt: colors.green + '💬 You: ' + colors.reset,
```

### Paste Detection
Adjust timing thresholds:
```typescript
const PASTE_THRESHOLD = 50; // ms between lines
const PASTE_PROCESSING_DELAY = 100; // ms to wait after paste
```

## 📚 Technical Details

### Architecture
```
User Input
    ↓
Paste Detection (timing-based)
    ↓
Command Router
    ├─ /commands → Execute command
    └─ messages → Process with agent
    ↓
Multimodal Parser
    ├─ Attached images
    └─ Detected images in text
    ↓
Agent Processing
    ↓
Formatted Response
```

### Image Handling Flow
```
/attach command
    ↓
Check file exists
    ↓
Process image (base64 encode)
    ↓
Store in attachedImages[]
    ↓
Show confirmation
    ↓
(User sends message)
    ↓
Include all attachments
    ↓
Clear attachments
```

### Paste Detection
```
Line event
    ↓
Check timing since last line
    ↓
< 50ms? → Add to paste buffer
    ↓
Wait 100ms after last line
    ↓
Process complete paste
```

## 🐛 Troubleshooting

### Images Not Attaching
- Check file path is correct
- Ensure file exists: `ls <path>`
- Supported formats: JPG, PNG, GIF, WebP, BMP

### Paste Not Detected
- Make sure lines arrive quickly (< 50ms apart)
- If detection fails, you can still type multiline by pressing Enter between lines
- Try pasting smaller chunks

### Colors Not Showing
- Ensure your terminal supports ANSI colors
- Try a different terminal (Windows Terminal, iTerm2, etc.)

## 🎨 Examples

### Code Review Session
```
💬 You: /attach ./code.ts
✅ Image attached: code.ts (12.3 KB)

💬 You: [paste code snippet]
💬 You: Please review this code and the screenshot showing the error

🖼️  Including 1 image(s)
📋 Pasted 15 lines
⚙️  Processing...
```

### Debug Session with Multiple Images
```
💬 You: /attach ./error1.png
💬 You: /attach ./error2.png
💬 You: /attach ./network_log.png
💬 You: /images

📎 Attached Images (3):
  1. error1.png - 234.5 KB
  2. error2.png - 189.2 KB
  3. network_log.png - 456.7 KB

💬 You: Help me debug this issue. Here are three screenshots showing the progression.

🖼️  Including 3 image(s)
```

## 🚀 Next Steps

Try it out:
```bash
npm run custom
```

Then experiment with:
1. Pasting code snippets
2. Attaching images
3. Using `/help` to explore commands
4. Combining text + images in messages

Enjoy your enhanced CLI experience! 🎉
