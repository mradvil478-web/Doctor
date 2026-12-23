import { useEffect, useState } from "react";

export function useIsMobile(valeur = 768) {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < valeur : false,
  );
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < valeur);
    window.addEventListener("resize", onResize, {
      passive: true,
    });
    return () => window.removeEventListener("resize", onResize);
  }, [valeur]);
  return isMobile;
}
