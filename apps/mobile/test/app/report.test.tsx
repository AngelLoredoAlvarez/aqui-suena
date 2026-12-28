// @vitest-environment jsdom

import ReportScreen from "@aqui-suena/mobile/app/report";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ back: vi.fn(), push: vi.fn() }));
const navigation = vi.hoisted(() => ({ params: {} as Record<string, unknown> }));
const report = vi.hoisted(() => ({ submit: vi.fn(async () => ({ recorded: true })) }));

const ui = vi.hoisted(() => ({
  parse: vi.fn((targetType: unknown, targetId: unknown) =>
    targetType === undefined || targetId === undefined
      ? null
      : {
          targetType: Array.isArray(targetType) ? targetType[0] : targetType,
          targetId: Array.isArray(targetId) ? targetId[0] : targetId,
        },
  ),
}));

vi.mock("expo-router", () => ({
  useRouter: () => router,
  useLocalSearchParams: () => navigation.params,
}));

vi.mock("@aqui-suena/api/client/reports", () => ({
  submitContentReport: report.submit,
}));

vi.mock("tamagui", () => ({
  YStack: ({ children, pb }: { children?: React.ReactNode; pb?: number }) =>
    React.createElement("div", { "data-pb": pb }, children),
}));

vi.mock("@aqui-suena/ui", () => ({
  parseReportTarget: ui.parse,
  ReportContentScreen: ({
    target,
    onBack,
    onSubmit,
    onSubmitted,
  }: {
    target: unknown;
    onBack?: () => void;
    onSubmit?: (input: { targetType: string; targetId: string }) => Promise<unknown>;
    onSubmitted?: () => void;
  }) =>
    React.createElement(
      "div",
      { "data-testid": "report-screen", "data-target": JSON.stringify(target) },
      React.createElement("button", { type: "button", onClick: onBack }, "back"),
      React.createElement(
        "button",
        {
          type: "button",
          onClick: () =>
            void onSubmit?.({ targetType: "business", targetId: "biz-1" })?.then(onSubmitted),
        },
        "submit",
      ),
    ),
}));

afterEach(cleanup);

beforeEach(() => {
  router.back.mockClear();
  report.submit.mockClear();
  navigation.params = {};
});

describe("ReportScreen", () => {
  it("parses the report target from the route params", () => {
    navigation.params = { targetType: "business", targetId: ["biz-1"] };

    render(<ReportScreen />);

    expect(screen.getByTestId("report-screen").dataset.target).toBe(
      JSON.stringify({ targetType: "business", targetId: "biz-1" }),
    );
  });

  it("renders without a target when the params are missing", () => {
    render(<ReportScreen />);

    expect(screen.getByTestId("report-screen").dataset.target).toBe("null");
  });

  it("keeps the native bottom safe-area inset around the screen", () => {
    vi.mocked(useSafeAreaInsets).mockReturnValueOnce({
      top: 0,
      bottom: 24,
      left: 0,
      right: 0,
    });

    render(<ReportScreen />);

    expect(screen.getByTestId("report-screen").parentElement?.dataset.pb).toBe("24");
  });

  it("goes back and finishes after a successful report", async () => {
    navigation.params = { targetType: "business", targetId: "biz-1" };

    render(<ReportScreen />);

    fireEvent.click(screen.getByText("back"));
    expect(router.back).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText("submit"));

    await vi.waitFor(() => {
      expect(router.back).toHaveBeenCalledTimes(2);
    });
  });
});
