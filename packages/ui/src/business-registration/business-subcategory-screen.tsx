import type { BusinessSubcategory } from "@aqui-suena/api/categories";
import { isRegistrationBusinessSubcategory } from "@aqui-suena/api/categories";
import type { AuthVariant } from "@aqui-suena/ui/auth/types";
import { businessSubcategoryOptions } from "@aqui-suena/ui/business-registration/business-category-screen";
import { BusinessContinueButton } from "@aqui-suena/ui/business-registration/business-continue-button";
import { BusinessFormAlert } from "@aqui-suena/ui/business-registration/business-form-alert";
import { BusinessOptionCard } from "@aqui-suena/ui/business-registration/business-option-card";
import { BusinessScreenLayout } from "@aqui-suena/ui/business-registration/business-registration-layout";
import { validateBusinessCategorySelection } from "@aqui-suena/ui/business-registration/rules/business-registration-validation";
import type { BusinessRegistrationStepTab } from "@aqui-suena/ui/business-registration/step-navigation";
import type { BusinessCategoryStepErrors } from "@aqui-suena/ui/business-registration/types";
import { useLocale } from "@aqui-suena/ui/i18n";
import { FittedLabel } from "@aqui-suena/ui/shared/fitted-label";
import { useState } from "react";
import { Text, XStack, YStack } from "tamagui";

function chunks<T>(items: readonly T[], size: number): T[][] {
  const rows: T[][] = [];

  for (let index = 0; index < items.length; index += size) {
    rows.push(items.slice(index, index + size));
  }

  return rows;
}

export function BusinessSubcategoryScreen({
  variant,
  category,
  initialSubcategory = null,
  onSubmit,
  onDraftChange,
  tabs,
  onSelectStep,
}: {
  variant: AuthVariant;
  category: "trades" | "professional";
  initialSubcategory?: BusinessSubcategory | null;
  onSubmit?: (value: { subcategory: BusinessSubcategory }) => void;
  onDraftChange?: (value: { subcategory: BusinessSubcategory | null }) => void;
  tabs?: readonly BusinessRegistrationStepTab[];
  onSelectStep?: (tab: BusinessRegistrationStepTab) => void;
}) {
  const { dictionary } = useLocale();
  const options = businessSubcategoryOptions(category);
  const [subcategory, setSubcategory] = useState<BusinessSubcategory | null>(
    initialSubcategory !== null && isRegistrationBusinessSubcategory(initialSubcategory)
      ? initialSubcategory
      : null,
  );
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<BusinessCategoryStepErrors>({});

  const checkErrors = (nextSubcategory: BusinessSubcategory | null): BusinessCategoryStepErrors =>
    validateBusinessCategorySelection({
      category,
      subcategory: nextSubcategory,
      categoryOther: null,
      subcategoryOther: null,
    });

  const selectSubcategory = (next: BusinessSubcategory): void => {
    if (!isRegistrationBusinessSubcategory(next)) {
      return;
    }

    setSubcategory(next);
    onDraftChange?.({ subcategory: next });

    if (submitted) {
      setErrors(checkErrors(next));
    } else {
      setErrors({});
    }
  };

  const continueAction = (): void => {
    const nextErrors = checkErrors(subcategory);
    setErrors(nextErrors);
    setSubmitted(true);

    if (Object.keys(nextErrors).length > 0 || subcategory === null) {
      return;
    }

    onSubmit?.({ subcategory });
  };

  const title =
    category === "trades" ? dictionary.businessTradeTitle : dictionary.businessProfessionalTitle;
  const intro =
    category === "trades" ? dictionary.businessTradeIntro : dictionary.businessProfessionalIntro;
  const stepLabel =
    category === "trades" ? dictionary.businessStepTrade : dictionary.businessStepProfessional;
  const alertMessage =
    errors.subcategory === "required" ? dictionary.businessSubcategoryRequired : null;

  return (
    <BusinessScreenLayout
      variant={variant}
      testID="business-subcategory-screen"
      step={1}
      stepLabel={stepLabel}
      tabs={tabs}
      onSelectStep={onSelectStep}
    >
      <YStack width="100%" gap={10}>
        <FittedLabel
          text={title}
          maxFontSize={variant === "mobile" ? 22 : 24}
          minFontSize={16}
          color="text"
          fontWeight="700"
        />
        <Text color="muted" fontSize={14} lineHeight={1.4}>
          {intro}
        </Text>
        <YStack width="100%" gap={10}>
          {chunks(options, 2).map((row, rowIndex) => (
            <XStack key={rowIndex} width="100%" gap={10} items="stretch">
              {row.map((item) => (
                <BusinessOptionCard
                  key={item}
                  testID={`business-subcategory-${item}`}
                  label={dictionary.category(item)}
                  hint={dictionary.businessCategoryHint(item)}
                  selected={subcategory === item}
                  onPress={() => selectSubcategory(item)}
                  initial={dictionary.category(item).slice(0, 1).toUpperCase()}
                />
              ))}
              {row.length === 1 ? <YStack flex={1} /> : null}
            </XStack>
          ))}
        </YStack>
        <BusinessFormAlert message={alertMessage} />
        <BusinessContinueButton label={dictionary.businessContinue} onPress={continueAction} />
      </YStack>
    </BusinessScreenLayout>
  );
}
