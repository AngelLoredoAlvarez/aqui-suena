import { BusinessCheckbox } from "@aqui-suena/ui/business-registration/business-checkbox";
import { BusinessDateInput } from "@aqui-suena/ui/business-registration/business-date-input";
import { BusinessTimeRangeInputs } from "@aqui-suena/ui/business-registration/business-time-range-inputs";
import { nextBusinessTimeRange } from "@aqui-suena/ui/business-registration/rules/schedule";
import type {
  BusinessSpecialHour,
  BusinessTimeRange,
} from "@aqui-suena/ui/business-registration/types";
import { useLocale } from "@aqui-suena/ui/i18n";
import { Icon } from "@aqui-suena/ui/shared";
import { FittedLabel } from "@aqui-suena/ui/shared/fitted-label";
import { Button, Input, Text, XStack, YStack } from "tamagui";

const DEFAULT_SPECIAL_RANGE: BusinessTimeRange = { open: "09:00", close: "18:00" };

function RemoveButton({
  testID,
  label,
  onPress,
}: {
  readonly testID: string;
  readonly label: string;
  readonly onPress: () => void;
}) {
  return (
    <Button
      testID={testID}
      type="button"
      aria-label={label}
      width={36}
      height={36}
      minH={36}
      p={0}
      bg="transparent"
      items="center"
      justify="center"
      onPress={onPress}
    >
      <Icon name="x" size={18} tone="muted" />
    </Button>
  );
}

