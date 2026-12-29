import { fetchMyBusinesses, type MyBusiness } from "@aqui-suena/api/client/owner";
import { AuthScreenLayout } from "@aqui-suena/ui/auth/auth-screen-layout";
import type { AuthSessionStatus, AuthVariant } from "@aqui-suena/ui/auth/types";
import { useLocale } from "@aqui-suena/ui/i18n";
import { Icon } from "@aqui-suena/ui/shared";
import { Skeleton } from "@aqui-suena/ui/shared/skeleton";
import { useQuery } from "@tanstack/react-query";
import { type ReactNode, useEffect } from "react";
import { Button, Text, XStack, YStack } from "tamagui";

export type OwnerBusinessSummary = Pick<MyBusiness, "id" | "name" | "category">;

export type OwnerBusinessesLoader = () => Promise<readonly OwnerBusinessSummary[]>;

export type OwnerHomeScreenProps = {
  readonly variant: AuthVariant;
  readonly sessionStatus: AuthSessionStatus;
  readonly onRequireLogin: () => void;
  readonly onRegisterBusiness: () => void;
  readonly onSignOut: () => void;
  readonly load?: OwnerBusinessesLoader;
};

function OwnerHomeLoading() {
  return (
    <YStack testID="owner-home-loading" width="100%" gap={12} items="center" py={24}>
      <Skeleton width={64} height={64} rounded={999} />
      <Skeleton width="70%" height={20} />
      <Skeleton width="90%" height={14} />
    </YStack>
  );
}

function OwnerEmptyState({
  onRegisterBusiness,
  onSignOut,
}: {
  readonly onRegisterBusiness: () => void;
  readonly onSignOut: () => void;
}) {
  const { dictionary } = useLocale();

  return (
    <YStack width="100%" gap={12}>
      <YStack
        testID="owner-home-empty"
        width="100%"
        gap={14}
        p={24}
        bg="surface"
        borderWidth={1}
        borderColor="borderColor"
        rounded={28}
        items="center"
      >
        <YStack
          width={64}
          height={64}
          shrink={0}
          bg="surface2"
          rounded={999}
          items="center"
          justify="center"
        >
          <Icon name="store" size={30} tone="accent" />
        </YStack>
        <Text color="text" fontWeight="700" fontSize={22} style={{ textAlign: "center" }}>
          {dictionary.ownerEmptyTitle}
        </Text>
        <Text color="muted" fontSize={14} lineHeight={1.4} style={{ textAlign: "center" }}>
          {dictionary.ownerEmptyDescription}
        </Text>
        <Button
          testID="owner-sign-out"
          type="button"
          aria-label={dictionary.menuSignOut}
          onPress={onSignOut}
          minH={48}
          px={16}
          gap={8}
          items="center"
          justify="center"
          bg="transparent"
          borderWidth={1}
          borderColor="borderColor"
          rounded={999}
        >
          <Icon name="log-out" size={20} tone="text" />
          <Text color="text" fontWeight="700" fontSize={15}>
            {dictionary.menuSignOut}
          </Text>
        </Button>
      </YStack>
      <Button
        testID="owner-register-business"
        type="button"
        aria-label={dictionary.ownerRegisterBusiness}
        onPress={onRegisterBusiness}
        minH={52}
        px={16}
        bg="accent"
        rounded={18}
        items="center"
        justify="center"
      >
        <Text color="onAccent" fontWeight="700" fontSize={16}>
          {dictionary.ownerRegisterBusiness}
        </Text>
      </Button>
    </YStack>
  );
}

function OwnerBusinessList({
  businesses,
}: {
  readonly businesses: readonly OwnerBusinessSummary[];
}) {
  const { dictionary } = useLocale();

  return (
    <YStack testID="owner-business-list" width="100%" gap={12}>
      {businesses.map((business) => (
        <YStack
          key={business.id}
          testID={`owner-business-${business.id}`}
          width="100%"
          gap={4}
          p={16}
          bg="surface2"
          borderWidth={1}
          borderColor="borderColor"
          rounded={20}
        >
          <Text color="text" fontWeight="700" fontSize={16}>
            {business.name}
          </Text>
          <Text color="muted" fontSize={13}>
            {dictionary.category(business.category)}
          </Text>
        </YStack>
      ))}
    </YStack>
  );
}

export function OwnerHomeScreen({
  variant,
  sessionStatus,
  onRequireLogin,
  onRegisterBusiness,
  onSignOut,
  load,
}: OwnerHomeScreenProps) {
  const { dictionary } = useLocale();
  const authenticated = sessionStatus === "authenticated";
  const query = useQuery({
    queryKey: ["owner-businesses"],
    queryFn: () => (load ?? fetchMyBusinesses)(),
    enabled: authenticated,
    retry: false,
  });

  useEffect(() => {
    if (sessionStatus === "unauthenticated") {
      onRequireLogin();
    }
  }, [sessionStatus, onRequireLogin]);

  let content: ReactNode;

  if (!authenticated || query.isPending) {
    content = <OwnerHomeLoading />;
  } else if (query.isError) {
    content = (
      <YStack testID="owner-home-error" width="100%" gap={12} items="center">
        <Text role="alert" color="error" fontSize={14} style={{ textAlign: "center" }}>
          {dictionary.ownerLoadError}
        </Text>
        <Button
          testID="owner-home-retry"
          type="button"
          onPress={() => void query.refetch()}
          minH={40}
          px={16}
          bg="surface2"
          rounded={999}
        >
          <Text color="text" fontWeight="700" fontSize={13}>
            {dictionary.retry}
          </Text>
        </Button>
      </YStack>
    );
  } else if (query.data.length === 0) {
    content = <OwnerEmptyState onRegisterBusiness={onRegisterBusiness} onSignOut={onSignOut} />;
  } else {
    content = <OwnerBusinessList businesses={query.data} />;
  }

  return (
    <AuthScreenLayout variant={variant} title={dictionary.myBusinesses} testID="owner-home-screen">
      <XStack width="100%" justify="center">
        <YStack width="100%" maxW={variant === "mobile" ? undefined : 520}>
          {content}
        </YStack>
      </XStack>
    </AuthScreenLayout>
  );
}
