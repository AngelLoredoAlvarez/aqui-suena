import type { AuthVariant } from "@aqui-suena/ui/auth/types";
import { formatMoney } from "@aqui-suena/ui/business-detail/utils/format";
import { BusinessAddButton } from "@aqui-suena/ui/business-registration/business-chip";
import { BusinessContinueButton } from "@aqui-suena/ui/business-registration/business-continue-button";
import { BusinessScreenLayout } from "@aqui-suena/ui/business-registration/business-registration-layout";
import type { BusinessRegistrationStepTab } from "@aqui-suena/ui/business-registration/step-navigation";
import type { BusinessDraftProduct } from "@aqui-suena/ui/business-registration/types";
import { useLocale } from "@aqui-suena/ui/i18n";
import { Icon } from "@aqui-suena/ui/shared";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { Button, Text, XStack, YStack } from "tamagui";

export function BusinessProductsScreen({
  variant,
  products,
  quota,
  onAdd,
  onEdit,
  onPublish,
  tabs,
  onSelectStep,
}: {
  readonly variant: AuthVariant;
  readonly products: readonly BusinessDraftProduct[];
  readonly quota: number;
  readonly onAdd?: () => void;
  readonly onEdit?: (productId: string) => void;
  readonly onPublish?: () => void;
  readonly tabs?: readonly BusinessRegistrationStepTab[];
  readonly onSelectStep?: (tab: BusinessRegistrationStepTab) => void;
}) {
  const { dictionary } = useLocale();
  const quotaReached = products.length >= quota;

  return (
    <BusinessScreenLayout
      variant={variant}
      testID="business-products-screen"
      step={4}
      stepLabel={dictionary.businessStepProducts}
      tabs={tabs}
      onSelectStep={onSelectStep}
    >
      <YStack width="100%" gap={12}>
        <YStack width="100%" gap={4}>
          <FittedText
            text={dictionary.businessProductsTitle}
            maxFontSize={variant === "mobile" ? 22 : 24}
            minFontSize={16}
            color="text"
            fontWeight="700"
            fill={false}
          />
          <XStack width="100%" items="center" justify="flex-end" gap={8}>
            <FittedText
              testID="business-products-quota"
              text={dictionary.businessCatalogQuota(products.length, quota)}
              maxFontSize={13}
              minFontSize={10}
              color="muted"
              fill={false}
            />
          </XStack>
        </YStack>

        {products.length === 0 ? (
          <Text color="muted" fontSize={13}>
            {dictionary.businessCatalogEmptyProducts}
          </Text>
        ) : (
          <YStack width="100%" gap={0}>
            {products.map((product) => (
              <XStack
                key={product.id}
                testID={`business-product-row-${product.id}`}
                width="100%"
                items="center"
                gap={12}
                py={10}
                borderBottomWidth={1}
                borderBottomColor="borderColor"
              >
                <YStack
                  width={56}
                  height={56}
                  minW={56}
                  rounded={14}
                  bg="surface2"
                  items="center"
                  justify="center"
                >
                  <FittedText
                    text={dictionary.businessProductsPhotoPlaceholder}
                    maxFontSize={11}
                    minFontSize={8}
                    color="muted"
                    textAlign="center"
                  />
                </YStack>
                <YStack flex={1} minW={0}>
                  <FittedText
                    text={product.name}
                    maxFontSize={15}
                    minFontSize={11}
                    color="text"
                    fontWeight="700"
                    fill={false}
                  />
                </YStack>
                <FittedText
                  text={formatMoney(product.priceCents)}
                  maxFontSize={15}
                  minFontSize={11}
                  color="text"
                  fontWeight="700"
                  fill={false}
                />
                <Button
                  testID={`business-product-edit-${product.id}`}
                  type="button"
                  role="button"
                  aria-label={dictionary.businessCatalogEditProduct(product.name)}
                  onPress={() => onEdit?.(product.id)}
                  width={40}
                  height={40}
                  minH={40}
                  p={0}
                  bg="transparent"
                  borderWidth={0}
                  items="center"
                  justify="center"
                >
                  <Icon name="pencil" size={20} tone="text" />
                </Button>
              </XStack>
            ))}
          </YStack>
        )}

        {quotaReached ? (
          <Text role="alert" color="error" fontSize={12}>
            {dictionary.businessCatalogQuotaReached(quota)}
          </Text>
        ) : null}

        <BusinessAddButton
          testID="business-products-add"
          label={dictionary.businessProductsAdd}
          dashed
          disabled={quotaReached || onAdd === undefined}
          onPress={() => onAdd?.()}
        />

        <Text color="muted" fontSize={13}>
          {dictionary.businessProductsNote}
        </Text>

        <BusinessContinueButton
          testID="business-products-publish"
          label={dictionary.businessCatalogPublish}
          disabled={onPublish === undefined}
          onPress={onPublish}
        />
      </YStack>
    </BusinessScreenLayout>
  );
}
