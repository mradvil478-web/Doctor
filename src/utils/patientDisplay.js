export function formatDate(valeur) {
  if (!valeur) {
    return "—";
  }
  try {
    const date = /^\d{4}-\d{2}-\d{2}$/.test(valeur)
      ? new Date(`${valeur}T00:00:00`)
      : new Date(valeur);
    return isNaN(date.getTime())
      ? "—"
      : date.toLocaleDateString("fr-FR", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        });
  } catch {
    return "—";
  }
}

export const STATUTS_PATIENT = {
  actif: {
    label: "Actif",
    color: "var(--color-success)",
    bg: "var(--color-success-bg)",
    border: "var(--color-success-border)",
  },
  archive: {
    label: "Archivé",
    color: "var(--color-warn)",
    bg: "var(--color-warn-bg)",
    border: "var(--color-warn-border)",
  },
  decede: {
    label: "Décédé",
    color: "var(--color-danger)",
    bg: "var(--color-danger-bg)",
    border: "var(--color-danger-border)",
  },
};

export const SEXES = {
  M: "Masculin",
  F: "Féminin",
};

export const COULEURS_GROUPE_SANGUIN = {
  A: {
    color: "var(--color-bloodtype-a)",
    bg: "var(--color-bloodtype-a-bg)",
    border: "var(--color-bloodtype-a-border)",
  },
  B: {
    color: "var(--color-bloodtype-b)",
    bg: "var(--color-bloodtype-b-bg)",
    border: "var(--color-bloodtype-b-border)",
  },
  AB: {
    color: "var(--color-bloodtype-ab)",
    bg: "var(--color-bloodtype-ab-bg)",
    border: "var(--color-bloodtype-ab-border)",
  },
  O: {
    color: "var(--color-bloodtype-o)",
    bg: "var(--color-bloodtype-o-bg)",
    border: "var(--color-bloodtype-o-border)",
  },
};

export const GROUPES_SANGUINS = ["A", "B", "AB", "O"];

export const RHESUS = ["+", "-"];

// Groupe sanguin et rhésus intégrés en une seule valeur : « A+ », « O- »…
export const GROUPES_SANGUINS_RHESUS = GROUPES_SANGUINS.flatMap((groupe) =>
  RHESUS.map((rhesus) => `${groupe}${rhesus}`),
);

export function joindreGroupeRhesus(groupe, rhesus) {
  if (!groupe) {
    return "";
  }
  return rhesus ? `${groupe}${rhesus}` : String(groupe);
}

export function separerGroupeRhesus(valeur) {
  const valeurNettoyee = String(valeur ?? "")
    .trim()
    .toUpperCase();
  if (!valeurNettoyee) {
    return { groupe_sanguin: "", rhesus: "" };
  }
  const dernierCaractere = valeurNettoyee.slice(-1);
  const rhesus = RHESUS.includes(dernierCaractere) ? dernierCaractere : "";
  const groupe = rhesus
    ? valeurNettoyee.slice(0, -1)
    : valeurNettoyee;
  return {
    groupe_sanguin: GROUPES_SANGUINS.includes(groupe) ? groupe : "",
    rhesus,
  };
}

export const SITUATIONS_FAMILIALES = [
  "Célibataire",
  "En couple",
  "Fiancé(e)",
  "Marié(e)",
  "Divorcé(e)",
  "Veuf / Veuve",
];

function sansAccents(texte) {
  return String(texte ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .toLowerCase();
}

// Ramène les anciennes valeurs libres (« Mariée », « Veuve »…)
// vers les valeurs canoniques de la liste déroulante.
export function normaliserSituationFamiliale(valeur) {
  const brute = String(valeur ?? "").trim();
  if (!brute) {
    return "";
  }
  const cle = sansAccents(brute);
  if (cle === "celibataire") {
    return "Célibataire";
  }
  if (cle === "en couple" || cle === "concubinage") {
    return "En couple";
  }
  if (cle === "fiance" || cle === "fiancee" || cle === "fiance(e)") {
    return "Fiancé(e)";
  }
  if (cle === "marie" || cle === "mariee" || cle === "marie(e)") {
    return "Marié(e)";
  }
  if (cle === "divorce" || cle === "divorcee" || cle === "divorce(e)") {
    return "Divorcé(e)";
  }
  if (cle === "veuf" || cle === "veuve" || cle === "veuf / veuve") {
    return "Veuf / Veuve";
  }
  return brute;
}
