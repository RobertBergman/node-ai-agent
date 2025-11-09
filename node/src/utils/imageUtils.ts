/**
 * Image Utilities for Multimodal Input
 *
 * Handles image file reading, base64 encoding, and format detection
 */

import { readFile, access } from 'fs/promises';
import { extname } from 'path';

export interface ImageData {
  url: string; // data URI or URL
  detail?: 'auto' | 'low' | 'high';
}

/**
 * Check if a string is a file path
 */
export async function isFilePath(input: string): Promise<boolean> {
  try {
    await access(input);
    return true;
  } catch {
    return false;
  }
}

/**
 * Check if a string is a base64 data URI
 */
export function isDataURI(input: string): boolean {
  return input.startsWith('data:image/');
}

/**
 * Check if a string is an HTTP(S) URL
 */
export function isHttpUrl(input: string): boolean {
  return input.startsWith('http://') || input.startsWith('https://');
}

/**
 * Get MIME type from file extension
 */
function getMimeType(filepath: string): string {
  const ext = extname(filepath).toLowerCase();
  const mimeTypes: Record<string, string> = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.bmp': 'image/bmp',
  };
  return mimeTypes[ext] || 'image/jpeg';
}

/**
 * Read an image file and convert to base64 data URI
 */
export async function readImageAsDataURI(filepath: string): Promise<string> {
  const buffer = await readFile(filepath);
  const base64 = buffer.toString('base64');
  const mimeType = getMimeType(filepath);
  return `data:${mimeType};base64,${base64}`;
}

/**
 * Process image input and convert to a format suitable for the API
 * Handles:
 * - File paths (converts to data URI)
 * - Data URIs (returns as-is)
 * - HTTP URLs (returns as-is)
 */
export async function processImageInput(input: string): Promise<ImageData | null> {
  // Check if it's already a data URI
  if (isDataURI(input)) {
    return { url: input };
  }

  // Check if it's an HTTP URL
  if (isHttpUrl(input)) {
    return { url: input };
  }

  // Check if it's a file path
  if (await isFilePath(input)) {
    try {
      const dataURI = await readImageAsDataURI(input);
      return { url: dataURI };
    } catch (error) {
      console.error(`Failed to read image file: ${error instanceof Error ? error.message : String(error)}`);
      return null;
    }
  }

  return null;
}

/**
 * Detect if input contains image references
 * Returns array of detected image paths/URLs
 */
export function detectImageReferences(input: string): string[] {
  const images: string[] = [];

  // Match file paths (common image extensions)
  const filePathPattern = /(?:^|\s)([^\s]+\.(?:jpg|jpeg|png|gif|webp|bmp))(?:\s|$)/gi;
  let match;
  while ((match = filePathPattern.exec(input)) !== null) {
    images.push(match[1]);
  }

  // Match HTTP URLs
  const urlPattern = /https?:\/\/[^\s]+\.(?:jpg|jpeg|png|gif|webp|bmp)/gi;
  while ((match = urlPattern.exec(input)) !== null) {
    images.push(match[0]);
  }

  return images;
}

/**
 * Parse multimodal input (text with embedded image references)
 * Returns text content and array of image URLs
 */
export async function parseMultimodalInput(input: string): Promise<{
  text: string;
  images: ImageData[];
}> {
  const detectedImages = detectImageReferences(input);
  const images: ImageData[] = [];

  // Process detected images
  for (const imgRef of detectedImages) {
    const imageData = await processImageInput(imgRef);
    if (imageData) {
      images.push(imageData);
    }
  }

  // Remove image references from text
  let text = input;
  for (const imgRef of detectedImages) {
    text = text.replace(imgRef, '').trim();
  }

  return { text, images };
}

/**
 * Create multimodal content parts for OpenAI API
 */
export function createMultimodalContent(text: string, images: ImageData[]): Array<{ type: 'text' | 'image_url'; text?: string; image_url?: { url: string; detail?: string } }> {
  const parts: Array<{ type: 'text' | 'image_url'; text?: string; image_url?: { url: string; detail?: string } }> = [];

  if (text.trim()) {
    parts.push({ type: 'text', text });
  }

  for (const image of images) {
    parts.push({
      type: 'image_url',
      image_url: {
        url: image.url,
        detail: image.detail || 'auto',
      },
    });
  }

  return parts;
}
