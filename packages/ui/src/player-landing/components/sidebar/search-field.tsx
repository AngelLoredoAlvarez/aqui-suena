import { useLocale } from "@aqui-suena/ui/i18n";
import { Icon } from "@aqui-suena/ui/shared";
import { Button, Input, XStack } from "tamagui";

export function SearchField({
  value,
  onChange,
  onClear,
}: {
  value: string;
  onChange: (value: string) => void;
  onClear: () => void;
}) {
  const { dictionary } = useLocale();

  return (
    <XStack
      items="center"
      gap={8}
      height={48}
      px={14}
      bg="surface2"
      borderWidth={2}
      borderColor="accent"
      rounded={999}
    >
      <Icon name="search" size={20} tone="muted" />
      <Input
        testID="sidebar-search-input"
        aria-label={dictionary.searchBusinessesAria}
        placeholder={dictionary.searchPlaceholder}
        value={value}
        onChangeText={onChange}
        flex={1}
        height={44}
        minW={0}
        bg="transparent"
        color="text"
        fontSize={15}
        borderWidth={0}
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
          onPress={onClear}
        >
          <Icon name="x" size={20} tone="muted" />
        </Button>
      ) : null}
    </XStack>
  );
}
