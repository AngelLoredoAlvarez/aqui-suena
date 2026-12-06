export const MAX_CONTEXT_MESSAGES = 12;
export const MAX_CONTEXT_CHARACTERS = 4_000;

export type ConversationContextMessage = {
  readonly role: "user" | "assistant";
  readonly content: string;
};

export type StoredConversationMessage = ConversationContextMessage & {
  readonly id?: string;
};

export function buildConversationContext(
  messages: readonly StoredConversationMessage[],
): ConversationContextMessage[] {
  const context = messages
    .slice(-MAX_CONTEXT_MESSAGES)
    .map((message) => ({ role: message.role, content: message.content }));

  let characters = context.reduce((total, message) => total + message.content.length, 0);

  while (characters > MAX_CONTEXT_CHARACTERS && context.length > 1) {
    const removed = context.shift();

    characters -= removed?.content.length ?? 0;
  }

  if (context.length === 1 && characters > MAX_CONTEXT_CHARACTERS) {
    const [only] = context;

    if (only !== undefined) {
      context[0] = { role: only.role, content: only.content.slice(0, MAX_CONTEXT_CHARACTERS) };
    }
  }

  return context;
}
