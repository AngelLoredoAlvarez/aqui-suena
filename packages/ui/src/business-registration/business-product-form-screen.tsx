import type { BusinessCategory } from "@aqui-suena/api/categories";
import {
  BUSINESS_PRODUCT_ALLERGENS,
  BUSINESS_PRODUCT_CONDITIONS,
  type BusinessProductCondition,
  businessProductTemplate,
} from "@aqui-suena/api/client/business-catalog";
import { type PlanId, planOffer } from "@aqui-suena/api/client/plans";
import { AuthScreenLayout } from "@aqui-suena/ui/auth/auth-screen-layout";
import type { AuthVariant } from "@aqui-suena/ui/auth/types";
import { BusinessCatalogPhotoPicker } from "@aqui-suena/ui/business-registration/business-catalog-photo-picker";
import { BusinessChoiceChip } from "@aqui-suena/ui/business-registration/business-chip";
import { BusinessContinueButton } from "@aqui-suena/ui/business-registration/business-continue-button";
import { BusinessField } from "@aqui-suena/ui/business-registration/business-field";
import { BusinessOwnershipCard } from "@aqui-suena/ui/business-registration/business-ownership-card";
import { BusinessTagEditor } from "@aqui-suena/ui/business-registration/business-tag-editor";
import {
  createEmptyBusinessProduct,
  formatBusinessPriceInput,
  parseBusinessPriceCents,
  sanitizeBusinessPriceInput,
} from "@aqui-suena/ui/business-registration/catalog";
import type {
  BusinessMediaPicker,
  BusinessMediaSelection,
} from "@aqui-suena/ui/business-registration/media";
import {
  type BusinessProductFieldErrors,
  validateBusinessProductForm,
} from "@aqui-suena/ui/business-registration/rules/business-catalog-validation";
import type { BusinessDraftProduct } from "@aqui-suena/ui/business-registration/types";
import { useLocale } from "@aqui-suena/ui/i18n";
import { Icon } from "@aqui-suena/ui/shared";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { type ReactNode, useState } from "react";
import { Button, Text, XStack, YStack } from "tamagui";

function productFormCardWidth(variant: AuthVariant): number | undefined {
  if (variant === "tablet") {
    return 880;
  }

  return variant === "web" ? 920 : undefined;
}

function conditionLabel(
  condition: BusinessProductCondition,
  dictionary: ReturnType<typeof useLocale>["dictionary"],
): string {
  if (condition === "new") {
    return dictionary.businessProductConditionNew;
  }

  return condition === "used"
    ? dictionary.businessProductConditionUsed
    : dictionary.businessProductConditionRebuilt;
}

function initialProductState(
  initialProduct: BusinessDraftProduct | null | undefined,
  category: BusinessCategory | null,
): BusinessDraftProduct {
  const template = businessProductTemplate(category);

  if (initialProduct === null || initialProduct === undefined) {
    return createEmptyBusinessProduct(category);
  }

  return {
    ...initialProduct,
    ingredients: [...initialProduct.ingredients],
    allergens: [...initialProduct.allergens],
    compatibility: [...initialProduct.compatibility],
    condition:
      template === "auto-parts" ? (initialProduct.condition ?? "new") : initialProduct.condition,
  };
}

function uniqueTrimmed(values: readonly string[]): string[] {
  return [...new Set(values.map((value) => value.trim()).filter((value) => value.length > 0))];
}

function prepareProduct(
  product: BusinessDraftProduct,
  category: BusinessCategory | null,
  priceCents: number,
): BusinessDraftProduct {
  const template = businessProductTemplate(category);

  return {
    ...product,
    name: product.name.trim(),
    priceCents,
    description: product.description.trim(),
    ingredients: template === "food" ? uniqueTrimmed(product.ingredients) : [],
    allergens: template === "food" ? [...new Set(product.allergens)] : [],
    partCode: template === "auto-parts" ? product.partCode.trim() : "",
    brand: template === "auto-parts" ? product.brand.trim() : "",
    condition: template === "auto-parts" ? (product.condition ?? "new") : null,
    warranty: template === "auto-parts" ? product.warranty.trim() : "",
    compatibility: template === "auto-parts" ? uniqueTrimmed(product.compatibility) : [],
  };
}

