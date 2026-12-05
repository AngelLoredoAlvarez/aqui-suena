import {
  type BusinessDetailVariant,
  BusinessDetailView,
} from "@aqui-suena/ui/business-detail/components/business-detail-view";
import {
  type BusinessDetailLoader,
  useBusinessDetail,
} from "@aqui-suena/ui/business-detail/hooks/use-business-detail";
import { useLocale } from "@aqui-suena/ui/i18n";
import { PersistentPlayer } from "@aqui-suena/ui/player-landing/components/persistent-player";
import { PlayerDockLayout } from "@aqui-suena/ui/player-landing/components/player-dock-layout";
import { Button, Text, YStack } from "tamagui";

export type BusinessDetailScreenProps = {
  businessId: string;
  variant: BusinessDetailVariant;
  onBack?: () => void;
  onOpenProduct: (productId: string) => void;
  onOpenProducts?: () => void;
  onReport?: () => void;
  load?: BusinessDetailLoader;
};

export function BusinessDetailScreen({
  businessId,
  variant,
  onBack,
  onOpenProduct,
  onOpenProducts,
  onReport,
  load,
}: BusinessDetailScreenProps) {
  const { dictionary } = useLocale();
  const query = useBusinessDetail(businessId, load);
  const isWeb = variant === "web";
  const player = variant === "mobile" ? <PersistentPlayer /> : null;

  if (query.isPending) {
    return (
      <YStack flex={1} minH={0} bg="bg">
        <PlayerDockLayout player={player}>
          <YStack flex={1} minH={0} items="center" justify="center" p={24}>
            <Text testID="business-detail-loading" color="muted" fontSize={14}>
              {dictionary.detailLoading}
            </Text>
          </YStack>
        </PlayerDockLayout>
      </YStack>
    );
  }

  if (query.isError || query.data === undefined) {
    return (
      <YStack flex={1} minH={0} bg="bg">
        <PlayerDockLayout player={player}>
          <YStack flex={1} minH={0} items="center" justify="center" gap={12} p={24}>
            <Text testID="business-detail-error" role="alert" color="error" fontSize={14}>
              {dictionary.detailError}
            </Text>
            <Button
              testID="business-detail-retry"
              type="button"
              bg="surface2"
              borderWidth={1}
              borderColor="borderColor"
              rounded={999}
              minH={40}
              px={16}
              onPress={() => void query.refetch()}
            >
              <Text color="text" fontWeight="700" fontSize={13}>
                {dictionary.retry}
              </Text>
            </Button>
          </YStack>
        </PlayerDockLayout>
      </YStack>
    );
  }

  return (
    <YStack flex={1} minH={0} bg="bg" pt={isWeb ? 0 : 8} pb={isWeb ? 0 : 16}>
      <PlayerDockLayout player={player}>
        <YStack flex={1} minH={0}>
          <BusinessDetailView
            variant={variant}
            business={query.data.business}
            hours={query.data.hours}
            products={query.data.products.items}
            photos={query.data.photos.items}
            onBack={onBack}
            onOpenProduct={onOpenProduct}
            onOpenProducts={onOpenProducts}
            onReport={onReport}
          />
        </YStack>
      </PlayerDockLayout>
    </YStack>
  );
}