export function BusinessSpecialHoursEditor({
  value,
  onChange,
  error,
}: {
  readonly value: readonly BusinessSpecialHour[];
  readonly onChange: (value: readonly BusinessSpecialHour[]) => void;
  readonly error?: string | null;
}) {
  const { dictionary } = useLocale();

  const addEntry = (): void => {
    onChange([
      ...value,
      {
        date: "",
        label: "",
        closed: false,
        ranges: [{ ...DEFAULT_SPECIAL_RANGE }],
      },
    ]);
  };

  const updateEntry = (index: number, patch: Partial<BusinessSpecialHour>): void => {
    onChange(
      value.map((entry, entryIndex) => (entryIndex === index ? { ...entry, ...patch } : entry)),
    );
  };

  const removeEntry = (index: number): void => {
    onChange(value.filter((_, entryIndex) => entryIndex !== index));
  };

  const addRange = (index: number): void => {
    const entry = value[index];

    if (entry === undefined) {
      return;
    }

    const previous = entry.ranges.at(-1) ?? DEFAULT_SPECIAL_RANGE;

    updateEntry(index, {
      ranges: [...entry.ranges, nextBusinessTimeRange(previous)],
    });
  };

  const updateRange = (
    index: number,
    rangeIndex: number,
    patch: Partial<BusinessTimeRange>,
  ): void => {
    const entry = value[index];

    if (entry === undefined) {
      return;
    }

    updateEntry(index, {
      ranges: entry.ranges.map((range, currentIndex) =>
        currentIndex === rangeIndex ? { ...range, ...patch } : range,
      ),
    });
  };

  const removeRange = (index: number, rangeIndex: number): void => {
    const entry = value[index];

    if (entry === undefined) {
      return;
    }

    const ranges = entry.ranges.filter((_, currentIndex) => currentIndex !== rangeIndex);

    if (ranges.length === 0) {
      removeEntry(index);
      return;
    }

    updateEntry(index, { ranges });
  };

  return (
    <YStack testID="business-special-hours-editor" width="100%" gap={8}>
      <FittedLabel
        text={dictionary.businessSpecialHoursLabel}
        maxFontSize={13}
        minFontSize={10}
        color="text"
        fontWeight="700"
      />
      <Text color="muted" fontSize={12} lineHeight={1.4}>
        {dictionary.businessSpecialHoursHint}
      </Text>
      {value.map((entry, index) => (
        <YStack
          key={`special-${index}`}
          width="100%"
          gap={8}
          p={10}
          bg="surface2"
          rounded={14}
          borderWidth={1}
          borderColor="borderColor"
        >
          <XStack width="100%" maxW="100%" gap={8} items="flex-start">
            <YStack flex={1} minW={0} gap={4}>
              <FittedLabel text={dictionary.businessSpecialHoursNameLabel} />
              <Input
                testID={`business-special-label-${index}`}
                aria-label={dictionary.businessSpecialHoursNameLabel}
                value={entry.label}
                placeholder={dictionary.businessSpecialHoursNamePlaceholder}
                placeholderTextColor="muted"
                onChangeText={(label) => updateEntry(index, { label })}
                width="100%"
                maxW="100%"
                minW={0}
                minH={44}
                px={12}
                bg="surface"
                color="text"
                fontSize={14}
                borderWidth={1}
                borderColor="borderColor"
                rounded={12}
              />
            </YStack>
            <YStack flex={1} minW={0} gap={4}>
              <FittedLabel text={dictionary.businessSpecialHoursDateLabel} />
              <BusinessDateInput
                testID={`business-special-date-${index}`}
                label={dictionary.businessSpecialHoursDateLabel}
                value={entry.date}
                placeholder={dictionary.businessSpecialHoursDatePlaceholder}
                onChange={(date) => updateEntry(index, { date })}
              />
            </YStack>
          </XStack>
          <XStack width="100%" gap={8} items="center">
            <XStack flex={1} minW={0}>
              <BusinessCheckbox
                testID={`business-special-closed-${index}`}
                label={dictionary.businessSpecialHoursClosed}
                checked={entry.closed}
                minHeight={28}
                onToggle={() => updateEntry(index, { closed: !entry.closed })}
              />
            </XStack>
            {entry.closed ? (
              <RemoveButton
                testID={`business-special-remove-${index}`}
                label={dictionary.businessSpecialHoursRemove}
                onPress={() => removeEntry(index)}
              />
            ) : null}
          </XStack>
          {!entry.closed ? (
            <YStack width="100%" gap={6}>
              {entry.ranges.map((range, rangeIndex) => (
                <XStack
                  key={`special-${index}-range-${rangeIndex}`}
                  testID={`business-special-range-row-${index}-${rangeIndex}`}
                  width="100%"
                  maxW="100%"
                  gap={6}
                  items="center"
                >
                  <XStack flex={1} minW={0}>
                    <BusinessTimeRangeInputs
                      testID={`business-special-range-${index}-${rangeIndex}`}
                      open={range.open}
                      close={range.close}
                      openTestID={`business-special-open-${index}-${rangeIndex}`}
                      closeTestID={`business-special-close-${index}-${rangeIndex}`}
                      openLabel={dictionary.businessOpenTimeLabel}
                      closeLabel={dictionary.businessCloseTimeLabel}
                      onChangeOpen={(open) => updateRange(index, rangeIndex, { open })}
                      onChangeClose={(close) => updateRange(index, rangeIndex, { close })}
                    />
                  </XStack>
                  <RemoveButton
                    testID={`business-special-remove-${index}-${rangeIndex}`}
                    label={dictionary.businessRemoveHours}
                    onPress={() => removeRange(index, rangeIndex)}
                  />
                </XStack>
              ))}
              <Button
                testID={`business-special-add-hours-${index}`}
                type="button"
                self="flex-start"
                minH={36}
                px={10}
                gap={6}
                bg="transparent"
                borderWidth={1}
                borderColor="borderColor"
                rounded={12}
                items="center"
                justify="center"
                onPress={() => addRange(index)}
              >
                <Icon name="plus" size={16} tone="accent" />
                <Text color="accent" fontSize={12} fontWeight="700">
                  {dictionary.businessAddHours}
                </Text>
              </Button>
            </YStack>
          ) : null}
        </YStack>
      ))}
      <Button
        testID="business-special-hours-add"
        type="button"
        self="flex-start"
        minH={36}
        px={10}
        gap={6}
        bg="transparent"
        borderWidth={1}
        borderColor="borderColor"
        rounded={12}
        items="center"
        justify="center"
        onPress={addEntry}
      >
        <Icon name="plus" size={16} tone="accent" />
        <Text color="accent" fontSize={12} fontWeight="700">
          {dictionary.businessSpecialHoursAdd}
        </Text>
      </Button>
      {error ? (
        <Text role="alert" color="error" fontSize={12}>
          {error}
        </Text>
      ) : null}
    </YStack>
  );
}
