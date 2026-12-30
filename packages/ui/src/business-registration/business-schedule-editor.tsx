import { BusinessTimeRangeInputs } from "@aqui-suena/ui/business-registration/business-time-range-inputs";
import { nextBusinessTimeRange } from "@aqui-suena/ui/business-registration/rules/schedule";
import type { BusinessWeeklyHour } from "@aqui-suena/ui/business-registration/types";
import { useLocale } from "@aqui-suena/ui/i18n";
import { Icon } from "@aqui-suena/ui/shared";
import { FittedLabel } from "@aqui-suena/ui/shared/fitted-label";
import { Button, Text, XStack, YStack } from "tamagui";

const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;

export function BusinessScheduleEditor({
  value,
  onChange,
  error,
}: {
  readonly value: readonly BusinessWeeklyHour[];
  readonly onChange: (value: readonly BusinessWeeklyHour[]) => void;
  readonly error?: string | null;
}) {
  const { dictionary } = useLocale();

  const hasDay = (day: number): boolean => value.some((entry) => entry.day === day);

  const toggleDay = (day: number): void => {
    if (hasDay(day)) {
      onChange(value.filter((entry) => entry.day !== day));
      return;
    }

    onChange([...value, { day, open: "09:00", close: "18:00" }]);
  };

  const updateEntry = (index: number, patch: Partial<BusinessWeeklyHour>): void => {
    onChange(
      value.map((entry, entryIndex) => (entryIndex === index ? { ...entry, ...patch } : entry)),
    );
  };

  const removeEntry = (index: number): void => {
    onChange(value.filter((_, entryIndex) => entryIndex !== index));
  };

  const addRange = (day: number): void => {
    const sameDay = value.filter((entry) => entry.day === day);
    const template = sameDay.at(-1) ?? { day, open: "09:00", close: "18:00" };

    onChange([...value, { day, ...nextBusinessTimeRange(template) }]);
  };

  return (
    <YStack testID="business-schedule-editor" width="100%" gap={8}>
      <FittedLabel
        text={dictionary.businessScheduleLabel}
        maxFontSize={13}
        minFontSize={10}
        color="text"
        fontWeight="700"
      />
      <XStack testID="business-day-row" width="100%" gap={4} flexWrap="nowrap">
        {DAY_ORDER.map((day) => {
          const selected = hasDay(day);

          return (
            <Button
              key={day}
              testID={`business-day-${day}`}
              type="button"
              aria-pressed={selected}
              onPress={() => toggleDay(day)}
              flex={1}
              minW={0}
              minH={40}
              px={0}
              bg={selected ? "accent" : "surface2"}
              borderWidth={1}
              borderColor={selected ? "accent" : "borderColor"}
              rounded={12}
              items="center"
              justify="center"
            >
              <Text
                color={selected ? "onAccent" : "text"}
                fontSize={12}
                fontWeight="700"
                numberOfLines={1}
              >
                {dictionary.weekdays[day]}
              </Text>
            </Button>
          );
        })}
      </XStack>
      {DAY_ORDER.filter(hasDay).map((day) => {
        const indexed = value
          .map((entry, index) => ({ entry, index }))
          .filter(({ entry }) => entry.day === day);

        return (
          <YStack key={day} width="100%" gap={6} p={10} bg="surface2" rounded={14}>
            <Text color="text" fontSize={13} fontWeight="700">
              {dictionary.weekdays[day]}
            </Text>
            {indexed.map(({ entry, index }, rangeIndex) => (
              <XStack key={`${day}-${index}`} width="100%" gap={6} items="center">
                <XStack testID={`business-hours-${day}-range-row-${rangeIndex}`} flex={1} minW={0}>
                  <BusinessTimeRangeInputs
                    testID={`business-hours-${day}-range-${rangeIndex}`}
                    open={entry.open}
                    close={entry.close}
                    openTestID={`business-hours-${day}-open-${rangeIndex}`}
                    closeTestID={`business-hours-${day}-close-${rangeIndex}`}
                    openLabel={dictionary.businessOpenTimeLabel}
                    closeLabel={dictionary.businessCloseTimeLabel}
                    onChangeOpen={(open) => updateEntry(index, { open })}
                    onChangeClose={(close) => updateEntry(index, { close })}
                  />
                </XStack>
                <Button
                  testID={`business-hours-${day}-remove-${rangeIndex}`}
                  type="button"
                  aria-label={dictionary.businessRemoveHours}
                  width={36}
                  height={36}
                  minH={36}
                  p={0}
                  bg="transparent"
                  items="center"
                  justify="center"
                  onPress={() => removeEntry(index)}
                >
                  <Icon name="x" size={18} tone="muted" />
                </Button>
              </XStack>
            ))}
            <Button
              testID={`business-hours-${day}-add`}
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
              onPress={() => addRange(day)}
            >
              <Icon name="plus" size={16} tone="accent" />
              <Text color="accent" fontSize={12} fontWeight="700">
                {dictionary.businessAddHours}
              </Text>
            </Button>
          </YStack>
        );
      })}
      {error ? (
        <Text role="alert" color="error" fontSize={12}>
          {error}
        </Text>
      ) : null}
    </YStack>
  );
}
