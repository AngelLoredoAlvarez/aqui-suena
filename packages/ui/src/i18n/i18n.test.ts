import { defaultLocale, en, es, getDictionary, resolveLocale } from "@aqui-suena/ui/i18n/locales";
import { describe, expect, it } from "vitest";

describe("i18n contract", () => {
  it("has key parity: every es key exists in en", () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(es).sort());
  });

  it("formats the listener count in both locales", () => {
    expect(es.listening(42)).toContain("42");
    expect(en.listening(42)).toContain("42");
  });

  it("resolves exact locales", () => {
    expect(resolveLocale("es")).toBe("es");
    expect(resolveLocale("en")).toBe("en");
  });

  it("falls back from region to base", () => {
    expect(resolveLocale("es-MX")).toBe("es");
    expect(resolveLocale("en-US")).toBe("en");
    expect(resolveLocale("en_US")).toBe("en");
  });

  it("falls back to es on unknown or missing input", () => {
    expect(resolveLocale("fr")).toBe("es");
    expect(resolveLocale(undefined)).toBe("es");
    expect(resolveLocale("")).toBe("es");
    expect(defaultLocale).toBe("es");
  });

  it("getDictionary returns the matching dictionary and es by default", () => {
    expect(getDictionary("en").pause).toBe(en.pause);
    expect(getDictionary("es").pause).toBe(es.pause);
    expect(getDictionary("fr").pause).toBe(es.pause);
    expect(getDictionary(undefined).pause).toBe(es.pause);
  });

  it("ships the auth translations in both locales", () => {
    expect(es.signIn).toBe("Iniciar sesión");
    expect(en.signIn).toBe("Sign in");
    expect(es.createAccount).toBe("Crear cuenta");
    expect(en.createAccount).toBe("Create account");
    expect(es.emailLabel).toBe("Correo");
    expect(en.emailLabel).toBe("Email");
    expect(es.passwordLabel).toBe("Contraseña");
    expect(en.passwordLabel).toBe("Password");
    expect(es.showPassword).toBe("Mostrar contraseña");
    expect(en.showPassword).toBe("Show password");
    expect(es.hidePassword).toBe("Ocultar contraseña");
    expect(en.hidePassword).toBe("Hide password");
    expect(es.forgotPassword).toBe("¿Olvidaste tu contraseña?");
    expect(en.forgotPassword).toBe("Forgot your password?");
    expect(es.invalidCredentials).toContain("Correo o contraseña incorrectos");
    expect(en.invalidCredentials).toContain("Incorrect email or password");
    expect(es.codeSentTo("hola@example.com")).toContain("hola@example.com");
    expect(en.codeSentTo("hola@example.com")).toContain("hola@example.com");
    expect(es.otpDigitLabel(3)).toBe("Dígito 3");
    expect(en.otpDigitLabel(3)).toBe("Digit 3");
  });

  it("ships the beverages category in both locales", () => {
    expect(es.category("beverages")).toBe("Bebidas");
    expect(en.category("beverages")).toBe("Beverages");
    expect(es.businessCategoryHint("beverages")).toBe("Bebidas frías y licores");
    expect(en.businessCategoryHint("beverages")).toBe("Cold drinks and spirits");
  });

  it("describes cash payments with a generic reference and no store chain", () => {
    expect(es.businessPaymentMethodCash).toBe("Efectivo");
    expect(en.businessPaymentMethodCash).toBe("Cash");
    expect(es.businessPaymentGenerateCash).toBe("Generar referencia");
    expect(en.businessPaymentGenerateCash).toBe("Generate reference");
    expect(es.businessPaymentCashTitle).toBe("Paga en efectivo");
    expect(en.businessPaymentCashTitle).toBe("Pay cash");
    expect(es.businessPaymentCashReferenceLabel).toBe("Número de referencia");
    expect(en.businessPaymentCashReferenceLabel).toBe("Reference number");
    expect(es.businessPaymentCashNote).toContain("tiendas participantes");
    expect(en.businessPaymentCashNote).toContain("participating stores");
    expect(es.businessPaymentPendingNote).toContain("efectivo");
    expect(en.businessPaymentPendingNote).toContain("cash");

    for (const dictionary of [es, en]) {
      for (const value of Object.values(dictionary)) {
        if (typeof value === "string") {
          expect(value.toLowerCase()).not.toContain("oxxo");
        }
      }
    }
  });

  it("ships the business details section titles in both locales", () => {
    expect(es.businessSectionIdentity).toBe("Logo y portada");
    expect(es.businessSectionDetails).toBe("Datos del negocio");
    expect(es.businessSectionHours).toBe("Horarios de atención");
    expect(es.businessSectionService).toBe("Entrega y disponibilidad");
    expect(es.businessSectionPermissions).toBe("Permisos y legal");
    expect(en.businessSectionIdentity).toBe("Logo and cover");
    expect(en.businessSectionDetails).toBe("Business details");
    expect(en.businessSectionHours).toBe("Business hours");
    expect(en.businessSectionService).toBe("Delivery and availability");
    expect(en.businessSectionPermissions).toBe("Permissions and legal");
  });

  it("ships the 24-hour service questions in both locales", () => {
    expect(es.businessEmergency24hQuestion).toBe("¿Ofreces servicios de emergencia las 24 Horas?");
    expect(en.businessEmergency24hQuestion).toBe("Do you offer 24-hour emergency services?");
    expect(es.business24hServiceQuestion).toBe("¿Ofreces servicio las 24 Horas?");
    expect(en.business24hServiceQuestion).toBe("Do you offer 24-hour service?");
  });

  it("ships the flyer capture copy in both locales", () => {
    expect(es.businessStepFlyer).toBe("Flyer");
    expect(en.businessStepFlyer).toBe("Flyer");
    expect(es.businessFlyerTitle).toBe("Tu flyer");
    expect(en.businessFlyerTitle).toBe("Your flyer");
    expect(es.businessFlyerIntro).toBe("Sube el flyer de tu negocio. Así se verá en el carrusel.");
    expect(en.businessFlyerIntro).toBe(
      "Upload your business flyer. This is how it will look in the carousel.",
    );
    expect(es.businessFlyerUpload).toBe("Subir flyer");
    expect(en.businessFlyerUpload).toBe("Upload flyer");
    expect(es.businessFlyerChangeImage).toBe("Cambiar imagen");
    expect(en.businessFlyerChangeImage).toBe("Change image");
    expect(es.businessFlyerFormatHint).toBe("Formato vertical recomendado. JPG o PNG.");
    expect(en.businessFlyerFormatHint).toBe("Vertical format recommended. JPG or PNG.");
    expect(es.businessFlyerOwnershipDeclaration).toBe(
      "Declaro ser titular de este flyer o tener permiso para usarlo, y que no infringe derechos de terceros.",
    );
    expect(en.businessFlyerOwnershipDeclaration).toBe(
      "I declare I own this flyer or have permission to use it, and that it does not infringe third-party rights.",
    );
    expect(es.businessFlyerRequired).toBe("Selecciona el flyer de tu negocio.");
    expect(en.businessFlyerRequired).toBe("Select your business flyer.");
    expect(es.businessFlyerSave).toBe("Guardar flyer");
    expect(en.businessFlyerSave).toBe("Save flyer");
  });

  it("ships the catalog copy in both locales", () => {
    expect(es.businessStepProducts).toBe("Productos");
    expect(en.businessStepProducts).toBe("Products");
    expect(es.businessStepServices).toBe("Servicios");
    expect(en.businessStepServices).toBe("Services");
    expect(es.businessProductIngredients).toBe("Ingredientes");
    expect(es.businessWorkRelatedService).toBe("Servicio relacionado (opcional)");
    expect(es.businessWorkRelatedServiceLimit(3)).toContain("3");
    expect(en.businessWorkRelatedServiceLimit(3)).toContain("3");
    expect(en.businessWorkRelatedServiceTag("Cableado")).toBe("Service: Cableado");
    expect(en.businessProductDescription).toBe("Product description");
    expect(es.businessProductDescription).toBe("Descripción del producto");
    expect(es.businessProductPricePlaceholder).toBe("$ 0.00");
    expect(en.businessProductPricePlaceholder).toBe("$ 0.00");
    expect(es.businessProductIngredientOptions).toContain("Queso");
    expect(en.businessProductIngredientOptions).toContain("Cheese");
    expect(es.businessProductIngredientOptions.length).toBeGreaterThanOrEqual(20);
    expect(en.businessProductIngredientOptions).toHaveLength(
      es.businessProductIngredientOptions.length,
    );
    expect(es.businessProductContains).toBe("Contiene");
    expect(en.businessProductContains).toBe("Contains");
    expect(es.businessAllergen("gluten")).toBe("Gluten");
    expect(en.businessAllergen("shellfish")).toBe("Shellfish");
    expect(es.businessServiceModalityOnline).toBe("En línea");
    expect(en.businessServiceModalityOnline).toBe("Online");
    expect(es.businessServiceQuoteTitle).toBe("Precio: cotización personalizada");
    expect(en.businessServiceQuoteTitle).toBe("Price: custom quote");
    expect(es.businessWorkPrivacyWarning).toBe(
      "No incluyas nombres ni datos personales de tus clientes.",
    );
    expect(en.businessWorkPrivacyWarning).toBe(
      "Don't include your clients' names or personal data.",
    );
    expect(es.businessCatalogQuota(3, 50)).toBe("3 de 50");
    expect(en.businessCatalogQuota(3, 50)).toBe("3 of 50");
  });

  it("ships the plan selection copy in both locales", () => {
    expect(es.businessPlanTitle).toBe("Elige tu plan");
    expect(en.businessPlanTitle).toBe("Choose your plan");
    expect(es.businessPlanAnnual).toBe("Anual · 2 meses gratis");
    expect(en.businessPlanAnnual).toBe("Annual · 2 months free");
    expect(es.businessPlanName("community")).toBe("Comunidad");
    expect(en.businessPlanName("community")).toBe("Community");
    expect(es.businessPlanName("trades")).toBe("Oficios & Servicios");
    expect(en.businessPlanName("commerce")).toBe("Retail & Catalog");
    expect(es.businessPlanAudience("commerce")).toBe(
      "Para tiendas, restaurantes y comercios con productos",
    );
    expect(en.businessPlanFeatureBusinesses(3)).toBe("Up to 3 businesses per account");
    expect(es.businessPlanFeatureBusinesses(1)).toBe("1 negocio por cuenta");
    expect(es.businessPlanFeatureBusinesses(10)).toBe("Hasta 10 negocios por cuenta");
    expect(es.businessPlanFeatureServices(30)).toBe("Hasta 30 servicios con tarifa base opcional");
    expect(es.businessPlanFeatureProducts(50, 3)).toBe(
      "Catálogo de 50 productos, 3 fotos cada uno",
    );
    expect(es.businessPlanFeatureWorkGallery(10, 3)).toBe(
      "Galería de 10 trabajos con 3 fotos cada uno",
    );
    expect(es.businessPlanFeatureFlyerCooldown(15)).toBe(
      "1 flyer en el carrusel (cambio cada 15 días)",
    );
    expect(es.businessPlanMonthlyEquivalent("$99")).toBe("$99 al mes");
    expect(es.businessPlanChoose("Oficios & Servicios")).toBe("Elegir Oficios & Servicios");
    expect(en.businessPlanChoose("Trades & Services")).toBe("Choose Trades & Services");
    expect(es.businessPlanCompareUsage).toBe("Uso y capacidad");
    expect(en.businessPlanCompareBilling).toBe("Billing");
    expect(es.businessPlanCompareNotIncluded).toBe("—");
  });

  it("ships the menu session translations in both locales", () => {
    expect(es.menuSignOut).toBe("Cerrar sesión");
    expect(en.menuSignOut).toBe("Sign out");
    expect(es.menuDeleteAccount).toBe("Eliminar cuenta");
    expect(en.menuDeleteAccount).toBe("Delete account");
  });

  it("ships the owner onboarding empty-state copy in both locales", () => {
    expect(es.ownerEmptyTitle).toBe("Aún no has registrado tu negocio");
    expect(en.ownerEmptyTitle).toBe("You haven't registered your business yet");
    expect(es.ownerEmptyDescription).toBe(
      "Regístralo para aparecer en Aquí Suena. Solo te toma unos minutos.",
    );
    expect(en.ownerEmptyDescription).toBe(
      "Register it to appear on Aquí Suena. It only takes a few minutes.",
    );
    expect(es.ownerRegisterBusiness).toBe("Registrar mi negocio");
    expect(en.ownerRegisterBusiness).toBe("Register my business");
    expect(es.ownerLoadError).toBe("No pudimos cargar tus negocios.");
    expect(en.ownerLoadError).toBe("We couldn't load your businesses.");
  });

  it("ships spot upload translations in both locales", () => {
    expect(es.spotTitle).toBe("Tu spot de audio");
    expect(en.spotTitle).toBe("Your audio spot");
    expect(es.spotEmptyTitle).toBe("Aún no tienes spots");
    expect(en.spotEmptyTitle).toBe("You don't have spots yet");
    expect(es.spotBlockedTitle).toBe("Los spots son del plan Comercios & Catálogo");
    expect(es.spotDurationOfMax("0:24", 30)).toBe("0:24 de 30 s máximo");
    expect(en.spotDurationOfMax("0:24", 30)).toBe("0:24 of 30 s max");
    expect(es.spotUploadingProgress(62)).toBe("Subiendo… 62 %");
    expect(en.spotUploadingProgress(62)).toBe("Uploading… 62%");
  });

  it("ships spot translations", () => {
    expect(es.playing).toBe("Reproduciendo");
    expect(en.playing).toBe("Playing");
    expect(es.tapToEnableSound).toBe("Toca para activar el sonido");
    expect(en.tapToEnableSound).toBe("Tap to enable sound");
    expect(es.movePlayer).toBe("Mover reproductor arriba o abajo");
    expect(en.movePlayer).toBe("Move player up or down");
    expect(en.signalUnavailable).toBe("Signal unavailable, trying mirror…");
    expect(es.sheetTitle).toBe("Estaciones");
    expect(en.sheetTitle).toBe("Stations");
    expect(es.liveBadge).toBe("En vivo");
    expect(en.liveBadge).toBe("Live");
    expect(es.closeSheet).toBe("Cerrar");
    expect(en.closeSheet).toBe("Close");
    expect(es.assistantSuggestionsLabel).toBe("Sugerencias");
    expect(en.assistantSuggestionsLabel).toBe("Suggestions");
  });

  it("ships the ads carousel translations", () => {
    expect(es.open).toBe("Abierto");
    expect(en.open).toBe("Open");
    expect(es.closed).toBe("Cerrado");
    expect(en.closed).toBe("Closed");
    expect(es.delivery).toBe("Servicio a domicilio");
    expect(en.delivery).toBe("Home delivery");
    expect(es.deliveryBadge).toBe("A domicilio");
    expect(en.deliveryBadge).toBe("Delivery");
    expect(es.viewBusiness).toBe("Ver negocio");
    expect(en.viewBusiness).toBe("View business");
    expect(es.viewServices).toBe("Ver servicios");
    expect(en.viewServices).toBe("View services");
    expect(es.noSponsoredBusinesses).toBe("Aún no hay negocios patrocinados");
    expect(en.noSponsoredBusinesses).toBe("No sponsored businesses yet");
    expect(es.adGroupLabel(1, 4)).toBe("Anuncio 1 de 4");
    expect(en.adGroupLabel(1, 4)).toBe("Ad 1 of 4");
    expect(es.previousAd).toBe("Anuncio anterior");
    expect(en.previousAd).toBe("Previous ad");
    expect(es.nextAd).toBe("Anuncio siguiente");
    expect(en.nextAd).toBe("Next ad");
    expect(es.previousImage).toBe("Imagen anterior");
    expect(en.previousImage).toBe("Previous image");
    expect(es.nextImage).toBe("Imagen siguiente");
    expect(en.nextImage).toBe("Next image");
    expect(es.showImage(2, 3)).toBe("Ver imagen 2 de 3");
    expect(en.showImage(2, 3)).toBe("Show image 2 of 3");
    expect(es.category("food")).toBe("Comida");
    expect(en.category("food")).toBe("Food");
    expect(es.category("auto-parts")).toBe("Autopartes");
    expect(en.category("auto-parts")).toBe("Auto parts");
    expect(es.category("clothing")).toBe("Ropa y calzado");
    expect(en.category("clothing")).toBe("Clothing & footwear");
    expect(es.category("trades")).toBe("Oficios");
    expect(en.category("trades")).toBe("Trades");
    expect(es.category("professional")).toBe("Asesorías");
    expect(en.category("professional")).toBe("Professional services");
    expect(es.category("dentist")).toBe("Dentistas");
    expect(es.category("hvac")).toBe("Clima y A/C");
    expect(es.category("laundry")).toBe("Lavanderías");
    expect(en.category("laundry")).toBe("Laundries");
    expect(es.category("tax-advisor")).toBe("Fiscalistas");
    expect(en.category("other-trade")).toBe("Other trade");
    expect(es.category("unknown")).toBe("unknown");
    expect(es.searchPlaceholder).toBe("Nombre, categoría o producto");
    expect(es.searchResults(1)).toBe("1 negocio");
    expect(es.searchResults(3)).toBe("3 negocios");
    expect(en.searchResults(1)).toBe("1 business");
    expect(es.searchNoResultsFor("Dental")).toBe("Sin resultados para «Dental»");
    expect(es.productMatch("Licuado", "$45.00")).toBe("Producto: Licuado · $45.00");
    expect(en.opensAt("8:00 AM")).toBe("Opens 8:00 AM");
    expect(es.opensAt("8:00 AM")).toBe("Abre 8:00 AM");
  });
});
