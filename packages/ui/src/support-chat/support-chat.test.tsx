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
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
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
    expect(screen.getByTestId("support-chat-message-timestamp-user-1").textContent).not.toBe("");
    expect(screen.getByTestId("support-chat-message-timestamp-assistant-2").textContent).not.toBe(
      "",
    );

    fireEvent.click(screen.getByTestId("support-chat-link-business-biz-1"));

    expect(onOpenLink).toHaveBeenCalledWith(LINK);
  });

  it("shows one link card per business and expands the rest", () => {
    const duplicateBusinessLink: ChatLink = {
      kind: "flyer",
      businessId: "biz-1",
      flyerId: "flyer-1",
      label: "Negocio 1",
      channel: "organic",
    };

    const links: ChatLink[] = [
      {
        kind: "business",
        businessId: "biz-1",
        label: "Negocio 1",
        channel: "organic",
      },
      duplicateBusinessLink,
      ...Array.from({ length: 4 }, (_, index) => ({
        kind: "business" as const,
        businessId: `biz-${index + 2}`,
        label: `Negocio ${index + 2}`,
        channel: "organic" as const,
      })),
    ];

    const chat: SupportChatController = {
      messages: [
        {
          id: "assistant-duplicate",
          role: "assistant",
          text: "Encontré estos negocios.",
          links,
          hasImage: false,
          createdAt: "2026-12-15T17:45:00.000Z",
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

    expect(screen.getByTestId("support-chat-link-business-biz-1")).toBeTruthy();
    expect(screen.queryByTestId("support-chat-link-flyer-flyer-1")).toBeNull();
    expect(screen.getByText("Negocio 3")).toBeTruthy();
    expect(screen.queryByText("Negocio 4")).toBeNull();
  });

  it("shows three link cards and expands the rest", () => {
    const links: ChatLink[] = Array.from({ length: 5 }, (_, index) => ({
      kind: "business" as const,
      businessId: `biz-${index + 1}`,
      label: `Negocio ${index + 1}`,
      channel: "organic" as const,
    }));

    const chat: SupportChatController = {
      messages: [
        {
          id: "assistant-links",
          role: "assistant",
          text: "Directorio:",
          links,
          hasImage: false,
          createdAt: "2026-12-15T17:45:00.000Z",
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

    expect(screen.getByText("Negocio 1")).toBeTruthy();
    expect(screen.getByText("Negocio 2")).toBeTruthy();
    expect(screen.getByText("Negocio 3")).toBeTruthy();
    expect(screen.queryByText("Negocio 4")).toBeNull();
    expect(screen.getByText("Ver todos los negocios")).toBeTruthy();
    expect(screen.getByText("+2")).toBeTruthy();

    fireEvent.click(screen.getByTestId("support-chat-more-links"));

    expect(screen.getByText("Negocio 4")).toBeTruthy();
    expect(screen.getByText("Negocio 5")).toBeTruthy();
    expect(screen.queryByText("Ver todos los negocios")).toBeNull();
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
          createdAt: "2026-12-15T17:45:00.000Z",
        },
        {
          id: "user-1",
          role: "user",
          text: "mensaje que sobrevive al resize",
          links: [],
          hasImage: false,
          createdAt: "2026-12-15T17:45:00.000Z",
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
          createdAt: "2026-12-15T17:45:00.000Z",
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

  it("renders business-list blocks as cards and does not duplicate their link cards", () => {
    const unoLink: ChatLink = {
      kind: "business",
      businessId: "biz-uno",
      label: "Uno",
      channel: "organic",
    };

    const dosLink: ChatLink = {
      kind: "business",
      businessId: "biz-dos",
      label: "Dos",
      channel: "organic",
    };

    const flyerLink: ChatLink = {
      kind: "flyer",
      businessId: "biz-flyer",
      flyerId: "flyer-1",
      mediaId: "med-1",
      label: "Flyer Uno",
      channel: "organic",
    };

    const sameBusinessFlyerLink: ChatLink = {
      kind: "flyer",
      businessId: "biz-uno",
      flyerId: "flyer-uno",
      mediaId: "med-uno",
      label: "Uno",
      channel: "organic",
    };

    const tresFlyerLink: ChatLink = {
      kind: "flyer",
      businessId: "biz-tres",
      flyerId: "flyer-tres",
      mediaId: "med-tres",
      label: "Tres",
      channel: "organic",
    };

    const unoProductLink: ChatLink = {
      kind: "product",
      businessId: "biz-uno",
      productId: "prod-uno",
      label: "Hamburguesa clásica",
      channel: "organic",
    };

    const onOpenLink = vi.fn();

    const chat: SupportChatController = {
      messages: [
        {
          id: "assistant-business",
          role: "assistant",
          text: "Negocios:\n\n‣ Uno | Dirección: Calle 1 | Horarios: 9:00 AM–5:00 PM\n‣ Dos\n‣ Tres",
          links: [
            unoLink,
            dosLink,
            flyerLink,
            sameBusinessFlyerLink,
            tresFlyerLink,
            unoProductLink,
          ],
          hasImage: false,
          createdAt: "2026-12-15T17:45:00.000Z",
        },
      ],
      pending: false,
      restoring: false,
      error: false,
      sendMessage: vi.fn(async () => {}),
    };

    renderWithProviders(
      <SupportChatScreen onClose={vi.fn()} onOpenLink={onOpenLink} chat={chat} />,
      {
        locale: "es",
      },
    );

    expect(screen.getByText("Negocios:")).toBeTruthy();
    expect(
      within(screen.getByTestId("support-chat-business-card-biz-uno")).getByText("Uno"),
    ).toBeTruthy();
    expect(screen.getByText("Dirección: Calle 1")).toBeTruthy();
    expect(screen.getByText("Horarios: 9:00 AM–5:00 PM")).toBeTruthy();
    expect(screen.getByText("Dos")).toBeTruthy();
    expect(screen.queryByText("•")).toBeNull();

    expect(screen.getByTestId("support-chat-business-card-biz-uno")).toBeTruthy();
    expect(screen.getByTestId("support-chat-business-card-biz-dos")).toBeTruthy();
    expect(screen.queryByTestId("support-chat-link-business-biz-uno")).toBeNull();
    expect(screen.queryByTestId("support-chat-link-flyer-flyer-uno")).toBeNull();
    expect(screen.getByTestId("support-chat-link-flyer-flyer-1")).toBeTruthy();
    expect(screen.queryByTestId("support-chat-link-product-prod-uno")).toBeNull();

    const tresCard = screen.getByTestId("support-chat-business-card-biz-tres");
    expect(within(tresCard).getByText("Tres")).toBeTruthy();
    expect(screen.queryByTestId("support-chat-link-flyer-flyer-tres")).toBeNull();

    fireEvent.click(screen.getByTestId("support-chat-business-card-biz-uno"));

    expect(onOpenLink).toHaveBeenCalledWith(unoLink);

    onOpenLink.mockClear();
    fireEvent.click(tresCard);

    expect(onOpenLink).toHaveBeenCalledWith(tresFlyerLink);
  });

  it("redirects featured business cards to the business when highlighted links use product labels", () => {
    const monchisLink: ChatLink = {
      kind: "business",
      businessId: "biz-monchis",
      label: "Monchis Food",
      channel: "organic",
    };

    const featuredBurgerLink: ChatLink = {
      kind: "product",
      businessId: "biz-destacado",
      productId: "prod-burger",
      mediaId: "med-burger",
      label: "Hamburguesa clásica",
      channel: "highlighted",
    };

    const featuredPizzaLink: ChatLink = {
      kind: "product",
      businessId: "biz-napoli",
      productId: "prod-pizza",
      mediaId: "med-pizza",
      label: "Pizza napolitana",
      channel: "highlighted",
    };

    const onOpenLink = vi.fn();

    const chat: SupportChatController = {
      messages: [
        {
          id: "assistant-featured-products",
          role: "assistant",
          text:
            "Estos negocios venden hamburguesas:\n\n" +
            "★ Destacado Food | Comida casera con promociones. | Dirección: Calle 1 | Destacado\n" +
            "★ Pizzeria Napoli | Pizza artesanal. | Destacado\n" +
            "‣ Monchis Food | Dirección: Calle 2",
          links: [monchisLink, featuredBurgerLink, featuredPizzaLink],
          hasImage: false,
          createdAt: "2026-12-15T17:45:00.000Z",
        },
      ],
      pending: false,
      restoring: false,
      error: false,
      sendMessage: vi.fn(async () => {}),
    };

    renderWithProviders(
      <SupportChatScreen onClose={vi.fn()} onOpenLink={onOpenLink} chat={chat} />,
      { locale: "es" },
    );

    const burgerCard = screen.getByTestId("support-chat-business-card-biz-destacado");
    const pizzaCard = screen.getByTestId("support-chat-business-card-biz-napoli");

    expect(burgerCard.tagName).toBe("BUTTON");
    expect(pizzaCard.tagName).toBe("BUTTON");

    fireEvent.click(burgerCard);
    expect(onOpenLink).toHaveBeenNthCalledWith(1, {
      kind: "business",
      businessId: "biz-destacado",
      mediaId: "med-burger",
      label: "Destacado Food",
      channel: "highlighted",
    });

    fireEvent.click(pizzaCard);
    expect(onOpenLink).toHaveBeenNthCalledWith(2, {
      kind: "business",
      businessId: "biz-napoli",
      mediaId: "med-pizza",
      label: "Pizzeria Napoli",
      channel: "highlighted",
    });
  });

  it("routes featured business cards matched by summary to the business", () => {
    const featuredLink: ChatLink = {
      kind: "product",
      businessId: "biz-destacado",
      productId: "prod-burger",
      mediaId: "med-burger",
      label: "Hamburguesa clásica",
      channel: "highlighted",
    };

    const onOpenLink = vi.fn();

    const chat: SupportChatController = {
      messages: [
        {
          id: "assistant-featured-summary",
          role: "assistant",
          text:
            "Estos negocios venden hamburguesas:\n\n" +
            "★ Destacado Food | Hamburguesa clásica | Destacado",
          links: [featuredLink],
          hasImage: false,
          createdAt: "2026-12-15T17:45:00.000Z",
        },
      ],
      pending: false,
      restoring: false,
      error: false,
      sendMessage: vi.fn(async () => {}),
    };

    renderWithProviders(
      <SupportChatScreen onClose={vi.fn()} onOpenLink={onOpenLink} chat={chat} />,
      { locale: "es" },
    );

    fireEvent.click(screen.getByTestId("support-chat-business-card-biz-destacado"));

    expect(onOpenLink).toHaveBeenCalledWith({
      kind: "business",
      businessId: "biz-destacado",
      mediaId: "med-burger",
      label: "Destacado Food",
      channel: "highlighted",
    });
  });

  it("caps business cards at three and expands the rest", () => {
    const items = Array.from({ length: 5 }, (_, index) => `‣ Negocio ${index + 1}`).join("\n");

    const links: ChatLink[] = Array.from({ length: 5 }, (_, index) => ({
      kind: "business" as const,
      businessId: `biz-${index + 1}`,
      label: `Negocio ${index + 1}`,
      channel: "organic" as const,
    }));

    const chat: SupportChatController = {
      messages: [
        {
          id: "assistant-business-cap",
          role: "assistant",
          text: `Negocios:\n\n${items}`,
          links,
          hasImage: false,
          createdAt: "2026-12-15T17:45:00.000Z",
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

    expect(screen.getByTestId("support-chat-business-card-biz-1")).toBeTruthy();
    expect(screen.getByTestId("support-chat-business-card-biz-2")).toBeTruthy();
    expect(screen.getByTestId("support-chat-business-card-biz-3")).toBeTruthy();
    expect(screen.queryByTestId("support-chat-business-card-biz-4")).toBeNull();
    expect(screen.getByText("Ver todos los negocios")).toBeTruthy();
    expect(screen.getByText("+2")).toBeTruthy();

    fireEvent.click(screen.getByTestId("support-chat-more-businesses"));

    expect(screen.getByTestId("support-chat-business-card-biz-4")).toBeTruthy();
    expect(screen.getByTestId("support-chat-business-card-biz-5")).toBeTruthy();
    expect(screen.queryByText("Ver todos los negocios")).toBeNull();
  });

  it("does not render the same business card twice across blocks", () => {
    const unoLink: ChatLink = {
      kind: "business",
      businessId: "biz-uno",
      label: "Uno",
      channel: "organic",
    };

    const chat: SupportChatController = {
      messages: [
        {
          id: "assistant-duplicate",
          role: "assistant",
          text:
            "‣ Uno | Dirección: Calle 1\n\nOtras opciones destacadas:\n" +
            "★ Uno | Hamburguesas | Destacado",
          links: [unoLink],
          hasImage: false,
          createdAt: "2026-12-15T17:45:00.000Z",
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

    expect(screen.getAllByTestId("support-chat-business-card-biz-uno")).toHaveLength(1);
  });

  it("calls onClose from the back button", () => {
    const send = vi.fn();
    const { onClose } = renderChat(send);

    fireEvent.click(screen.getByTestId("support-chat-back"));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
