import { useLayoutEffect, useState } from "react";

// Placement d'un panneau de liste déroulante dans la colonne de
// consultation défilante : le panneau s'ouvre vers le bas seulement
// s'il y a assez de place AU-DESSUS de la barre d'actions inférieure
// (Brouillon / Enregistrer / Finaliser), sinon il s'ouvre vers le haut.
// La hauteur maximale est limitée à l'espace réellement disponible
// pour que la liste ne soit jamais rognée par le bas de l'écran.
// Réserve basse ≈ hauteur de la barre d'actions + marges.
const RESERVE_BAS_PX = 72;
const MARGE_HAUT_PX = 8;
const HAUTEUR_MIN_PX = 120;

export function useFlipDropdown(ouvert, conteneurRef, hauteurMaxDefaut) {
  const [placement, setPlacement] = useState({
    versLeHaut: false,
    hauteurMax: hauteurMaxDefaut,
  });

  // useLayoutEffect : mesure avant le paint, pas de flash vers le bas.
  useLayoutEffect(() => {
    if (!ouvert) {
      return;
    }
    const mesurer = () => {
      const element = conteneurRef.current;
      if (!element) {
        return;
      }
      const rect = element.getBoundingClientRect();
      const espaceBas = window.innerHeight - rect.bottom - RESERVE_BAS_PX;
      const espaceHaut = rect.top - MARGE_HAUT_PX;
      const versLeHaut =
        espaceBas < hauteurMaxDefaut && espaceHaut > espaceBas;
      const hauteurMax = Math.max(
        HAUTEUR_MIN_PX,
        Math.min(hauteurMaxDefaut, versLeHaut ? espaceHaut : espaceBas),
      );
      setPlacement((precedent) =>
        precedent.versLeHaut === versLeHaut &&
        precedent.hauteurMax === hauteurMax
          ? precedent
          : { versLeHaut, hauteurMax },
      );
    };
    mesurer();
    window.addEventListener("resize", mesurer);
    // Capture : capte aussi le défilement de la colonne interne.
    window.addEventListener("scroll", mesurer, true);
    return () => {
      window.removeEventListener("resize", mesurer);
      window.removeEventListener("scroll", mesurer, true);
    };
  }, [ouvert, conteneurRef, hauteurMaxDefaut]);

  return placement;
}
