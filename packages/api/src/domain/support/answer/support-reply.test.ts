import {
  isExplicitAppNameQuestion,
  sanitizeSupportReply,
} from "@aqui-suena/api/domain/support/answer/support-reply";
import { describe, expect, it } from "vitest";

describe("isExplicitAppNameQuestion", () => {
  it("detects the explicit app-name questions", () => {
    for (const message of [
      "¿Cómo se llama la app?",
      "¿Cómo se llama la aplicación?",
      "¿Cuál es el nombre de la app?",
      "¿Qué es esta app?",
      "¿Qué es la aplicación?",
      "¿Qué es Aquí Suena?",
      "Nombre de la app",
    ]) {
      expect(isExplicitAppNameQuestion(message)).toBe(true);
    }
  });

  it("does not treat routine product questions as explicit", () => {
    expect(isExplicitAppNameQuestion("¿Qué ferreterías abren ahora?")).toBe(false);
    expect(isExplicitAppNameQuestion("¿Cómo se llama el negocio?")).toBe(false);
    expect(isExplicitAppNameQuestion("Busca tacos en la app")).toBe(false);
  });
});

describe("sanitizeSupportReply", () => {
  it("replaces the common voseo forms with Mexican Spanish", () => {
    const reply = "Podés buscar el negocio, querés llamar, tenés horario y sos bienvenido.";

    expect(sanitizeSupportReply(reply)).toBe(
      "Puedes buscar el negocio, quieres llamar, tienes horario y eres bienvenido.",
    );
  });

  it("replaces the remaining voseo imperatives and Spain forms", () => {
    const reply =
      "Andá a la ficha, mirá el flyer, decime si te sirve, contame qué buscas, sabés que podés, hacé la llamada, poné el filtro, elegí uno, pedí el precio, buscá la dirección, llamá al negocio, escribí el mensaje. Vosotros usáis el ordenador y el móvil para conducir y coger el pedido.";

    expect(sanitizeSupportReply(reply)).toBe(
      "Ve a la ficha, mira el flyer, dime si te sirve, cuéntame qué buscas, sabes que puedes, haz la llamada, pon el filtro, elige uno, pide el precio, busca la dirección, llama al negocio, escribe el mensaje. Ustedes usan la computadora y el celular para manejar y tomar el pedido.",
    );
  });

  it("does not replace a form inside a longer word", () => {
    expect(sanitizeSupportReply("La cosos y los soses no son palabras.")).toBe(
      "La cosos y los soses no son palabras.",
    );
  });

  it("replaces the application name with la app in routine answers", () => {
    expect(sanitizeSupportReply("En Aquí Suena puedes encontrar negocios.")).toBe(
      "En la app puedes encontrar negocios.",
    );
    expect(sanitizeSupportReply("Aquí Suena tiene planes y Aquí Suena tiene soporte.")).toBe(
      "la app tiene planes y la app tiene soporte.",
    );
  });

  it("keeps the first application name when the user asked explicitly", () => {
    expect(
      sanitizeSupportReply(
        "Esta app se llama Aquí Suena. Aquí Suena te ayuda a encontrar negocios.",
        {
          allowAppName: true,
        },
      ),
    ).toBe("Esta app se llama Aquí Suena. la app te ayuda a encontrar negocios.");
  });

  it("strips URLs from the model reply", () => {
    expect(sanitizeSupportReply("Visita https://example.com/flyer para ver el flyer.")).toBe(
      "Visita para ver el flyer.",
    );
    expect(sanitizeSupportReply("Entra a www.example.com y busca el negocio.")).toBe(
      "Entra a y busca el negocio.",
    );
    expect(sanitizeSupportReply("Mira [la ficha](https://example.com/business/1).")).toBe(
      "Mira la ficha.",
    );
  });

  it("leaves ordinary replies untouched", () => {
    expect(sanitizeSupportReply("Encuentra la ferretería abierta en la app.")).toBe(
      "Encuentra la ferretería abierta en la app.",
    );
  });

  it("removes evidence meta phrases from the start of the reply", () => {
    expect(
      sanitizeSupportReply("Según la evidencia disponible, en Taquería Casa Rosa venden tacos."),
    ).toBe("En Taquería Casa Rosa venden tacos.");
    expect(
      sanitizeSupportReply("De acuerdo con la información disponible, Tacos El Profe vende tacos."),
    ).toBe("Tacos El Profe vende tacos.");
    expect(sanitizeSupportReply("Con base en los datos disponibles, hay tres taquerías.")).toBe(
      "Hay tres taquerías.",
    );
    expect(
      sanitizeSupportReply("Based on the available evidence, Tacos El Profe sells tacos."),
    ).toBe("Tacos El Profe sells tacos.");
    expect(
      sanitizeSupportReply("According to the available information, three taquerías sell tacos."),
    ).toBe("Three taquerías sell tacos.");
  });

  it("removes evidence meta phrases after a sentence boundary", () => {
    expect(
      sanitizeSupportReply(
        "Los tacos están en Taquería Casa Rosa. Según la evidencia disponible, también hay pastor.",
      ),
    ).toBe("Los tacos están en Taquería Casa Rosa. También hay pastor.");
  });

  it("removes comma-delimited evidence meta phrases", () => {
    expect(
      sanitizeSupportReply("En Taquería Casa Rosa, según la evidencia disponible, venden tacos."),
    ).toBe("En Taquería Casa Rosa, venden tacos.");
  });

  it("keeps factual uses that are not evidence meta phrases", () => {
    expect(sanitizeSupportReply("Según el horario, abre a las 9.")).toBe(
      "Según el horario, abre a las 9.",
    );
    expect(sanitizeSupportReply("La evidencia está en el flyer.")).toBe(
      "La evidencia está en el flyer.",
    );
  });
});
