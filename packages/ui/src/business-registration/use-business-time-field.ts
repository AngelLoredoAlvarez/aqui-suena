import {
  autoFormatBusinessTimeInput,
  type BusinessTimePeriod,
  businessTimePeriod,
  completeBusinessTimeInput,
  formatBusinessTimeValue,
  parseBusinessTimeFieldInput,
  sanitizeBusinessTimeFieldInput,
} from "@aqui-suena/ui/business-registration/rules/schedule";
import { useEffect, useRef, useState } from "react";

export function useBusinessTimeField({
  value,
  onChange,
}: {
  readonly value: string;
  readonly onChange: (value: string) => void;
}): {
  readonly displayValue: string;
  readonly onChangeText: (next: string) => void;
  readonly onBlur: () => void;
} {
  const [displayValue, setDisplayValue] = useState(() => formatBusinessTimeValue(value));
  const pendingRef = useRef<string | null>(null);
  const periodRef = useRef<BusinessTimePeriod>(businessTimePeriod(value) ?? "AM");

  useEffect(() => {
    if (pendingRef.current === value) {
      pendingRef.current = null;
      return;
    }

    pendingRef.current = null;
    setDisplayValue(formatBusinessTimeValue(value));

    const period = businessTimePeriod(value);

    if (period !== null) {
      periodRef.current = period;
    }
  }, [value]);

  const commit = (canonical: string, display: string): void => {
    const period = businessTimePeriod(canonical);

    if (period !== null) {
      periodRef.current = period;
    }

    setDisplayValue(display);
    pendingRef.current = canonical;

    if (canonical !== value) {
      onChange(canonical);
    }
  };

  const onChangeText = (next: string): void => {
    const sanitized = sanitizeBusinessTimeFieldInput(next);
    const auto = autoFormatBusinessTimeInput(sanitized, periodRef.current);

    if (auto !== null) {
      commit(auto.canonical, auto.display);
      return;
    }

    setDisplayValue(sanitized);

    const canonical = parseBusinessTimeFieldInput(sanitized, periodRef.current) ?? "";
    pendingRef.current = canonical;

    if (canonical !== value) {
      onChange(canonical);
    }
  };

  const onBlur = (): void => {
    const completed = completeBusinessTimeInput(displayValue, periodRef.current);

    if (completed === null) {
      return;
    }

    const period = businessTimePeriod(completed.canonical);

    if (period !== null) {
      periodRef.current = period;
    }

    setDisplayValue(completed.display);
    pendingRef.current = completed.canonical;

    if (completed.canonical !== value) {
      onChange(completed.canonical);
    }
  };

  return { displayValue, onChangeText, onBlur };
}
