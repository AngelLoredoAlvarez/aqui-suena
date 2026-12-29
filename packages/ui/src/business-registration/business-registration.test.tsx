// @vitest-environment jsdom

import { BusinessCategoryScreen } from "@aqui-suena/ui/business-registration/business-category-screen";
import { BusinessDetailsScreen } from "@aqui-suena/ui/business-registration/business-details-screen";
import { BusinessSubcategoryScreen } from "@aqui-suena/ui/business-registration/business-subcategory-screen";
import { businessRegistrationMediaLayout } from "@aqui-suena/ui/business-registration/media";
import {
  businessDetailsPath,
  businessRegistrationBackPath,
  businessSubcategoryPath,
  parseBusinessClassificationParams,
} from "@aqui-suena/ui/business-registration/routes";
import {
  validateBusinessCategorySelection,
  validateBusinessDetails,
} from "@aqui-suena/ui/business-registration/rules/business-registration-validation";
import {
  businessRegistrationClassificationComplete,
  businessRegistrationStepTabs,
} from "@aqui-suena/ui/business-registration/step-navigation";
import { en } from "@aqui-suena/ui/i18n/locales";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(cleanup);

describe("business registration validation", () => {
  it("requires a category before continuing", () => {
    expect(
      validateBusinessCategorySelection({
        category: null,
        subcategory: null,
        categoryOther: null,
        subcategoryOther: null,
      }),
    ).toEqual({ category: "required" });
  });

  it("accepts a plain category without extras", () => {
    expect(
      validateBusinessCategorySelection({
        category: "food",
        subcategory: null,
        categoryOther: null,
        subcategoryOther: null,
      }),
    ).toEqual({});
  });

  it("requires the free-text category when choosing other", () => {
    const base = {
      category: "other" as const,
      subcategory: null,
      categoryOther: "   ",
      subcategoryOther: null,
    };

    expect(validateBusinessCategorySelection(base)).toEqual({ categoryOther: "required" });
    expect(validateBusinessCategorySelection({ ...base, categoryOther: "  Librería  " })).toEqual(
      {},
    );
  });

  it("requires a subcategory for trades and professional services", () => {
    expect(
      validateBusinessCategorySelection({
        category: "trades",
        subcategory: null,
        categoryOther: null,
        subcategoryOther: null,
      }),
    ).toEqual({ subcategory: "required" });

    expect(
      validateBusinessCategorySelection({
        category: "professional",
        subcategory: null,
        categoryOther: null,
        subcategoryOther: null,
      }),
    ).toEqual({ subcategory: "required" });
  });

  it("requires the free-text subcategory for the other options", () => {
    expect(
      validateBusinessCategorySelection({
        category: "trades",
        subcategory: "other-trade",
        categoryOther: null,
        subcategoryOther: " ",
      }),
    ).toEqual({ subcategoryOther: "required" });

    expect(
      validateBusinessCategorySelection({
        category: "professional",
        subcategory: "other-professional",
        categoryOther: null,
        subcategoryOther: "  Arquitectura  ",
      }),
    ).toEqual({});
  });

  it("requires the business name, phone, address and ownership declaration", () => {
    expect(
      validateBusinessDetails({
        name: "  ",
        phone: "",
        whatsapp: "",
        address: " ",
        hours: "",
        delivery: false,
        ownsMedia: false,
      }),
    ).toEqual({
      name: "required",
      phone: "required",
      address: "required",
      ownsMedia: "required",
    });
  });

  it("rejects malformed phone and WhatsApp numbers", () => {
    expect(
      validateBusinessDetails({
        name: "Casa Rosa",
        phone: "abc",
        whatsapp: "12",
        address: "Calle Hidalgo 214",
        hours: "",
        delivery: true,
        ownsMedia: true,
      }),
    ).toEqual({ phone: "invalid", whatsapp: "invalid" });
  });

  it("accepts valid business details with an empty WhatsApp", () => {
    expect(
      validateBusinessDetails({
        name: "  Casa Rosa  ",
        phone: "487 107 8749",
        whatsapp: "",
        address: "Calle Hidalgo 214, Centro",
        hours: "Lun a vie 8:00 – 14:00",
        delivery: true,
        ownsMedia: true,
      }),
    ).toEqual({});
  });
});

