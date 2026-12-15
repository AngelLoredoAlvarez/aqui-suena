import { SupportSuggestionButton } from "@aqui-suena/ui/support-chat/components/support-suggestion-button";
import type { ChatSuggestion } from "@aqui-suena/ui/support-chat/hooks/use-support-chat";
import { XStack } from "tamagui";

export type SupportReplySuggestionsProps = {
  readonly suggestions: readonly ChatSuggestion[];
  readonly label: string;
  readonly disabled?: boolean;
  readonly onSelect: (query: string) => void;
};

export function SupportReplySuggestions({
  suggestions,
  label,
  disabled = false,
  onSelect,
}: SupportReplySuggestionsProps) {
  if (suggestions.length === 0) {
    return null;
  }

  return (
    <XStack
      testID="support-chat-reply-suggestions"
      role="group"
      aria-label={label}
      self="flex-start"
      maxW="100%"
      mt={-4}
      gap={8}
      flexWrap="wrap"
      items="flex-start"
    >
      {suggestions.map((suggestion, index) => (
        <SupportSuggestionButton
          key={`${suggestion.kind}-${suggestion.query}-${index}`}
          testID={`support-chat-reply-suggestion-${index}`}
          label={suggestion.label}
          disabled={disabled}
          wrap
          onPress={() => onSelect(suggestion.query)}
        />
      ))}
    </XStack>
  );
}
