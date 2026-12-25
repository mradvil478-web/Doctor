const espaceButtonBase = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "var(--spacing-1)",
  height: "var(--btn-h-md)",
  borderRadius: "var(--radius-md)",
  fontFamily: "inherit",
  fontWeight: 600,
  cursor: "pointer",
  whiteSpace: "nowrap",
  fontSize: "var(--text-base)",
  border: "none",
  flexShrink: 0,
};

export const espacePrimaryButton = {
  ...espaceButtonBase,
  padding: "0 var(--spacing-4)",
  background: "var(--color-primary)",
  color: "var(--color-white)",
};

export const espaceSecondaryButton = {
  ...espaceButtonBase,
  padding: "0 var(--spacing-3)",
  border: "1px solid var(--color-border)",
  background: "var(--color-white)",
  color: "var(--color-text-secondary)",
};

export const espaceInputStyle = {
  width: "100%",
  height: "var(--btn-h-md)",
  padding: "0 var(--spacing-3)",
  borderRadius: "var(--radius-md)",
  border: "1px solid var(--color-border)",
  fontFamily: "inherit",
  fontSize: "var(--text-base)",
  color: "var(--color-text)",
  background: "var(--color-white)",
  boxSizing: "border-box",
};

export const espaceCardStyle = {
  background: "var(--color-white)",
  border: "1px solid var(--color-border-subtle)",
  borderRadius: "var(--radius-lg)",
  padding: "var(--spacing-4)",
  display: "flex",
  flexDirection: "column",
  gap: "var(--spacing-3)",
};

export const espaceCardTitleStyle = {
  display: "flex",
  alignItems: "center",
  gap: "var(--spacing-2)",
  fontSize: "var(--text-md)",
  fontWeight: 800,
  color: "var(--color-text)",
  margin: 0,
};

export const espaceLabelStyle = {
  display: "block",
  fontSize: "var(--text-xs)",
  fontWeight: 700,
  letterSpacing: "0.05em",
  textTransform: "uppercase",
  color: "var(--color-text-muted)",
  marginBottom: 4,
};

const PREFERENCES_PAR_DEFAUT = {
  alerteBilansAnciens: true,
};

export function getPreferencesKey(valeur) {
  return `smartclinic:prefs:${valeur}`;
}

export function lirePreferences(valeur) {
  try {
    const item = localStorage.getItem(getPreferencesKey(valeur));
    return item
      ? {
          ...PREFERENCES_PAR_DEFAUT,
          ...JSON.parse(item),
        }
      : {
          ...PREFERENCES_PAR_DEFAUT,
        };
  } catch {
    return {
      ...PREFERENCES_PAR_DEFAUT,
    };
  }
}

export const TYPES_DOCUMENTS = [
  "ordonnance",
  "ordonnance_psychotrope",
  "facture",
  "bilan",
  "imagerie",
  "rapport_ecg",
];
