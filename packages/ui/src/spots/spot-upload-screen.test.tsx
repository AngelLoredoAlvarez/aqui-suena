// @vitest-environment jsdom

import { en, es } from "@aqui-suena/ui/i18n/locales";
import { SpotUploadScreen } from "@aqui-suena/ui/spots/spot-upload-screen";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(cleanup);

function ownership(
  overrides: Partial<{
    ownershipAccepted: boolean;
    onToggleOwnership: () => void;
    ownershipError: boolean;
  }> = {},
) {
  return {
    ownershipAccepted: false,
    onToggleOwnership: vi.fn(),
    ownershipError: false,
    ...overrides,
  };
}

describe("SpotUploadScreen", () => {
  it("renders the empty state with ownership declaration and upload action", () => {
    const onUpload = vi.fn();
    const onToggleOwnership = vi.fn();

    renderWithProviders(
      <SpotUploadScreen
        variant="mobile"
        mode="empty"
        {...ownership({ onToggleOwnership })}
        onUpload={onUpload}
      />,
    );

    expect(screen.getByText(en.spotTitle)).not.toBeNull();
    expect(screen.getByText(en.spotEmptyTitle)).not.toBeNull();
    expect(screen.getByText(en.spotEmptyBody)).not.toBeNull();
    expect(screen.getByTestId("spot-ownership").getAttribute("aria-checked")).toBe("false");
    expect(screen.getByText(en.spotOwnershipDeclaration)).not.toBeNull();

    fireEvent.click(screen.getByTestId("spot-ownership"));
    fireEvent.click(screen.getByTestId("spot-upload"));

    expect(onToggleOwnership).toHaveBeenCalledTimes(1);
    expect(onUpload).toHaveBeenCalledTimes(1);
  });

  it("shows the ownership error when the declaration is missing", () => {
    renderWithProviders(
      <SpotUploadScreen
        variant="web"
        mode="empty"
        {...ownership({ ownershipError: true })}
        onUpload={vi.fn()}
      />,
    );

    expect(screen.getByText(en.businessOwnershipRequired)).not.toBeNull();
  });

  it("renders the blocked state for ineligible plans and opens plans", () => {
    const onSeePlans = vi.fn();

    renderWithProviders(
      <SpotUploadScreen variant="tablet" mode="blocked" onSeePlans={onSeePlans} />,
    );

    expect(screen.getByTestId("spot-blocked")).not.toBeNull();
    expect(screen.getByText(en.spotBlockedTitle)).not.toBeNull();
    expect(screen.getByText(en.spotBlockedBody)).not.toBeNull();
    expect(screen.queryByTestId("spot-ownership")).toBeNull();

    fireEvent.click(screen.getByTestId("spot-see-plans"));
    expect(onSeePlans).toHaveBeenCalledTimes(1);
  });

  it("renders a saved spot with preview, replace, delete, active switch and save", () => {
    const onTogglePreview = vi.fn();
    const onReplace = vi.fn();
    const onDelete = vi.fn();
    const onToggleActive = vi.fn();
    const onSave = vi.fn();

    renderWithProviders(
      <SpotUploadScreen
        variant="web"
        mode="ready"
        {...ownership({ ownershipAccepted: true })}
        spot={{ fileName: "Spot desayunos.mp3", durationSeconds: 24 }}
        active
        isPlaying={false}
        onTogglePreview={onTogglePreview}
        onReplace={onReplace}
        onDelete={onDelete}
        onToggleActive={onToggleActive}
        onSave={onSave}
      />,
    );

    expect(screen.getByText("Spot desayunos.mp3")).not.toBeNull();
    expect(screen.getByText("0:24 of 30 s max")).not.toBeNull();
    expect(screen.getByTestId("spot-preview-toggle").getAttribute("aria-label")).toBe(
      en.spotPreviewPlay,
    );
    expect(screen.getByText(en.spotFrequencyTitle)).not.toBeNull();
    expect(screen.getByText(en.spotFrequencyBody)).not.toBeNull();
    expect(screen.getByTestId("spot-active-switch").getAttribute("aria-checked")).toBe("true");

    fireEvent.click(screen.getByTestId("spot-preview-toggle"));
    fireEvent.click(screen.getByTestId("spot-replace"));
    fireEvent.click(screen.getByTestId("spot-delete"));
    fireEvent.click(screen.getByTestId("spot-active-switch"));
    fireEvent.click(screen.getByTestId("spot-save"));

    expect(onTogglePreview).toHaveBeenCalledTimes(1);
    expect(onReplace).toHaveBeenCalledTimes(1);
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onToggleActive).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it("switches the preview label while playing and falls back to the max duration", () => {
    renderWithProviders(
      <SpotUploadScreen
        variant="mobile"
        mode="ready"
        {...ownership({ ownershipAccepted: true })}
        spot={{ fileName: "Spot.mp3", durationSeconds: null }}
        active={false}
        isPlaying
        onTogglePreview={vi.fn()}
        onReplace={vi.fn()}
        onDelete={vi.fn()}
        onToggleActive={vi.fn()}
        onSave={vi.fn()}
      />,
    );

    expect(screen.getByTestId("spot-preview-toggle").getAttribute("aria-label")).toBe(
      en.spotPreviewPause,
    );
    expect(screen.getByText("Up to 30 s max")).not.toBeNull();
  });

  it("renders the uploading state with progress, normalization note, legal links and cancel", () => {
    const onCancelUpload = vi.fn();
    const onTerms = vi.fn();
    const onPrivacy = vi.fn();

    renderWithProviders(
      <SpotUploadScreen
        variant="mobile"
        mode="uploading"
        fileName="Spot desayunos.mp3"
        progress={62}
        onCancelUpload={onCancelUpload}
        onTerms={onTerms}
        onPrivacy={onPrivacy}
      />,
    );

    expect(screen.getByText("Spot desayunos.mp3")).not.toBeNull();
    expect(screen.getByText("Uploading… 62%")).not.toBeNull();
    expect(screen.getByText(en.spotNormalizeAfterUpload)).not.toBeNull();
    expect(screen.getByText(en.termsAndConditions)).not.toBeNull();
    expect(screen.getByText(en.privacyNotice)).not.toBeNull();

    fireEvent.click(screen.getByTestId("spot-cancel-upload"));
    expect(onCancelUpload).toHaveBeenCalledTimes(1);
  });

  it("renders the upload error state and retries", () => {
    const onRetry = vi.fn();

    renderWithProviders(
      <SpotUploadScreen
        variant="mobile"
        mode="error"
        fileName="Spot desayunos.mp3"
        onRetry={onRetry}
      />,
    );

    expect(screen.getByText("Spot desayunos.mp3")).not.toBeNull();
    expect(screen.getByText(en.spotUploadError)).not.toBeNull();

    fireEvent.click(screen.getByTestId("spot-retry"));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("renders a load error with retry and ships Spanish copy", () => {
    const onRetry = vi.fn();

    renderWithProviders(<SpotUploadScreen variant="web" mode="load-error" onRetry={onRetry} />, {
      locale: "es",
    });

    expect(screen.getByText(es.spotLoadError)).not.toBeNull();
    expect(screen.getByText(es.spotTitle)).not.toBeNull();

    fireEvent.click(screen.getByTestId("spot-retry"));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
