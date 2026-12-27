/**
 * Styles de champs partagés par les formulaires cliniques du dossier patient
 * (antécédents, allergies, tâches). Tokens uniquement — aucune valeur en dur.
 */
export const styleChamp = {
  width: "100%",
  boxSizing: "border-box",
  minHeight: "var(--btn-h-md)",
  padding: "var(--spacing-2) var(--spacing-3)",
  borderRadius: "var(--radius-md)",
  border: "1.5px solid var(--color-border)",
  background: "var(--color-white)",
  color: "var(--color-text)",
  fontFamily: "inherit",
  fontSize: "var(--text-md)",
  lineHeight: "var(--leading-normal)",
};

export const styleLabel = {
  display: "block",
  marginBottom: "var(--spacing-1)",
  fontSize: "var(--text-sm)",
  fontWeight: 600,
  color: "var(--color-text-secondary)",
};

export const styleAide = {
  marginTop: 4,
  fontSize: "var(--text-xs)",
  color: "var(--color-text-muted)",
  lineHeight: "var(--leading-normal)",
};

export const styleErreur = {
  ...styleAide,
  color: "var(--color-danger)",
  fontWeight: 600,
};

/** Date du jour au format ISO court (aaaa-mm-jj), en heure locale. */
export function dateDuJourIso() {
  const maintenant = new Date();
  const decalage = maintenant.getTimezoneOffset() * 60000;
  return new Date(maintenant.getTime() - decalage).toISOString().slice(0, 10);
}
