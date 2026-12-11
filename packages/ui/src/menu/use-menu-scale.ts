import { menuScaleForWidth } from "@aqui-suena/ui/menu/menu-scale";
import { useEffect, useState } from "react";

export function useMenuScale(): number {
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const update = (): void => setScale(menuScaleForWidth(window.innerWidth));

    update();
    window.addEventListener("resize", update);

    return () => window.removeEventListener("resize", update);
  }, []);

  return scale;
}