export function BusinessProductFormScreen({
  variant,
  category = null,
  planId = null,
  initialProduct = null,
  onPickPhoto,
  onSave,
  onDelete,
  onTerms,
  onPrivacy,
}: {
  readonly variant: AuthVariant;
  readonly category?: BusinessCategory | null;
  readonly planId?: PlanId | null;
  readonly initialProduct?: BusinessDraftProduct | null;
  readonly onPickPhoto?: BusinessMediaPicker;
  readonly onSave?: (product: BusinessDraftProduct) => void;
  readonly onDelete?: (productId: string) => void;
  readonly onTerms?: () => void;
  readonly onPrivacy?: () => void;
}) {
  const { dictionary } = useLocale();
  const template = businessProductTemplate(category);
  const [product, setProduct] = useState<BusinessDraftProduct>(() =>
    initialProductState(initialProduct, category),
  );
  const [priceText, setPriceText] = useState(() =>
    formatBusinessPriceInput(initialProduct?.priceCents ?? 0),
  );
  const [photos, setPhotos] = useState<readonly BusinessMediaSelection[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<BusinessProductFieldErrors>({});
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const isEditing = initialProduct !== null && initialProduct !== undefined;
  const wide = variant !== "mobile";
  const photoLimit = planId === null ? 3 : Math.max(1, planOffer(planId).photosPerProduct);

  const priceCentsFor = (text: string): number | null =>
    text.trim().length === 0 ? null : (parseBusinessPriceCents(text) ?? 0);

  const validationFor = (
    nextProduct: BusinessDraftProduct,
    nextPriceText: string,
  ): BusinessProductFieldErrors =>
    validateBusinessProductForm({
      name: nextProduct.name,
      priceCents: priceCentsFor(nextPriceText),
      condition: nextProduct.condition,
      ownsMedia: nextProduct.ownsMedia,
      category,
    });

  const updateProduct = (patch: Partial<BusinessDraftProduct>): void => {
    const next = { ...product, ...patch };

    setProduct(next);

    if (submitted) {
      setErrors(validationFor(next, priceText));
    }
  };

  const errorMessage = (field: keyof BusinessProductFieldErrors): string | null => {
    const error = errors[field];

    if (error === undefined) {
      return null;
    }

    switch (field) {
      case "name":
        return dictionary.businessProductNameRequired;
      case "price":
        return error === "required"
          ? dictionary.businessProductPriceRequired
          : dictionary.businessProductPriceInvalid;
      case "condition":
        return dictionary.businessProductConditionRequired;
      case "ownsMedia":
        return dictionary.businessOwnershipRequired;
    }
  };

  const submit = (): void => {
    const nextErrors = validationFor(product, priceText);
    const priceCents = priceCentsFor(priceText);

    setSubmitted(true);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0 || priceCents === null || priceCents <= 0) {
      return;
    }

    onSave?.(prepareProduct(product, category, priceCents));
  };

  const blurPrice = (): void => {
    const cents = parseBusinessPriceCents(priceText);

    if (cents !== null) {
      setPriceText(formatBusinessPriceInput(cents));
    }
  };

  const nameField = (
    <BusinessField
      testID="business-product-name"
      label={dictionary.businessProductName}
      value={product.name}
      onChangeText={(value) => updateProduct({ name: value })}
      error={errorMessage("name")}
    />
  );

  const priceField = (
    <BusinessField
      testID="business-product-price"
      label={dictionary.businessProductPrice}
      value={priceText}
      placeholder={dictionary.businessProductPricePlaceholder}
      onChangeText={(value) => {
        setPriceText(sanitizeBusinessPriceInput(value));

        if (submitted) {
          setErrors(validationFor(product, sanitizeBusinessPriceInput(value)));
        }
      }}
      onBlur={blurPrice}
      error={errorMessage("price")}
    />
  );

  const descriptionField = (
    <BusinessField
      testID="business-product-description"
      label={dictionary.businessProductDescription}
      value={product.description}
      multiline
      grow={wide}
      onChangeText={(value) => updateProduct({ description: value })}
    />
  );

  const photosField = (
    <YStack width="100%" gap={6}>
      <FittedText
        text={dictionary.businessProductPhotos}
        maxFontSize={13}
        minFontSize={10}
        color="muted"
        fill={false}
      />
      <BusinessCatalogPhotoPicker
        variant={variant}
        kind="product"
        photos={photos}
        maxPhotos={photoLimit}
        onChange={setPhotos}
        onPick={onPickPhoto}
        testID="business-product-photos"
        addLabel={dictionary.businessCatalogAddPhoto}
        removeLabel={dictionary.businessCatalogRemovePhoto}
      />
    </YStack>
  );

  const identityRow = (
    <XStack width="100%" gap={12} items="flex-start">
      <YStack flex={1} minW={0}>
        {nameField}
      </YStack>
      <YStack width={variant === "mobile" ? 110 : 120}>{priceField}</YStack>
    </XStack>
  );

  const autoIdentityFields =
    template === "auto-parts" ? (
      <XStack width="100%" gap={12} items="flex-start">
        <YStack flex={1} minW={0}>
          <BusinessField
            testID="business-product-part-code"
            label={dictionary.businessProductPartCode}
            value={product.partCode}
            onChangeText={(value) => updateProduct({ partCode: value })}
          />
        </YStack>
        <YStack flex={1} minW={0}>
          <BusinessField
            testID="business-product-brand"
            label={dictionary.businessProductBrand}
            value={product.brand}
            onChangeText={(value) => updateProduct({ brand: value })}
          />
        </YStack>
      </XStack>
    ) : null;

  const ingredientOptions = dictionary.businessProductIngredientOptions;
  const customIngredients = product.ingredients.filter((item) => !ingredientOptions.includes(item));

  const foodFields =
    template === "food" ? (
      <>
        <YStack width="100%" gap={6}>
          <FittedText
            text={dictionary.businessProductIngredients}
            maxFontSize={13}
            minFontSize={10}
            color="muted"
            fill={false}
          />
          <XStack testID="business-product-ingredient-options" gap={6} flexWrap="wrap">
            {ingredientOptions.map((option, index) => {
              const selected = product.ingredients.includes(option);

              return (
                <BusinessChoiceChip
                  key={option}
                  testID={`business-product-ingredient-${index}`}
                  label={option}
                  selected={selected}
                  onPress={() =>
                    updateProduct({
                      ingredients: selected
                        ? product.ingredients.filter((value) => value !== option)
                        : [...product.ingredients, option],
                    })
                  }
                />
              );
            })}
          </XStack>
          <BusinessTagEditor
            testID="business-product-ingredients"
            items={customIngredients}
            onChange={(custom) =>
              updateProduct({
                ingredients: [
                  ...product.ingredients.filter((item) => ingredientOptions.includes(item)),
                  ...custom,
                ],
              })
            }
            addLabel={dictionary.businessCatalogAdd}
            fieldLabel={dictionary.businessProductIngredientLabel}
            removeLabel={(item) => dictionary.businessCatalogRemoveItem(item)}
          />
        </YStack>
        <YStack width="100%" gap={6}>
          <FittedText
            text={dictionary.businessProductContains}
            maxFontSize={13}
            minFontSize={10}
            color="muted"
            fill={false}
          />
          <XStack gap={6} flexWrap="wrap">
            {BUSINESS_PRODUCT_ALLERGENS.map((allergen) => {
              const selected = product.allergens.includes(allergen);

              return (
                <BusinessChoiceChip
                  key={allergen}
                  testID={`business-product-allergen-${allergen}`}
                  label={dictionary.businessAllergen(allergen)}
                  selected={selected}
                  onPress={() =>
                    updateProduct({
                      allergens: selected
                        ? product.allergens.filter((value) => value !== allergen)
                        : [...product.allergens, allergen],
                    })
                  }
                />
              );
            })}
          </XStack>
        </YStack>
      </>
    ) : null;

  const autoDetailFields =
    template === "auto-parts" ? (
      <>
        <YStack width="100%" gap={6}>
          <FittedText
            text={dictionary.businessProductCondition}
            maxFontSize={13}
            minFontSize={10}
            color="muted"
            fill={false}
          />
          <XStack gap={6} flexWrap="wrap">
            {BUSINESS_PRODUCT_CONDITIONS.map((condition) => (
              <BusinessChoiceChip
                key={condition}
                testID={`business-product-condition-${condition}`}
                label={conditionLabel(condition, dictionary)}
                selected={product.condition === condition}
                onPress={() => updateProduct({ condition })}
              />
            ))}
          </XStack>
          {errorMessage("condition") !== null ? (
            <Text role="alert" color="error" fontSize={12}>
              {errorMessage("condition")}
            </Text>
          ) : null}
        </YStack>
        <BusinessField
          testID="business-product-warranty"
          label={dictionary.businessProductWarranty}
          value={product.warranty}
          onChangeText={(value) => updateProduct({ warranty: value })}
        />
        <YStack width="100%" gap={6}>
          <FittedText
            text={dictionary.businessProductCompatibility}
            maxFontSize={13}
            minFontSize={10}
            color="muted"
            fill={false}
          />
          <BusinessTagEditor
            testID="business-product-compatibility"
            items={product.compatibility}
            onChange={(compatibility) => updateProduct({ compatibility: [...compatibility] })}
            addLabel={dictionary.businessProductAddCompatibility}
            fieldLabel={dictionary.businessProductCompatibilityLabel}
            removeLabel={(item) => dictionary.businessCatalogRemoveItem(item)}
          />
        </YStack>
      </>
    ) : null;

  const templateFields =
    template === "generic" ? null : (
      <YStack width="100%" gap={10}>
        {foodFields}
        {autoDetailFields}
      </YStack>
    );

  const ownership = (
    <BusinessOwnershipCard
      testID="business-product-ownership"
      legalTestID="business-product-legal-text"
      label={dictionary.businessOwnershipDeclaration}
      checked={product.ownsMedia}
      onToggle={() => updateProduct({ ownsMedia: !product.ownsMedia })}
      error={errorMessage("ownsMedia")}
      onTerms={onTerms}
      onPrivacy={onPrivacy}
    />
  );

  let deleteAction: ReactNode = null;

  if (isEditing && onDelete !== undefined) {
    deleteAction = confirmingDelete ? (
      <YStack
        testID="business-product-delete-confirm"
        width="100%"
        gap={8}
        p={12}
        bg="surface2"
        borderWidth={1}
        borderColor="error"
        rounded={16}
      >
        <Text color="text" fontSize={13} lineHeight={1.4}>
          {dictionary.businessProductDeleteQuestion}
        </Text>
        <XStack gap={8} items="center">
          <Button
            testID="business-product-delete-cancel"
            type="button"
            role="button"
            aria-label={dictionary.businessCatalogCancel}
            onPress={() => setConfirmingDelete(false)}
            flex={1}
            minH={40}
            px={12}
            bg="transparent"
            borderWidth={1}
            borderColor="borderColor"
            rounded={999}
            items="center"
            justify="center"
          >
            <FittedText
              text={dictionary.businessCatalogCancel}
              maxFontSize={13}
              minFontSize={10}
              color="text"
              fontWeight="600"
            />
          </Button>
          <Button
            testID="business-product-delete-confirm-button"
            type="button"
            role="button"
            aria-label={dictionary.businessCatalogDeleteConfirm}
            onPress={() => onDelete(product.id)}
            flex={1}
            minH={40}
            px={12}
            bg="accent"
            rounded={999}
            items="center"
            justify="center"
          >
            <FittedText
              text={dictionary.businessCatalogDeleteConfirm}
              maxFontSize={13}
              minFontSize={10}
              color="onAccent"
              fontWeight="700"
            />
          </Button>
        </XStack>
      </YStack>
    ) : (
      <Button
        testID="business-product-delete"
        type="button"
        role="button"
        aria-label={dictionary.businessProductDelete}
        onPress={() => setConfirmingDelete(true)}
        width="100%"
        minH={44}
        gap={8}
        bg="transparent"
        borderWidth={1}
        borderColor="error"
        rounded={999}
        items="center"
        justify="center"
      >
        <Icon name="trash" size={18} tone="error" />
        <FittedText
          text={dictionary.businessProductDelete}
          maxFontSize={14}
          minFontSize={10}
          color="error"
          fontWeight="700"
        />
      </Button>
    );
  }

  const actions = (
    <YStack width="100%" gap={10}>
      <BusinessContinueButton
        testID="business-product-save"
        label={dictionary.businessCatalogSaveProduct}
        onPress={submit}
      />
      {deleteAction}
    </YStack>
  );

  const heading = (
    <FittedText
      text={isEditing ? dictionary.businessProductEditTitle : dictionary.businessProductNewTitle}
      maxFontSize={wide ? 24 : 22}
      minFontSize={16}
      color="text"
      fontWeight="700"
      fill={false}
    />
  );

  return (
    <AuthScreenLayout
      variant={variant}
      cardWidth={productFormCardWidth(variant)}
      testID="business-product-form-screen"
    >
      <YStack width="100%" gap={12}>
        {heading}
        {wide ? (
          <XStack width="100%" gap={24} items="stretch">
            <YStack flex={1} minW={0} gap={10}>
              {photosField}
              {identityRow}
              {descriptionField}
              {autoIdentityFields}
            </YStack>
            <YStack flex={1} minW={0} gap={10}>
              {templateFields}
              {ownership}
              {actions}
            </YStack>
          </XStack>
        ) : (
          <>
            {photosField}
            {identityRow}
            {descriptionField}
            {autoIdentityFields}
            {templateFields}
            {ownership}
            {actions}
          </>
        )}
      </YStack>
    </AuthScreenLayout>
  );
}
