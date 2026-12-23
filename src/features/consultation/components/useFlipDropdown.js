import { useLayoutEffect, useState } from "react";

// Placement d'un panneau de liste déroulante dans la colonne de
// consultation défilante, mesuré sur le CHAMP de saisie (refChamp) :
// - place suffisante au-dessus de la barre d'actions inférieure
//   (Brouillon / Enregistrer / Finaliser) : la liste s'ouvre vers le
//   bas DANS LE FLUX, elle pousse le contenu suivant au lieu de le
//   recouvrir, et sa hauteur est limitée à l'espace disponible pour
//   ne jamais passer derrière la barre d'actions ;
// - place insuffisante en bas mais suffisante en haut : la liste
//   s'ouvre vers le haut (superposition au-dessus du champ) avec une
//   hauteur limitée à l'espace disponible.
// Réserve basse ≈ hauteur de la barre d'actions + marges.
const RESERVE_BAS_PX = 88;
const MARGE_HAUT_PX = 8;
const HAUTEUR_MIN_PX = 110;
// Sous ce seuil d'espace libre en bas, on préfère ouvrir vers le haut.
const SEUIL_BAS_PX = 190;

export function useFlipDropdown(ouvert, refChamp, hauteurMaxDefaut) {
  const [placement, setPlacement] = useState({
    versLeHaut: false,
    hauteurMax: hauteurMaxDefaut,
  });

  // useLayoutEffect : mesure avant le paint, pas de flash de placement.
  useLayoutEffect(() => {
    if (!ouvert) {
      return;
    }
    const mesurer = () => {
      const element = refChamp.current;
      if (!element) {
        return;
      }
      const rect = element.getBoundingClientRect();
      const espaceBas = window.innerHeight - rect.bottom - RESERVE_BAS_PX;
      const espaceHaut = rect.top - MARGE_HAUT_PX;
      const versLeHaut =
        espaceBas < SEUIL_BAS_PX && espaceHaut > espaceBas + 24;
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
  }, [ouvert, refChamp, hauteurMaxDefaut]);

  return placement;
}
