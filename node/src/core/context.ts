/**
 * Conversation context management.
 *
 * SRP (Single Responsibility Principle):
 * - This class has ONE job: manage conversation history
 * - It's just a wrapper around a list of messages that creates the "conversation illusion"
 */

import type { ChatCompletionMessageParam, ChatCompletionContentPart } from 'openai/resources/chat/completions';

export type MessageContent = string | ChatCompletionContentPart[];

/**
 * SRP: Manages conversation history
 *
 * The "context window" is just a list of messages.
 * The LLM is stateless - we create the illusion of memory
 * by replaying the full history with each call.
 *
 * Now supports multimodal messages (text + images)
 */
export class ConversationContext {
  private messages: ChatCompletionMessageParam[] = [];

  /** Add a user message (supports text or multimodal content) */
  addUserMessage(content: MessageContent): void {
    this.messages.push({ role: 'user', content });
  }

  /** Add a multimodal user message with text and images */
  addMultimodalMessage(parts: ChatCompletionContentPart[]): void {
    this.messages.push({ role: 'user', content: parts });
  }

  /** Add an image to the last user message (or create new message) */
  addImageToLastMessage(imageUrl: string, detail: 'auto' | 'low' | 'high' = 'auto'): void {
    const lastMessage = this.messages[this.messages.length - 1];

    if (lastMessage && lastMessage.role === 'user') {
      // Convert string content to array if needed
      if (typeof lastMessage.content === 'string') {
        lastMessage.content = [
          { type: 'text', text: lastMessage.content },
          { type: 'image_url', image_url: { url: imageUrl, detail } },
        ];
      } else if (Array.isArray(lastMessage.content)) {
        lastMessage.content.push({
          type: 'image_url',
          image_url: { url: imageUrl, detail },
        });
      }
    } else {
      // Create new message with just the image
      this.messages.push({
        role: 'user',
        content: [{ type: 'image_url', image_url: { url: imageUrl, detail } }],
      });
    }
  }

  /** Add an assistant message */
  addAssistantMessage(message: ChatCompletionMessageParam): void {
    this.messages.push(message);
  }

  /** Add a tool execution result */
  addToolResult(toolCallId: string, name: string, content: string): void {
    this.messages.push({
      role: 'tool',
      tool_call_id: toolCallId,
      content,
    });
  }

  /** Get all messages */
  getMessages(): ChatCompletionMessageParam[] {
    return this.messages;
  }
}
