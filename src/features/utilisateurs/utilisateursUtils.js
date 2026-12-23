import { useEffect, useState } from "react";
import { Stethoscope, User, Users } from "lucide-react";

export function formatNomUtilisateur(personne) {
  return `${personne.titre ? `${personne.titre} ` : ""}${personne.nom} ${personne.prenom}`.trim();
}

export const STATUTS_UTILISATEUR = {
  actif: {
    label: "Actif",
    color: "var(--color-success)",
    bg: "var(--color-success-bg)",
  },
  inactif: {
    label: "Inactif",
    color: "var(--color-warn)",
    bg: "var(--color-warn-bg)",
  },
  bloque: {
    label: "Bloqué",
    color: "var(--color-danger)",
    bg: "var(--color-danger-bg)",
  },
};

export const LIBELLES_ROLE = {
  medecin: "Médecin",
  assistant: "Assistant(e)",
};

export const UTILISATEURS_PAGE_SIZE = 10;

export const DRAWER_WIDTH = 560;

export const SLIDE_MS = 240;

export const FADE_MS = 200;

export const TABLE_MIN_WIDTH = 650;

export const Z_DRAWER_OVERLAY = 400;

export const Z_DRAWER = 401;

export const FILTRES_ROLE = [
  {
    id: "all",
    label: "Tous",
    icon: Users,
  },
  {
    id: "medecin",
    label: "Médecins",
    icon: Stethoscope,
  },
  {
    id: "assistant",
    label: "Assistants",
    icon: User,
  },
];

export const OPTIONS_TITRE = [
  {
    value: "Dr",
    label: "Dr — Docteur",
  },
  {
    value: "Pr",
    label: "Pr — Professeur",
  },
];

export const OPTIONS_ROLE = [
  {
    value: "medecin",
    label: "Médecin",
  },
  {
    value: "assistant",
    label: "Assistant(e)",
  },
];

export const OPTIONS_STATUT = [
  {
    value: "",
    label: "Tous les statuts",
  },
  {
    value: "actif",
    label: "Actifs",
  },
  {
    value: "inactif",
    label: "Inactifs",
  },
  {
    value: "bloque",
    label: "Bloqués",
  },
];

export const MODULES_PERMISSIONS = [
  {
    module: "patients",
    actions: ["voir", "creer", "modifier", "supprimer"],
  },
  {
    module: "consultations",
    actions: ["voir", "creer", "modifier"],
  },
  {
    module: "ordonnances",
    actions: ["voir", "creer", "annuler"],
  },
  {
    module: "bilans",
    actions: ["voir", "creer", "valider"],
  },
  {
    module: "imagerie",
    actions: ["voir", "creer"],
  },
  {
    module: "agenda",
    actions: ["voir", "modifier"],
  },
  {
    module: "caisse",
    actions: ["voir", "ouvrir", "cloture"],
  },
  {
    module: "antecedents",
    actions: ["voir", "gerer"],
  },
  {
    module: "allergies",
    actions: ["voir", "gerer"],
  },
  {
    module: "declarations",
    actions: ["voir", "creer", "soumettre"],
  },
  {
    module: "statistiques",
    actions: ["voir"],
  },
];

export const userButtonBase = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "var(--spacing-1)",
  borderRadius: "var(--radius-md)",
  fontFamily: "inherit",
  fontWeight: 600,
  cursor: "pointer",
  whiteSpace: "nowrap",
  fontSize: "var(--text-base)",
  border: "none",
  flexShrink: 0,
  transition:
    "opacity var(--duration-fast) var(--ease-ui), background var(--duration-fast) var(--ease-ui)",
};

export const userPrimaryButton = {
  ...userButtonBase,
  height: "var(--btn-h-md)",
  padding: "0 var(--spacing-3)",
  background: "var(--color-primary)",
  color: "var(--color-white)",
};

export const userSecondaryButton = {
  ...userButtonBase,
  height: "var(--btn-h-md)",
  padding: "0 var(--spacing-3)",
  border: "1px solid var(--color-border)",
  background: "var(--color-white)",
  color: "var(--color-text-secondary)",
};

export function useBreakpoint() {
  const [innerWidth, setInnerWidth] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth : 1200,
  );
  useEffect(() => {
    const onResize = () => setInnerWidth(window.innerWidth);
    window.addEventListener("resize", onResize, {
      passive: true,
    });
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return {
    isMobile: innerWidth < 768,
    isTablet: innerWidth >= 768 && innerWidth < 1024,
    isDesktop: innerWidth >= 1024,
    width: innerWidth,
  };
}

export function useBodyScrollLock(valeur) {
  useEffect(() => {
    if (!valeur) {
      return;
    }
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, [valeur]);
}

export function useOnEscape(valeur, onEscape) {
  useEffect(() => {
    if (!valeur) {
      return;
    }
    const onKeydown = (event) => {
      if (event.key === "Escape") {
        onEscape();
      }
    };
    document.addEventListener("keydown", onKeydown);
    return () => document.removeEventListener("keydown", onKeydown);
  }, [valeur, onEscape]);
}

export function formatDateSimple(valeur) {
  if (!valeur) {
    return "—";
  }
  const date = new Date(valeur);
  return isNaN(date.getTime())
    ? valeur
    : date.toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
}

export function formatDateHeure(valeur) {
  if (!valeur) {
    return "—";
  }
  const date = new Date(valeur);
  return isNaN(date.getTime())
    ? valeur
    : date.toLocaleString("fr-FR", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
}
