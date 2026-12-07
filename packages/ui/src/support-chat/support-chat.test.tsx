// @vitest-environment jsdom

import type { SupportChatResult } from "@aqui-suena/api/client";
import { SupportChatScreen } from "@aqui-suena/ui/support-chat/components/support-chat-screen";
import type {
  ChatLink,
  SupportChatController,
  SupportChatImage,
  SupportChatSend,
} from "@aqui-suena/ui/support-chat/hooks/use-support-chat";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const LINK: ChatLink = {
  kind: "business",
  businessId: "biz-1",
  mediaId: "med-1",
  label: "Ferretería Casa Verde",
  channel: "organic",
};

const RESULT: SupportChatResult = {
  reply: "Encontré una ferretería abierta ahora.",
  fallback: false,
  links: [LINK],
};

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, resolve, reject };
}

function renderChat(send: SupportChatSend, pickImage?: () => Promise<SupportChatImage | null>) {
  const onClose = vi.fn();
  const onOpenLink = vi.fn();

  renderWithProviders(
    <SupportChatScreen
      onClose={onClose}
      onOpenLink={onOpenLink}
      send={send}
      pickImage={pickImage}
    />,
    {
      locale: "es",
    },
  );

  return { onClose, onOpenLink };
}

describe("SupportChatScreen", () => {
  afterEach(() => {
    cleanup();
  });

  it("opens with the approved greeting and the composer", () => {
    renderChat(vi.fn());

    expect(screen.getByText(/Hola, soy el asistente de Aquí Suena/)).toBeTruthy();
    expect(screen.getByTestId("support-chat-input")).toBeTruthy();
    expect(
      screen.getByTestId("support-chat-scroll").classList.contains("hide-native-scrollbar"),
    ).toBe(true);
    expect(screen.getByTestId("support-chat-scroll-thumb").getAttribute("data-visible")).toBe(
      "false",
    );
  });

  it("sends the message, shows the loading state and renders the answer with links", async () => {
    const pending = deferred<SupportChatResult>();
    const send = vi.fn(() => pending.promise);
    const { onOpenLink } = renderChat(send);

    fireEvent.change(screen.getByTestId("support-chat-input"), {
      target: { value: "¿qué ferreterías abren ahora?" },
    });
    fireEvent.click(screen.getByTestId("support-chat-send"));

    expect(send).toHaveBeenCalledWith({
      message: "¿qué ferreterías abren ahora?",
      locale: "es",
    });
    expect(screen.getByTestId("support-chat-pending")).toBeTruthy();

    pending.resolve(RESULT);

    expect(await screen.findByText("Encontré una ferretería abierta ahora.")).toBeTruthy();
    expect(screen.getByText("Ferretería Casa Verde")).toBeTruthy();
    expect(screen.getByText(/Respuesta generada por IA/)).toBeTruthy();

    fireEvent.click(screen.getByTestId("support-chat-link-business-biz-1"));

    expect(onOpenLink).toHaveBeenCalledWith(LINK);
  });

  it("shows an error state when the request fails", async () => {
    const send = vi.fn(async () => {
      throw new Error("network");
    });
    renderChat(send);

    fireEvent.change(screen.getByTestId("support-chat-input"), {
      target: { value: "hola" },
    });
    fireEvent.click(screen.getByTestId("support-chat-send"));

    expect(await screen.findByTestId("support-chat-error")).toBeTruthy();
  });

  it("attaches an image and sends it with the question", async () => {
    const image: SupportChatImage = { mime: "image/jpeg", data: "AQID" };
    const pickImage = vi.fn(async () => image);
    const send = vi.fn(async () => RESULT);
    renderChat(send, pickImage);

    fireEvent.click(screen.getByTestId("support-chat-attach"));

    expect(await screen.findByTestId("support-chat-image-preview")).toBeTruthy();

    fireEvent.change(screen.getByTestId("support-chat-input"), {
      target: { value: "¿qué negocio es?" },
    });
    fireEvent.click(screen.getByTestId("support-chat-send"));

    await waitFor(() => {
      expect(send).toHaveBeenCalledWith({
        message: "¿qué negocio es?",
        locale: "es",
        image,
      });
    });
    expect(screen.getAllByText("Imagen adjunta").length).toBeGreaterThan(0);
  });

  it("removes a pending image before sending", async () => {
    const image: SupportChatImage = { mime: "image/png", data: "AQID" };
    const pickImage = vi.fn(async () => image);
    renderChat(vi.fn(), pickImage);

    fireEvent.click(screen.getByTestId("support-chat-attach"));
    expect(await screen.findByTestId("support-chat-image-preview")).toBeTruthy();

    fireEvent.click(screen.getByTestId("support-chat-image-remove"));

    expect(screen.queryByTestId("support-chat-image-preview")).toBeNull();
  });

  it("renders an injected chat controller history", () => {
    const chat: SupportChatController = {
      messages: [
        {
          id: "greeting",
          role: "assistant",
          text: "Hola",
          links: [],
          hasImage: false,
        },
        {
          id: "user-1",
          role: "user",
          text: "mensaje que sobrevive al resize",
          links: [],
          hasImage: false,
        },
      ],
      pending: false,
      restoring: false,
      error: false,
      sendMessage: vi.fn(async () => {}),
    };

    renderWithProviders(<SupportChatScreen onClose={vi.fn()} onOpenLink={vi.fn()} chat={chat} />, {
      locale: "es",
    });

    expect(screen.getByText("mensaje que sobrevive al resize")).toBeTruthy();
  });

  it("renders an assistant message with paragraphs and lists", () => {
    const chat: SupportChatController = {
      messages: [
        {
          id: "assistant-1",
          role: "assistant",
          text: "Opciones:\n\n• Uno\n• Dos\n\n1. Primero\n2. Segundo",
          links: [],
          hasImage: false,
        },
      ],
      pending: false,
      restoring: false,
      error: false,
      sendMessage: vi.fn(async () => {}),
    };

    renderWithProviders(<SupportChatScreen onClose={vi.fn()} onOpenLink={vi.fn()} chat={chat} />, {
      locale: "es",
    });

    expect(screen.getByText("Opciones:")).toBeTruthy();
    expect(screen.getByText("Uno")).toBeTruthy();
    expect(screen.getByText("Dos")).toBeTruthy();
    expect(screen.getByText("Primero")).toBeTruthy();
    expect(screen.getByText("Segundo")).toBeTruthy();
    expect(screen.getAllByText("•")).toHaveLength(2);
    expect(screen.getByText("1.")).toBeTruthy();
    expect(screen.getByText("2.")).toBeTruthy();
  });

  it("calls onClose from the back button", () => {
    const send = vi.fn();
    const { onClose } = renderChat(send);

    fireEvent.click(screen.getByTestId("support-chat-back"));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