describe("business registration routes", () => {
  it("builds the subcategory and details paths", () => {
    expect(businessSubcategoryPath("trades")).toBe("/owner/register/subcategory?category=trades");
    expect(
      businessDetailsPath({
        category: "trades",
        subcategory: "other-trade",
        categoryOther: null,
        subcategoryOther: " Herrero ",
      }),
    ).toBe(
      "/owner/register/details?category=trades&subcategory=other-trade&subcategoryOther=Herrero",
    );
  });

  it("resolves the previous registration form for the shared back control", () => {
    expect(businessRegistrationBackPath({ pathname: "/owner/register" })).toBe("/owner");
    expect(businessRegistrationBackPath({ pathname: "/owner/register/" })).toBe("/owner");
    expect(businessRegistrationBackPath({ pathname: "/owner/register/subcategory" })).toBe(
      "/owner/register",
    );
    expect(businessRegistrationBackPath({ pathname: "/owner/register/details" })).toBe(
      "/owner/register",
    );
    expect(
      businessRegistrationBackPath({
        pathname: "/owner/register/details",
        classification: { category: "trades", subcategory: "electrician" },
      }),
    ).toBe("/owner/register/subcategory?category=trades");
    expect(
      businessRegistrationBackPath({
        pathname: "/owner/register/details",
        classification: { category: "food", subcategory: null },
      }),
    ).toBe("/owner/register");
    expect(businessRegistrationBackPath({ pathname: "/business" })).toBeNull();
  });

  it("parses valid classification params and drops invalid values", () => {
    expect(
      parseBusinessClassificationParams({
        category: "professional",
        subcategory: "lawyer",
        subcategoryOther: "  ",
      }),
    ).toEqual({
      category: "professional",
      subcategory: "lawyer",
      categoryOther: null,
      subcategoryOther: null,
    });

    expect(
      parseBusinessClassificationParams({
        category: "not-a-category",
        subcategory: "electrician",
      }),
    ).toEqual({
      category: null,
      subcategory: null,
      categoryOther: null,
      subcategoryOther: null,
    });

    expect(
      parseBusinessClassificationParams({
        category: "trades",
        subcategory: "lawyer",
      }),
    ).toEqual({
      category: "trades",
      subcategory: null,
      categoryOther: null,
      subcategoryOther: null,
    });
  });
});

