import type { BusinessSubcategory } from "@aqui-suena/api/categories";
import { isOtherSubcategory } from "@aqui-suena/api/categories";
import type { AuthVariant } from "@aqui-suena/ui/auth/types";
import { businessSubcategoryOptions } from "@aqui-suena/ui/business-registration/business-category-screen";
import { BusinessContinueButton } from "@aqui-suena/ui/business-registration/business-continue-button";
import { BusinessField } from "@aqui-suena/ui/business-registration/business-field";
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
  initialOther = "",
  onSubmit,
  onDraftChange,
  tabs,
  onSelectStep,
}: {
  variant: AuthVariant;
  category: "trades" | "professional";
  initialSubcategory?: BusinessSubcategory | null;
  initialOther?: string;
  onSubmit?: (value: { subcategory: BusinessSubcategory; subcategoryOther: string | null }) => void;
  onDraftChange?: (value: {
    subcategory: BusinessSubcategory | null;
    subcategoryOther: string;
  }) => void;
  tabs?: readonly BusinessRegistrationStepTab[];
  onSelectStep?: (tab: BusinessRegistrationStepTab) => void;
}) {
  const { dictionary } = useLocale();
  const options = businessSubcategoryOptions(category);
  const [subcategory, setSubcategory] = useState<BusinessSubcategory | null>(initialSubcategory);
  const [other, setOther] = useState(initialOther);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<BusinessCategoryStepErrors>({});

  const checkErrors = (
    nextSubcategory: BusinessSubcategory | null,
    nextOther: string,
  ): BusinessCategoryStepErrors =>
    validateBusinessCategorySelection({
      category,
      subcategory: nextSubcategory,
      categoryOther: null,
      subcategoryOther: nextOther.trim().length > 0 ? nextOther : null,
    });

  const selectSubcategory = (next: BusinessSubcategory): void => {
    setSubcategory(next);
    onDraftChange?.({ subcategory: next, subcategoryOther: other });

    if (submitted) {
      setErrors(checkErrors(next, other));
    } else {
      setErrors({});
    }
  };

  const continueAction = (): void => {
    const nextErrors = checkErrors(subcategory, other);
    setErrors(nextErrors);
    setSubmitted(true);

    if (Object.keys(nextErrors).length > 0 || subcategory === null) {
      return;
    }

    onSubmit?.({
      subcategory,
      subcategoryOther: isOtherSubcategory(subcategory) ? other.trim() : null,
    });
  };

  const title =
    category === "trades" ? dictionary.businessTradeTitle : dictionary.businessProfessionalTitle;
  const intro =
    category === "trades" ? dictionary.businessTradeIntro : dictionary.businessProfessionalIntro;
  const stepLabel =
    category === "trades" ? dictionary.businessStepTrade : dictionary.businessStepProfessional;
  const otherLabel =
    category === "trades"
      ? dictionary.businessOtherTradeLabel
      : dictionary.businessOtherProfessionalLabel;
  let otherError: string | null = null;

  if (errors.subcategoryOther === "required") {
    otherError =
      category === "trades"
        ? dictionary.businessOtherTradeRequired
        : dictionary.businessOtherProfessionalRequired;
  }

  const alertMessage =
    errors.subcategory === "required" ? dictionary.businessSubcategoryRequired : otherError;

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
        {subcategory !== null && isOtherSubcategory(subcategory) ? (
          <BusinessField
            testID="business-other-subcategory"
            label={otherLabel}
            value={other}
            onChangeText={(value) => {
              setOther(value);
              onDraftChange?.({ subcategory, subcategoryOther: value });
              if (submitted) {
                setErrors(checkErrors(subcategory, value));
              }
            }}
            error={otherError}
          />
        ) : null}
        <BusinessFormAlert message={alertMessage} />
        <BusinessContinueButton label={dictionary.businessContinue} onPress={continueAction} />
      </YStack>
    </BusinessScreenLayout>
  );
}
