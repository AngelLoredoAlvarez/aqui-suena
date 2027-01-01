import assert from "node:assert/strict";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import { composeSeedFlyers, flyerSvg } from "./compose-seed-flyers.mjs";

function trade(overrides = {}) {
  return {
    businessId: "seed-biz-electricidad-rangel",
    name: "Electricidad Rangel",
    subcategory: "electrician",
    phone: "+52 487 118 2043",
    address: "Calle Galeana #132, Zona Centro, Rioverde, San Luis Potosí",
    delivery: true,
    hours: { openMinute: 480, closeMinute: 1080 },
    tagline: "Electricidad y mantenimiento",
    palette: "electrician",
    services: [
      {
        id: "svc-1",
        name: "Instalación de contactos y apagadores",
        basePrice: 45000,
        workEntry: { id: "seed-work-1" },
      },
      {
        id: "svc-2",
        name: "Reparación de cortocircuitos",
        basePrice: null,
        workEntry: { id: "seed-work-2" },
      },
    ],
    ...overrides,
  };
}

describe("flyerSvg", () => {
  it("renders the trade identity, services, hours and contact block", () => {
    const svg = flyerSvg(trade(), "HERO64");

    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="1024" height="1536"/u);
    assert.match(svg, /href="data:image\/jpeg;base64,HERO64"/u);
    assert.match(svg, />Electricidad Rangel</u);
    assert.match(svg, />Electricista · Electricidad y mantenimiento</u);
    assert.match(svg, />\$450\.00</u);
    assert.match(svg, />A cotizar</u);
    assert.match(svg, />según diagnóstico y material</u);
    assert.match(svg, />Lun–Sáb 8:00–18:00</u);
    assert.match(svg, />Servicio a domicilio</u);
    assert.match(svg, />Tel\. \+52 487 118 2043</u);
    assert.match(svg, />Rioverde, San Luis Potosí</u);
  });

  it("switches the delivery copy when the trade serves only from the workshop", () => {
    const svg = flyerSvg(trade({ delivery: false }), "HERO64");

    assert.match(svg, />Atención en taller</u);
    assert.doesNotMatch(svg, /Servicio a domicilio/u);
  });

  it("escapes XML in the copy it renders", () => {
    const svg = flyerSvg(
      trade({
        name: "Cables & <Rangos>",
        tagline: 'Servicio "rápido"',
        phone: "+52 487",
      }),
      "HERO64",
    );

    assert.match(svg, />Cables &amp; &lt;Rangos&gt;</u);
    assert.match(svg, /· Servicio &quot;rápido&quot;</u);
  });

  it("falls back to the default palette and service label", () => {
    const svg = flyerSvg(trade({ palette: "unknown", subcategory: "other" }), "HERO64");

    assert.match(svg, />Servicios · Electricidad y mantenimiento</u);
    assert.match(svg, /fill="#f59e0b"/u);
  });

  it("wraps a long address over several text lines", () => {
    const svg = flyerSvg(
      trade({ address: "Calle Galeana #132, Zona Centro, Rioverde, San Luis Potosí, México" }),
      "HERO64",
    );

    assert.match(svg, /y="1378"[^>]*>Calle Galeana #132, Zona Centro, Rioverde, San</u);
    assert.match(svg, /y="1410"[^>]*>Luis Potosí, México</u);
  });
});

describe("composeSeedFlyers", () => {
  it("renders each trade, runs the image pipeline and logs the result", () => {
    const executed = [];
    const written = [];
    const logged = [];

    const composed = composeSeedFlyers({
      trades: [trade()],
      root: "/repo",
      exists: () => true,
      read: () => Buffer.from("hero-bytes"),
      write: (path, contents) => written.push({ path, contents }),
      size: () => 500_000,
      mkdir: () => {},
      exec: (command, args) => executed.push({ command, args }),
      log: (message) => logged.push(message),
    });

    const target = resolve(
      "/repo",
      ".dev/staging-seed-assets/flyers/seed-biz-electricidad-rangel.jpg",
    );

    assert.deepEqual(composed, [target]);
    assert.equal(written.length, 1);
    assert.equal(written[0].path, target.replace(/\.jpg$/, ".svg"));
    assert.match(written[0].contents, /base64,aGVyby1ieXRlcw==/u);
    assert.deepEqual(executed, [
      {
        command: "rsvg-convert",
        args: [
          "-w",
          "1024",
          "-h",
          "1536",
          "-f",
          "png",
          "-o",
          target.replace(/\.jpg$/, ".png"),
          written[0].path,
        ],
      },
      {
        command: "magick",
        args: [target.replace(/\.jpg$/, ".png"), "-strip", "-quality", "86", target],
      },
    ]);
    assert.deepEqual(logged, [`flyer: ${target} (500000 bytes)`]);
  });

  it("recompresses the flyer when the first pass exceeds one megabyte", () => {
    const executed = [];
    const sizes = [2_000_000, 750_000];
    let call = 0;

    composeSeedFlyers({
      trades: [trade()],
      root: "/repo",
      exists: () => true,
      read: () => Buffer.from("hero-bytes"),
      write: () => {},
      size: () => sizes[Math.min(call++, sizes.length - 1)],
      mkdir: () => {},
      exec: (command, args) => executed.push({ command, args }),
      log: () => {},
    });

    const target = resolve(
      "/repo",
      ".dev/staging-seed-assets/flyers/seed-biz-electricidad-rangel.jpg",
    );

    assert.deepEqual(executed.at(-1), {
      command: "magick",
      args: [target.replace(/\.jpg$/, ".png"), "-strip", "-quality", "72", target],
    });
  });

  it("fails before rendering when a trade has no hero image", () => {
    assert.throws(
      () =>
        composeSeedFlyers({
          trades: [trade()],
          root: "/repo",
          exists: () => false,
          read: () => Buffer.from(""),
          write: () => {
            throw new Error("should not write");
          },
          size: () => 0,
          mkdir: () => {},
          exec: () => {},
          log: () => {},
        }),
      /missing hero image for Electricidad Rangel: \.dev\/staging-seed-assets\/work\/seed-work-1\.jpg/u,
    );
  });
});
