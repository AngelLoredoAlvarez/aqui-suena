import {
  type BusinessCategory,
  isRegistrationBusinessCategory,
  REGISTRATION_BUSINESS_CATEGORIES,
  registrationSubcategoriesFor,
} from "@aqui-suena/api/categories";
import type { AuthVariant } from "@aqui-suena/ui/auth/types";
import { BusinessContinueButton } from "@aqui-suena/ui/business-registration/business-continue-button";
import { BusinessFormAlert } from "@aqui-suena/ui/business-registration/business-form-alert";
import { BusinessOptionCard } from "@aqui-suena/ui/business-registration/business-option-card";
import { BusinessScreenLayout } from "@aqui-suena/ui/business-registration/business-registration-layout";
import { validateBusinessCategorySelection } from "@aqui-suena/ui/business-registration/rules/business-registration-validation";
import type { BusinessRegistrationStepTab } from "@aqui-suena/ui/business-registration/step-navigation";
import type { BusinessCategoryStepErrors } from "@aqui-suena/ui/business-registration/types";
import { useLocale } from "@aqui-suena/ui/i18n";
import type { IconName } from "@aqui-suena/ui/shared";
import { FittedLabel } from "@aqui-suena/ui/shared/fitted-label";
import { useState } from "react";
import { Text, XStack, YStack } from "tamagui";

const CATEGORY_ICONS: Record<BusinessCategory, IconName> = {
  food: "utensils",
  beverages: "cup-soda",
  health: "plus",
  "auto-parts": "wrench",
  hardware: "hammer",
  computing: "monitor",
  clothing: "shirt",
  beauty: "sparkles",
  trades: "wrench",
  professional: "briefcase",
  other: "more-horizontal",
};

function chunks<T>(items: readonly T[], size: number): T[][] {
  const rows: T[][] = [];

  for (let index = 0; index < items.length; index += size) {
    rows.push(items.slice(index, index + size));
  }

  return rows;
}

export function BusinessCategoryScreen({
  variant,
  initialCategory = null,
  onSubmit,
  onOpenSubcategory,
  onDraftChange,
  tabs,
  onSelectStep,
}: {
  variant: AuthVariant;
  initialCategory?: BusinessCategory | null;
  onSubmit?: (value: { category: BusinessCategory }) => void;
  onOpenSubcategory?: (category: "trades" | "professional") => void;
  onDraftChange?: (value: { category: BusinessCategory | null }) => void;
  tabs?: readonly BusinessRegistrationStepTab[];
  onSelectStep?: (tab: BusinessRegistrationStepTab) => void;
}) {
  const { dictionary } = useLocale();
  const [category, setCategory] = useState<BusinessCategory | null>(
    initialCategory !== null && isRegistrationBusinessCategory(initialCategory)
      ? initialCategory
      : null,
  );
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<BusinessCategoryStepErrors>({});

  const checkErrors = (nextCategory: BusinessCategory | null): BusinessCategoryStepErrors => {
    if (nextCategory === null || !isRegistrationBusinessCategory(nextCategory)) {
      return { category: "required" };
    }

    if (nextCategory === "trades" || nextCategory === "professional") {
      return {};
    }

    return validateBusinessCategorySelection({
      category: nextCategory,
      subcategory: null,
      categoryOther: null,
      subcategoryOther: null,
    });
  };

  const selectCategory = (next: BusinessCategory): void => {
    if (!isRegistrationBusinessCategory(next)) {
      return;
    }

    setCategory(next);
    setErrors({});
    onDraftChange?.({ category: next });

    if (next === "trades" || next === "professional") {
      onOpenSubcategory?.(next);
      return;
    }

    if (submitted) {
      setErrors(checkErrors(next));
    }
  };

  const continueAction = (): void => {
    const nextErrors = checkErrors(category);
    setErrors(nextErrors);
    setSubmitted(true);

    if (Object.keys(nextErrors).length > 0 || category === null) {
      return;
    }

    if (category === "trades" || category === "professional") {
      onOpenSubcategory?.(category);
      return;
    }

    onSubmit?.({ category });
  };

  let alertMessage: string | null = null;

  if (errors.category === "required") {
    alertMessage = dictionary.businessCategoryRequired;
  }

  const activeCategory = category;

  return (
    <BusinessScreenLayout
      variant={variant}
      testID="business-category-screen"
      step={1}
      stepLabel={dictionary.businessStepCategory}
      tabs={tabs}
      onSelectStep={onSelectStep}
    >
      <YStack width="100%" gap={10}>
        <FittedLabel
          text={dictionary.businessCategoryTitle}
          maxFontSize={variant === "mobile" ? 22 : 24}
          minFontSize={16}
          color="text"
          fontWeight="700"
        />
        <Text color="muted" fontSize={14} lineHeight={1.4}>
          {dictionary.businessCategoryIntro}
        </Text>
        <YStack width="100%" gap={10}>
          {chunks(REGISTRATION_BUSINESS_CATEGORIES, 2).map((row, rowIndex) => (
            <XStack key={rowIndex} width="100%" gap={10} items="stretch">
              {row.map((item) => (
                <BusinessOptionCard
                  key={item}
                  testID={`business-category-${item}`}
                  label={dictionary.category(item)}
                  hint={dictionary.businessCategoryHint(item)}
                  selected={activeCategory === item}
                  onPress={() => selectCategory(item)}
                  icon={CATEGORY_ICONS[item]}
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

export function businessSubcategoryOptions(category: "trades" | "professional") {
  return registrationSubcategoriesFor(category);
}
