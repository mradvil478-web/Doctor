export const STATUTS_FACTURE = {
  brouillon: {
    label: "Brouillon",
    color: "var(--color-text-muted)",
    bg: "var(--color-surface)",
    border: "var(--color-border-subtle)",
  },
  en_attente: {
    label: "En attente",
    color: "var(--color-warn)",
    bg: "var(--color-warn-bg)",
    border: "var(--color-warn-border)",
  },
  payee: {
    label: "Payée",
    color: "var(--color-success)",
    bg: "var(--color-success-bg)",
    border: "var(--color-success-border)",
  },
  partielle: {
    label: "Partielle",
    color: "var(--color-amber)",
    bg: "var(--color-amber-bg)",
    border: "var(--color-amber-border)",
  },
  annulee: {
    label: "Annulée",
    color: "var(--color-danger)",
    bg: "var(--color-danger-bg)",
    border: "var(--color-danger-border)",
  },
  remboursee: {
    label: "Remboursée",
    color: "var(--color-indigo)",
    bg: "var(--color-indigo-bg)",
    border: "var(--color-indigo-border)",
  },
};

export const MODES_PAIEMENT = {
  especes: {
    label: "Espèces",
    color: "var(--color-success)",
    bg: "var(--color-success-bg)",
    border: "var(--color-success-border)",
  },
};

export const MODES_PAIEMENT_ACTIFS = ["especes"];

export function formatMontant(valeur) {
  if (valeur == null) {
    return "—";
  }
  const valeur2 = typeof valeur == "string" ? parseFloat(valeur) : valeur;
  return Number.isNaN(valeur2)
    ? "—"
    : `${valeur2.toLocaleString("fr-FR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })} DA`;
}
