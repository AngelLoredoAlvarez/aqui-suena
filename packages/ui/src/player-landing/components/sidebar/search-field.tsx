import { useLocale } from "@aqui-suena/ui/i18n";
import { Icon } from "@aqui-suena/ui/shared";
import { useRef, useState } from "react";
import { Button, Input, type TamaguiElement, XStack } from "tamagui";

export function SearchField({
  value,
  onChange,
  onClear,
  onFocus,
  onBlur,
}: {
  value: string;
  onChange: (value: string) => void;
  onClear: () => void;
  onFocus?: () => void;
  onBlur?: () => void;
}) {
  const { dictionary } = useLocale();
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<TamaguiElement>(null);

  const clear = (): void => {
    onClear();
    (inputRef.current as unknown as { focus?: () => void } | null)?.focus?.();
  };

  return (
    <XStack
      items="center"
      gap={8}
      height={48}
      px={14}
      bg="surface2"
      borderWidth={2}
      borderColor={focused ? "accent" : "borderColor"}
      rounded={999}
    >
      <Icon name="search" size={20} tone="muted" />
      <Input
        ref={inputRef}
        testID="sidebar-search-input"
        aria-label={dictionary.searchBusinessesAria}
        placeholder={dictionary.searchPlaceholder}
        placeholderTextColor="muted"
        value={value}
        onChangeText={onChange}
        onFocus={() => {
          setFocused(true);
          onFocus?.();
        }}
        onBlur={() => {
          setFocused(false);
          onBlur?.();
        }}
        flex={1}
        height={44}
        minW={0}
        bg="transparent"
        color="text"
        fontSize={15}
        borderWidth={0}
        rounded={0}
        className="search-field-input"
      />
      {value.length > 0 ? (
        <Button
          testID="sidebar-search-clear"
          type="button"
          aria-label={dictionary.clearSearch}
          bg="transparent"
          borderWidth={0}
          p={0}
          minH={32}
          minW={32}
          items="center"
          justify="center"
          onPress={clear}
        >
          <Icon name="x" size={20} tone="muted" />
        </Button>
      ) : null}
    </XStack>
  );
}
