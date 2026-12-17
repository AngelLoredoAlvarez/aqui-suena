import { useEffect, useState } from "react";

const BOOT_SPLASH_DURATION_MS = 2000;

let completed = false;

export function resetBootSplashForTests(): void {
  completed = false;
}

export function useBootSplash(): boolean {
  const [booted, setBooted] = useState(completed);

  useEffect(() => {
    if (booted) {
      return;
    }

    const timer = setTimeout(() => {
      completed = true;
      setBooted(true);
    }, BOOT_SPLASH_DURATION_MS);

    return () => clearTimeout(timer);
  }, [booted]);

  return booted;
}
