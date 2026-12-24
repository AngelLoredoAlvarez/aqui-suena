// @vitest-environment jsdom

import { SupportChatMessagesSkeleton } from "@aqui-suena/ui/support-chat/components/support-chat-skeleton";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

afterEach(cleanup);

describe("SupportChatMessagesSkeleton", () => {
  it("renders the message bubble placeholders", () => {
    renderWithProviders(<SupportChatMessagesSkeleton />, { locale: "es" });

    expect(screen.getByTestId("support-chat-messages-skeleton")).toBeTruthy();
    expect(screen.getAllByTestId("skeleton")).toHaveLength(3);
  });
});
