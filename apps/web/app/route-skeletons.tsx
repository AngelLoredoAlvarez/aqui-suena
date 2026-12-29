"use client";

import {
  PersistentPlayer,
  PlayerDockLayout,
  Skeleton,
  SupportChatMessagesSkeleton,
} from "@aqui-suena/ui";
import type { ReactNode } from "react";
import { XStack, YStack } from "tamagui";

function RouteSkeletonShell({ children }: { children: ReactNode }) {
  return (
    <div className="skeleton-route-shell">
      <PlayerDockLayout contentTopPadding={0} player={<PersistentPlayer />}>
        {children}
      </PlayerDockLayout>
    </div>
  );
}

export function BusinessDetailRouteSkeleton() {
  return (
    <RouteSkeletonShell>
      <div data-testid="business-detail-loading" className="skeleton-bd-root">
        <div className="skeleton-bd-content">
          <div data-testid="business-detail-skeleton-card" className="skeleton-bd-card">
            <div className="skeleton-bd-handle">
              <Skeleton width={40} height={5} rounded={9} />
            </div>
            <div className="skeleton-bd-cover">
              <Skeleton height="100%" rounded={0} />
            </div>
            <div className="skeleton-bd-header">
              <div className="skeleton-bd-logo">
                <Skeleton height="100%" rounded={0} />
              </div>
              <div className="skeleton-bd-title">
                <Skeleton width="75%" height={22} />
                <XStack gap={6} flexWrap="wrap">
                  <Skeleton width={70} height={24} rounded={999} />
                  <Skeleton width={110} height={24} rounded={999} />
                </XStack>
              </div>
            </div>
            <div className="skeleton-bd-rows">
              {[0, 1, 2].map((row) => (
                <YStack key={row} gap={6} py={8}>
                  <Skeleton width={64} height={10} />
                  <Skeleton width="80%" height={14} />
                </YStack>
              ))}
            </div>
            <XStack gap={8} shrink={0}>
              {[0, 1, 2].map((action) => (
                <YStack key={action} flex={1}>
                  <Skeleton height={56} rounded={18} />
                </YStack>
              ))}
            </XStack>
          </div>
          <div className="skeleton-bd-catalog">
            <Skeleton width={90} height={16} />
            <div className="skeleton-bd-catalog-list">
              {[0, 1, 2, 3].map((row) => (
                <XStack key={row} gap={12} items="center">
                  <Skeleton width={56} height={56} rounded={14} />
                  <YStack flex={1} minW={0} gap={6}>
                    <Skeleton width="60%" height={13} />
                    <Skeleton width="30%" height={11} />
                  </YStack>
                </XStack>
              ))}
            </div>
          </div>
        </div>
      </div>
    </RouteSkeletonShell>
  );
}

export function CatalogDetailRouteSkeleton({
  testIDPrefix,
}: {
  testIDPrefix: "product-detail" | "service-detail";
}) {
  return (
    <RouteSkeletonShell>
      <div data-testid={`${testIDPrefix}-loading`} className="skeleton-cd-root">
        <div className="skeleton-cd-header">
          <Skeleton width={32} height={24} rounded={8} />
          <div className="skeleton-cd-header-text">
            <Skeleton width={180} height={16} />
            <Skeleton width={80} height={11} />
          </div>
        </div>
        <div className="skeleton-cd-body">
          <div className="skeleton-cd-visual">
            <div className="skeleton-cd-hero">
              <Skeleton height="100%" rounded={0} />
            </div>
          </div>
          <div className="skeleton-cd-info">
            <div className="skeleton-cd-summary">
              <XStack justify="space-between" items="center" gap={8}>
                <Skeleton width="55%" height={20} />
                <Skeleton width={70} height={20} />
              </XStack>
              <Skeleton width="80%" height={13} />
              <Skeleton width="60%" height={12} />
            </div>
            <div className="skeleton-cd-cta">
              <Skeleton height="100%" rounded={999} />
            </div>
          </div>
        </div>
      </div>
    </RouteSkeletonShell>
  );
}

export function AssistantRouteSkeleton() {
  return (
    <div className="skeleton-route-shell skeleton-assistant-shell">
      <PlayerDockLayout contentTopPadding={0} player={<PersistentPlayer />}>
        <div className="skeleton-assistant-content">
          <div className="skeleton-assistant-search">
            <Skeleton height={44} rounded={999} />
          </div>
          <div className="skeleton-assistant-row">
            <div className="skeleton-assistant-sidebar">
              <Skeleton height={44} rounded={999} />
              <div className="skeleton-assistant-sidebar-chips">
                <Skeleton width={72} height={30} rounded={999} />
                <Skeleton width={92} height={30} rounded={999} />
                <Skeleton width={64} height={30} rounded={999} />
              </div>
              <div className="skeleton-assistant-sidebar-list">
                {[0, 1, 2].map((card) => (
                  <div key={card} className="skeleton-assistant-sidebar-card">
                    <Skeleton width={48} height={48} rounded={14} />
                    <div className="skeleton-assistant-sidebar-card-text">
                      <Skeleton width="70%" height={13} />
                      <div className="skeleton-assistant-sidebar-card-chips">
                        <Skeleton width={54} height={16} rounded={999} />
                        <Skeleton width={48} height={16} rounded={999} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="skeleton-assistant-chat">
              <div className="skeleton-assistant-chat-card">
                <div className="skeleton-assistant-chat-header">
                  <Skeleton width={40} height={40} rounded={999} />
                  <div className="skeleton-assistant-chat-titles">
                    <Skeleton width={120} height={18} />
                    <Skeleton width={170} height={12} />
                  </div>
                  <div className="skeleton-assistant-chat-close">
                    <Skeleton width={44} height={44} rounded={999} />
                  </div>
                </div>
                <div className="skeleton-assistant-chat-log">
                  <SupportChatMessagesSkeleton testID="support-chat-skeleton-messages" />
                </div>
                <div className="skeleton-assistant-chat-footer">
                  <div className="skeleton-assistant-chat-chips">
                    <Skeleton width={84} height={32} rounded={999} />
                    <Skeleton width={108} height={32} rounded={999} />
                    <Skeleton width={72} height={32} rounded={999} />
                  </div>
                  <div className="skeleton-assistant-chat-composer">
                    <Skeleton width={52} height={52} rounded={999} />
                    <div className="skeleton-assistant-chat-input">
                      <Skeleton height={52} rounded={999} />
                    </div>
                    <Skeleton width={52} height={52} rounded={999} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </PlayerDockLayout>
    </div>
  );
}
