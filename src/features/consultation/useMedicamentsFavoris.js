import { useCallback, useEffect, useMemo, useState } from "react";

const FAVORIS_KEY_PREFIX = "doctor:medicaments-favoris:";

function lireFavoris(valeur) {
  if (typeof window === "undefined") {
    return [];
  }
  try {
    const item = window.localStorage.getItem(valeur);
    if (!item) {
      return [];
    }
    const favoris = JSON.parse(item);
    if (!Array.isArray(favoris)) {
      return [];
    }
    const favorisFiltresMappes = favoris
      .filter((texte) => typeof texte == "string" && texte.trim() !== "")
      .map((texte) => texte.trim());
    return [...new Set(favorisFiltresMappes)];
  } catch {
    return [];
  }
}

export function useMedicamentsFavoris(valeur) {
  const valeur2 = useMemo(
    () => `${FAVORIS_KEY_PREFIX}${valeur ?? "compte"}`,
    [valeur],
  );
  const [favoris, setFavoris] = useState(() => lireFavoris(valeur2));
  useEffect(() => {
    setFavoris(lireFavoris(valeur2));
  }, [valeur2]);
  useEffect(() => {
    if (!(typeof window === "undefined")) {
      try {
        window.localStorage.setItem(valeur2, JSON.stringify(favoris));
      } catch {}
    }
  }, [valeur2, favoris]);
  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    const onStorage = (event) => {
      if (event.key === valeur2) {
        setFavoris(lireFavoris(valeur2));
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [valeur2]);
  const favorisSet = useMemo(() => new Set(favoris), [favoris]);
  const estFavori = useCallback(
    (valeur) => favorisSet.has(valeur),
    [favorisSet],
  );
  const toggleFavori = useCallback(
    (texte) => {
      const texte2 = texte.trim();
      if (!texte2) {
        return false;
      }
      const dejaFavori = favorisSet.has(texte2);
      setFavoris((prev) =>
        dejaFavori
          ? prev.filter((item) => item !== texte2)
          : [texte2, ...prev.filter((item) => item !== texte2)],
      );
      return !dejaFavori;
    },
    [favorisSet],
  );
  return {
    favoris,
    favorisSet,
    estFavori,
    toggleFavori,
  };
}