describe("business registration step navigation", () => {
  const emptyClassification = {
    category: null,
    subcategory: null,
    categoryOther: null,
    subcategoryOther: null,
  } as const;

  it("gates the details form until the classification is complete", () => {
    expect(businessRegistrationClassificationComplete(emptyClassification)).toBe(false);
    expect(
      businessRegistrationClassificationComplete({
        ...emptyClassification,
        category: "other",
        categoryOther: "  ",
      }),
    ).toBe(false);
    expect(
      businessRegistrationClassificationComplete({
        ...emptyClassification,
        category: "other",
        categoryOther: "Librería",
      }),
    ).toBe(true);

    const emptyTabs = businessRegistrationStepTabs({
      classification: emptyClassification,
      activeStep: "category",
    });

    expect(emptyTabs.map((tab) => [tab.id, tab.enabled])).toEqual([
      ["category", true],
      ["details", false],
      ["plan", false],
      ["publish", false],
    ]);

    const tradesTabs = businessRegistrationStepTabs({
      classification: { ...emptyClassification, category: "trades" },
      activeStep: "category",
    });

    expect(tradesTabs).toEqual([
      {
        id: "category",
        target: "/owner/register",
        enabled: true,
        current: true,
        completed: true,
      },
      {
        id: "subcategory",
        target: "/owner/register/subcategory?category=trades",
        enabled: true,
        current: false,
        completed: false,
        subcategoryCategory: "trades",
      },
      {
        id: "details",
        target: "/owner/register/details",
        enabled: false,
        current: false,
        completed: false,
      },
      {
        id: "plan",
        target: "",
        enabled: false,
        current: false,
        completed: false,
      },
      {
        id: "publish",
        target: "",
        enabled: false,
        current: false,
        completed: false,
      },
    ]);

    const completeTabs = businessRegistrationStepTabs({
      classification: {
        category: "trades",
        subcategory: "electrician",
        categoryOther: null,
        subcategoryOther: null,
      },
      details: {
        name: "Casa Rosa",
        phone: "487 107 8749",
        whatsapp: "",
        address: "Calle Hidalgo 214",
        hours: "",
        delivery: false,
        ownsMedia: true,
      },
      activeStep: "details",
    });

    expect(completeTabs.find((tab) => tab.id === "subcategory")?.completed).toBe(true);
    expect(completeTabs.find((tab) => tab.id === "details")).toMatchObject({
      enabled: true,
      current: true,
      completed: true,
      target: "/owner/register/details?category=trades&subcategory=electrician",
    });
  });

  it("renders clickable top tabs for enabled forms and blocks disabled ones", () => {
    const classification = {
      ...emptyClassification,
      category: "food" as const,
    };
    const tabs = businessRegistrationStepTabs({
      classification,
      activeStep: "category",
    });
    const onSelectStep = vi.fn();

    renderWithProviders(
      <BusinessCategoryScreen
        variant="mobile"
        initialCategory="food"
        tabs={tabs}
        onSelectStep={onSelectStep}
      />,
    );

    const detailsTab = screen.getByTestId("business-step-tab-details");

    expect(screen.getByTestId("business-step-tab-category").getAttribute("aria-selected")).toBe(
      "true",
    );
    expect(detailsTab.getAttribute("aria-disabled")).not.toBe("true");

    fireEvent.click(detailsTab);

    expect(onSelectStep).toHaveBeenCalledWith(tabs.find((tab) => tab.id === "details"));
  });

  it("does not navigate to the details tab before the category is complete", () => {
    const tabs = businessRegistrationStepTabs({
      classification: emptyClassification,
      activeStep: "category",
    });
    const onSelectStep = vi.fn();

    renderWithProviders(
      <BusinessCategoryScreen variant="mobile" tabs={tabs} onSelectStep={onSelectStep} />,
    );

    const detailsTab = screen.getByTestId("business-step-tab-details");

    expect(detailsTab.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(detailsTab);

    expect(onSelectStep).not.toHaveBeenCalled();
  });
});

describe("BusinessCategoryScreen", () => {
  it("renders the category grid and selects a plain category", () => {
    const onSubmit = vi.fn();
    renderWithProviders(<BusinessCategoryScreen variant="mobile" onSubmit={onSubmit} />);

    expect(screen.getByText(en.businessCategoryTitle)).not.toBeNull();
    expect(screen.getByText(en.businessCategoryIntro)).not.toBeNull();
    expect(screen.getByTestId("business-category-food")).not.toBeNull();
    expect(screen.getByTestId("business-category-other")).not.toBeNull();

    fireEvent.click(screen.getByTestId("business-category-food"));
    expect(screen.getByTestId("business-category-food").getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(screen.getByTestId("business-continue"));
    expect(onSubmit).toHaveBeenCalledWith({ category: "food", categoryOther: null });
  });

  it("asks for a category when continuing without one", () => {
    const onSubmit = vi.fn();
    renderWithProviders(<BusinessCategoryScreen variant="web" onSubmit={onSubmit} />);

    fireEvent.click(screen.getByTestId("business-continue"));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toContain(en.businessCategoryRequired);
  });

  it("opens the subcategory screen when choosing trades or professional services", () => {
    const onOpenSubcategory = vi.fn();
    const onSubmit = vi.fn();
    renderWithProviders(
      <BusinessCategoryScreen
        variant="mobile"
        onSubmit={onSubmit}
        onOpenSubcategory={onOpenSubcategory}
      />,
    );

    fireEvent.click(screen.getByTestId("business-category-trades"));
    fireEvent.click(screen.getByTestId("business-category-professional"));

    expect(onOpenSubcategory.mock.calls).toEqual([["trades"], ["professional"]]);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("requires the free-text category when choosing other", () => {
    const onSubmit = vi.fn();
    renderWithProviders(<BusinessCategoryScreen variant="mobile" onSubmit={onSubmit} />);

    fireEvent.click(screen.getByTestId("business-category-other"));
    fireEvent.click(screen.getByTestId("business-continue"));

    expect(screen.getByRole("alert").textContent).toContain(en.businessOtherCategoryRequired);

    fireEvent.change(screen.getByTestId("business-other-category"), {
      target: { value: "  Librería  " },
    });
    fireEvent.click(screen.getByTestId("business-continue"));

    expect(onSubmit).toHaveBeenCalledWith({ category: "other", categoryOther: "Librería" });
  });

  it("emits draft changes when selecting a category or typing the other value", () => {
    const onDraftChange = vi.fn();
    renderWithProviders(<BusinessCategoryScreen variant="mobile" onDraftChange={onDraftChange} />);

    fireEvent.click(screen.getByTestId("business-category-other"));

    expect(onDraftChange).toHaveBeenLastCalledWith({ category: "other", categoryOther: "" });

    fireEvent.change(screen.getByTestId("business-other-category"), {
      target: { value: "Librería" },
    });

    expect(onDraftChange).toHaveBeenLastCalledWith({
      category: "other",
      categoryOther: "Librería",
    });
  });

  it("emits the selected category before opening the subcategory step", () => {
    const onDraftChange = vi.fn();

    const onOpenSubcategory = vi.fn();

    renderWithProviders(
      <BusinessCategoryScreen
        variant="mobile"
        onDraftChange={onDraftChange}
        onOpenSubcategory={onOpenSubcategory}
      />,
    );

    fireEvent.click(screen.getByTestId("business-category-trades"));

    expect(onDraftChange).toHaveBeenCalledWith({ category: "trades", categoryOther: "" });
    expect(onOpenSubcategory).toHaveBeenCalledWith("trades");
  });

  it("hydrates the saved category and other text", () => {
    renderWithProviders(
      <BusinessCategoryScreen
        variant="mobile"
        initialCategory="other"
        initialCategoryOther="Librería"
      />,
    );

    expect(screen.getByTestId("business-category-other").getAttribute("aria-pressed")).toBe("true");
    expect((screen.getByTestId("business-other-category") as HTMLInputElement).value).toBe(
      "Librería",
    );
  });
});

describe("BusinessSubcategoryScreen", () => {
  it("renders trades and submits a selected subcategory", () => {
    const onSubmit = vi.fn();
    renderWithProviders(
      <BusinessSubcategoryScreen variant="tablet" category="trades" onSubmit={onSubmit} />,
    );

    expect(screen.getByText(en.businessTradeTitle)).not.toBeNull();
    expect(screen.getByTestId("business-subcategory-electrician")).not.toBeNull();

    fireEvent.click(screen.getByTestId("business-subcategory-electrician"));
    fireEvent.click(screen.getByTestId("business-continue"));

    expect(onSubmit).toHaveBeenCalledWith({
      subcategory: "electrician",
      subcategoryOther: null,
    });
  });

  it("renders professional services and requires the free-text specialty", () => {
    const onSubmit = vi.fn();
    renderWithProviders(
      <BusinessSubcategoryScreen variant="web" category="professional" onSubmit={onSubmit} />,
    );

    expect(screen.getByText(en.businessProfessionalTitle)).not.toBeNull();

    fireEvent.click(screen.getByTestId("business-subcategory-other-professional"));
    fireEvent.click(screen.getByTestId("business-continue"));
    expect(screen.getByRole("alert").textContent).toContain(en.businessOtherProfessionalRequired);

    fireEvent.change(screen.getByTestId("business-other-subcategory"), {
      target: { value: "  Arquitectura  " },
    });
    fireEvent.click(screen.getByTestId("business-continue"));

    expect(onSubmit).toHaveBeenCalledWith({
      subcategory: "other-professional",
      subcategoryOther: "Arquitectura",
    });
  });

  it("shows an error when continuing without a subcategory", () => {
    const onSubmit = vi.fn();
    renderWithProviders(
      <BusinessSubcategoryScreen variant="mobile" category="trades" onSubmit={onSubmit} />,
    );

    fireEvent.click(screen.getByTestId("business-continue"));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toContain(en.businessSubcategoryRequired);
  });

  it("emits draft changes for the subtype and its free text", () => {
    const onDraftChange = vi.fn();

    renderWithProviders(
      <BusinessSubcategoryScreen
        variant="mobile"
        category="professional"
        onDraftChange={onDraftChange}
      />,
    );

    fireEvent.click(screen.getByTestId("business-subcategory-other-professional"));

    expect(onDraftChange).toHaveBeenLastCalledWith({
      subcategory: "other-professional",
      subcategoryOther: "",
    });

    fireEvent.change(screen.getByTestId("business-other-subcategory"), {
      target: { value: "Arquitectura" },
    });

    expect(onDraftChange).toHaveBeenLastCalledWith({
      subcategory: "other-professional",
      subcategoryOther: "Arquitectura",
    });
  });

  it("hydrates the saved subtype and free text", () => {
    renderWithProviders(
      <BusinessSubcategoryScreen
        variant="mobile"
        category="trades"
        initialSubcategory="other-trade"
        initialOther="Herrería"
      />,
    );

    expect(
      screen.getByTestId("business-subcategory-other-trade").getAttribute("aria-pressed"),
    ).toBe("true");
    expect((screen.getByTestId("business-other-subcategory") as HTMLInputElement).value).toBe(
      "Herrería",
    );
  });
});

describe("BusinessDetailsScreen", () => {
  it("renders all business data fields and the logo and cover pickers", () => {
    const onPickLogo = vi.fn(async () => null);
    const onPickCover = vi.fn(async () => null);

    renderWithProviders(
      <BusinessDetailsScreen
        variant="mobile"
        onPickLogo={onPickLogo}
        onPickCover={onPickCover}
        onSubmit={vi.fn()}
      />,
    );

    expect(screen.getByText(en.businessNameLabel)).not.toBeNull();
    expect(screen.getByText(en.phone)).not.toBeNull();
    expect(screen.getByText(en.whatsapp)).not.toBeNull();
    expect(screen.getByText(en.address)).not.toBeNull();
    expect(screen.getByText(en.schedule)).not.toBeNull();
    expect(screen.getByText(en.delivery)).not.toBeNull();
    expect(screen.getByText(en.businessOwnershipDeclaration)).not.toBeNull();
    expect(screen.getByText(en.businessCoverUpload)).not.toBeNull();

    fireEvent.click(screen.getByTestId("business-logo-upload"));
    expect(onPickLogo).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByTestId("business-cover-upload"));
    expect(onPickCover).toHaveBeenCalledOnce();
  });

  it("sizes the media inputs like the business detail screen on each variant", () => {
    expect(businessRegistrationMediaLayout("mobile")).toEqual({
      logoSize: 72,
      logoRounded: 20,
      coverHeight: 84,
    });
    expect(businessRegistrationMediaLayout("tablet")).toEqual({
      logoSize: 80,
      logoRounded: 20,
      coverHeight: 108,
    });
    expect(businessRegistrationMediaLayout("web")).toEqual({
      logoSize: 96,
      logoRounded: 24,
      coverHeight: 156,
    });

    renderWithProviders(<BusinessDetailsScreen variant="mobile" />);
    const mediaOverlay = screen.getByTestId("business-media-overlay");
    const logoOverlay = screen.getByTestId("business-logo-overlay");
    const logoInput = screen.getByTestId("business-logo-upload");
    const coverInput = screen.getByTestId("business-cover-upload");

    expect(getComputedStyle(mediaOverlay).position).toBe("relative");
    expect(getComputedStyle(mediaOverlay).width).toBe("100%");
    expect(getComputedStyle(logoOverlay).position).toBe("absolute");
    expect(logoOverlay.contains(logoInput)).toBe(true);
    expect(mediaOverlay.contains(coverInput)).toBe(true);
    expect(getComputedStyle(logoInput).width).toBe("72px");
    expect(getComputedStyle(logoInput).height).toBe("72px");
    expect(getComputedStyle(coverInput).width).toBe("100%");
    expect(getComputedStyle(coverInput).height).toBe("84px");
    cleanup();

    renderWithProviders(<BusinessDetailsScreen variant="web" />);
    expect(getComputedStyle(screen.getByTestId("business-logo-upload")).width).toBe("96px");
    expect(getComputedStyle(screen.getByTestId("business-logo-upload")).height).toBe("96px");
    expect(getComputedStyle(screen.getByTestId("business-cover-upload")).height).toBe("156px");
  });

  it("keeps the legal notice and its terms and privacy links visible below the checkbox", () => {
    renderWithProviders(<BusinessDetailsScreen variant="mobile" />);

    const legal = screen.getByTestId("business-legal-text");

    expect(getComputedStyle(legal).flexGrow).toBe("0");
    expect(screen.getByText(en.termsAndConditions)).not.toBeNull();
    expect(screen.getByText(en.privacyNotice)).not.toBeNull();
  });

  it("fits every registration label to narrow screen widths", () => {
    const rectSpy = vi
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockReturnValue({ width: 60 } as DOMRect);

    try {
      renderWithProviders(<BusinessDetailsScreen variant="mobile" />);
    } finally {
      rectSpy.mockRestore();
    }

    expect(
      getComputedStyle(screen.getByText(en.businessStepLabel(2, en.businessStepBusiness))).fontSize,
    ).toBe("9px");
    expect(getComputedStyle(screen.getByText(en.businessCoverUpload)).fontSize).toBe("9px");
    expect(getComputedStyle(screen.getByText(en.delivery)).fontSize).toBe("10px");
    expect(getComputedStyle(screen.getByText(en.businessOwnershipDeclaration)).fontSize).toBe(
      "10px",
    );
    expect(getComputedStyle(screen.getByText(en.businessNameLabel)).fontSize).toBe("10px");
  });

  it("centers the logo vertically over the cover on mobile while keeping it bottom-left on wider views", () => {
    renderWithProviders(<BusinessDetailsScreen variant="mobile" />);
    expect(getComputedStyle(screen.getByTestId("business-logo-overlay")).top).toBe("6px");
    expect(getComputedStyle(screen.getByTestId("business-logo-overlay")).left).toBe("8px");
    cleanup();

    renderWithProviders(<BusinessDetailsScreen variant="web" />);

    const webLogoOverlay = getComputedStyle(screen.getByTestId("business-logo-overlay"));

    expect(webLogoOverlay.bottom).toBe("8px");
    expect(webLogoOverlay.top).not.toBe("6px");
  });

  it("renders icon placeholders for the logo and cover inputs", () => {
    renderWithProviders(<BusinessDetailsScreen variant="mobile" />);

    const logoInput = screen.getByTestId("business-logo-upload");
    const coverInput = screen.getByTestId("business-cover-upload");

    expect(logoInput.querySelector("svg")).not.toBeNull();
    expect(screen.queryByText(en.businessLogoUpload)).toBeNull();
    expect(coverInput.querySelector("svg")).not.toBeNull();
    expect(screen.getByText(en.businessCoverUpload)).not.toBeNull();
  });

  it("shows the selected logo and cover previews inside the media inputs", async () => {
    const onPickLogo = vi.fn(async () => ({
      uri: "data:image/webp;base64,LOGO",
      mimeType: "image/webp",
    }));

    const onPickCover = vi.fn(async () => ({
      uri: "data:image/webp;base64,COVER",
      mimeType: "image/webp",
    }));

    renderWithProviders(
      <BusinessDetailsScreen variant="mobile" onPickLogo={onPickLogo} onPickCover={onPickCover} />,
    );

    expect(screen.getByTestId("business-logo-upload").querySelector("svg")).not.toBeNull();
    expect(screen.getByText(en.businessCoverUpload)).not.toBeNull();

    fireEvent.click(screen.getByTestId("business-logo-upload"));
    fireEvent.click(screen.getByTestId("business-cover-upload"));

    await waitFor(() => {
      const logoImage = screen.getByTestId("business-logo-upload").querySelector("img");

      expect(logoImage?.getAttribute("src")).toBe("data:image/webp;base64,LOGO");
      expect(logoImage?.getAttribute("alt")).toBe(en.businessLogoUpload);
    });

    await waitFor(() => {
      const coverImage = screen.getByTestId("business-cover-upload").querySelector("img");

      expect(coverImage?.getAttribute("src")).toBe("data:image/webp;base64,COVER");
      expect(coverImage?.getAttribute("alt")).toBe(en.businessCoverUpload);
    });
  });

  it("keeps the placeholder when the picker is cancelled and reports picker failures", async () => {
    const onPickLogo = vi.fn(async () => null);

    const onPickCover = vi.fn(async () => {
      throw new Error("picker failed");
    });

    renderWithProviders(
      <BusinessDetailsScreen variant="mobile" onPickLogo={onPickLogo} onPickCover={onPickCover} />,
    );

    fireEvent.click(screen.getByTestId("business-logo-upload"));
    await waitFor(() => expect(onPickLogo).toHaveBeenCalledOnce());
    expect(screen.getByTestId("business-logo-upload").querySelector("svg")).not.toBeNull();

    fireEvent.click(screen.getByTestId("business-cover-upload"));

    expect(await screen.findByText(en.businessMediaUploadError)).not.toBeNull();
    expect(screen.getByText(en.businessCoverUpload)).not.toBeNull();
  });

  it("validates required fields, phone format and ownership", () => {
    const onSubmit = vi.fn();
    renderWithProviders(<BusinessDetailsScreen variant="web" onSubmit={onSubmit} />);

    fireEvent.click(screen.getByTestId("business-continue"));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getAllByText(en.requiredField).length).toBeGreaterThanOrEqual(3);
    expect(screen.getByText(en.businessOwnershipRequired)).not.toBeNull();

    fireEvent.change(screen.getByTestId("business-phone"), { target: { value: "abc" } });
    fireEvent.change(screen.getByTestId("business-whatsapp"), { target: { value: "12" } });
    fireEvent.click(screen.getByTestId("business-continue"));

    expect(screen.getByText(en.businessPhoneInvalid)).not.toBeNull();
    expect(screen.getByText(en.businessWhatsappInvalid)).not.toBeNull();
  });

  it("submits trimmed valid details and invokes legal links", () => {
    const onSubmit = vi.fn();
    const onTerms = vi.fn();
    const onPrivacy = vi.fn();
    renderWithProviders(
      <BusinessDetailsScreen
        variant="tablet"
        onSubmit={onSubmit}
        onTerms={onTerms}
        onPrivacy={onPrivacy}
      />,
    );

    fireEvent.change(screen.getByTestId("business-name"), {
      target: { value: "  Desayunos Casa Rosa  " },
    });
    fireEvent.change(screen.getByTestId("business-phone"), {
      target: { value: "487 107 8749" },
    });
    fireEvent.change(screen.getByTestId("business-whatsapp"), {
      target: { value: "487 107 8749" },
    });
    fireEvent.change(screen.getByTestId("business-address"), {
      target: { value: "  Calle Hidalgo 214, Centro  " },
    });
    fireEvent.change(screen.getByTestId("business-schedule"), {
      target: { value: "  Lun a vie 8:00 – 14:00  " },
    });
    fireEvent.click(screen.getByTestId("business-delivery"));
    fireEvent.click(screen.getByTestId("business-ownership"));
    fireEvent.click(screen.getByText(en.termsAndConditions));
    fireEvent.click(screen.getByText(en.privacyNotice));
    fireEvent.click(screen.getByTestId("business-continue"));

    expect(onTerms).toHaveBeenCalledOnce();
    expect(onPrivacy).toHaveBeenCalledOnce();
    expect(onSubmit).toHaveBeenCalledWith({
      name: "Desayunos Casa Rosa",
      phone: "487 107 8749",
      whatsapp: "487 107 8749",
      address: "Calle Hidalgo 214, Centro",
      hours: "Lun a vie 8:00 – 14:00",
      delivery: true,
      ownsMedia: true,
    });
  });

  it("emits draft changes as fields and toggles change and hydrates initial values", () => {
    const onDraftChange = vi.fn();

    renderWithProviders(
      <BusinessDetailsScreen
        variant="mobile"
        initialValue={{
          name: "Casa Rosa",
          phone: "",
          whatsapp: "",
          address: "Calle Hidalgo 214",
          hours: "",
          delivery: false,
          ownsMedia: true,
        }}
        onDraftChange={onDraftChange}
      />,
    );

    expect((screen.getByTestId("business-name") as HTMLInputElement).value).toBe("Casa Rosa");
    expect((screen.getByTestId("business-address") as HTMLInputElement).value).toBe(
      "Calle Hidalgo 214",
    );

    fireEvent.change(screen.getByTestId("business-phone"), {
      target: { value: "487 107 8749" },
    });

    expect(onDraftChange).toHaveBeenLastCalledWith({
      name: "Casa Rosa",
      phone: "487 107 8749",
      whatsapp: "",
      address: "Calle Hidalgo 214",
      hours: "",
      delivery: false,
      ownsMedia: true,
    });

    fireEvent.click(screen.getByTestId("business-delivery"));

    expect(onDraftChange).toHaveBeenLastCalledWith({
      name: "Casa Rosa",
      phone: "487 107 8749",
      whatsapp: "",
      address: "Calle Hidalgo 214",
      hours: "",
      delivery: true,
      ownsMedia: true,
    });
  });
});
