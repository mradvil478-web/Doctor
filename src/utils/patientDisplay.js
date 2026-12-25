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
