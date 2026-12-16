import { useEffect, useState } from "react";

export type AuthCountdown = {
  remaining: number;
  formatted: string;
};

function formatSeconds(total: number): string {
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;

  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function useAuthCountdown(
  initialSeconds: number,
  active = true,
  resetKey = 0,
): AuthCountdown {
  const [remaining, setRemaining] = useState(initialSeconds);

  useEffect(() => {
    setRemaining(initialSeconds);
  }, [initialSeconds, resetKey]);

  useEffect(() => {
    if (!active || remaining === 0) {
      return;
    }

    const timer = setInterval(() => {
      setRemaining((current) => (current > 0 ? current - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [active, remaining === 0]);

  return { remaining, formatted: formatSeconds(remaining) };
}
