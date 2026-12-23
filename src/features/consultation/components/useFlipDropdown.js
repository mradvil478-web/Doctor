import { useLayoutEffect, useRef, useState } from "react";

// Hauteur disponible pour une liste déroulante dans la colonne de
// consultation défilante, mesurée sur le CHAMP de saisie (refChamp).
// La liste s'ouvre TOUJOURS dans le flux vers le bas (jamais en
// superposition) : elle pousse le contenu suivant. Sa hauteur est
// limitée à la place libre au-dessus de la barre d'actions inférieure
// (Brouillon / Enregistrer / Finaliser), l'excédent défile dans la
// liste. À l'ouverture, si la place manque en bas, la colonne est
// défilée une fois juste assez pour faire apparaître la liste entière
// au-dessus de la barre d'actions.
// Réserve basse ≈ hauteur de la barre d'actions + marges.
const RESERVE_BAS_PX = 88;
const HAUTEUR_MIN_PX = 72;

function trouverAncetreDefilant(element) {
  let ancetre = element.parentElement;
  while (ancetre) {
    const style = window.getComputedStyle(ancetre);
    if (
      /(auto|scroll|overlay)/.test(style.overflowY) &&
      ancetre.scrollHeight > ancetre.clientHeight
    ) {
      return ancetre;
    }
    ancetre = ancetre.parentElement;
  }
  return null;
}

export function useFlipDropdown(ouvert, refChamp, hauteurMaxDefaut) {
  const [hauteurMax, setHauteurMax] = useState(hauteurMaxDefaut);
  const defilementFaitRef = useRef(false);

  // useLayoutEffect : mesure avant le paint, pas de flash de taille.
  useLayoutEffect(() => {
    if (!ouvert) {
      defilementFaitRef.current = false;
      return;
    }
    const mesurer = () => {
      const element = refChamp.current;
      if (!element) {
        return;
      }
      const rect = element.getBoundingClientRect();
      let espaceBas = window.innerHeight - rect.bottom - RESERVE_BAS_PX;
      // Une seule fois à l'ouverture : si le champ est trop bas pour
      // la liste entière, défile la colonne juste assez (le champ
      // remonte, la place libre en dessous devient suffisante).
      if (!defilementFaitRef.current && espaceBas < hauteurMaxDefaut) {
        defilementFaitRef.current = true;
        const ancetre = trouverAncetreDefilant(element);
        if (ancetre) {
          ancetre.scrollTop += hauteurMaxDefaut - espaceBas + 8;
          espaceBas =
            window.innerHeight -
            element.getBoundingClientRect().bottom -
            RESERVE_BAS_PX;
        }
      }
      const hauteur = Math.max(
        HAUTEUR_MIN_PX,
        Math.min(hauteurMaxDefaut, espaceBas),
      );
      setHauteurMax((precedente) =>
        precedente === hauteur ? precedente : hauteur,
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

  return { hauteurMax };
}
