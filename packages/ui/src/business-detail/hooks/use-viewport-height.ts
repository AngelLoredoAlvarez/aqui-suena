import { useEffect, useState } from "react";

export function useViewportHeight(): number {
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const update = (): void => setHeight(window.innerHeight);

    update();
    window.addEventListener("resize", update);

    return () => window.removeEventListener("resize", update);
  }, []);

  return height;
}
