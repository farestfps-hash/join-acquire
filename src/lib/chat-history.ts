export type HistoryMessage = { role: 'user' | 'assistant'; content: string };
/** Keep the visible transcript unchanged; send a bounded, user-led context window. */
export function chatHistory<T extends HistoryMessage>(messages: readonly T[]): T[] {
  const tail = messages.filter(message => message.content.trim()).slice(-20);
  const start = tail.findIndex(message => message.role === 'user');
  return start < 0 ? [] : tail.slice(start);
}