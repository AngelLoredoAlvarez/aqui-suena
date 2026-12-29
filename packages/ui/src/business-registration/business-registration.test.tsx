// @vitest-environment jsdom

import { BusinessCategoryScreen } from "@aqui-suena/ui/business-registration/business-category-screen";
import { BusinessDetailsScreen } from "@aqui-suena/ui/business-registration/business-details-screen";
import { BusinessSubcategoryScreen } from "@aqui-suena/ui/business-registration/business-subcategory-screen";
import {
  businessDetailsPath,
  businessSubcategoryPath,
  parseBusinessClassificationParams,
} from "@aqui-suena/ui/business-registration/routes";
import {
  validateBusinessCategorySelection,
  validateBusinessDetails,
} from "@aqui-suena/ui/business-registration/rules/business-registration-validation";
import { en } from "@aqui-suena/ui/i18n/locales";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, fireEvent, screen } from "@testing-library/react";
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
});

describe("BusinessDetailsScreen", () => {
  it("renders all business data fields and the logo picker", () => {
    const onPickLogo = vi.fn();
    renderWithProviders(
      <BusinessDetailsScreen variant="mobile" onPickLogo={onPickLogo} onSubmit={vi.fn()} />,
    );

    expect(screen.getByText(en.businessNameLabel)).not.toBeNull();
    expect(screen.getByText(en.phone)).not.toBeNull();
    expect(screen.getByText(en.whatsapp)).not.toBeNull();
    expect(screen.getByText(en.address)).not.toBeNull();
    expect(screen.getByText(en.schedule)).not.toBeNull();
    expect(screen.getByText(en.delivery)).not.toBeNull();
    expect(screen.getByText(en.businessOwnershipDeclaration)).not.toBeNull();

    fireEvent.click(screen.getByTestId("business-logo-upload"));
    expect(onPickLogo).toHaveBeenCalledOnce();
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
});
