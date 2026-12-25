const NUMERO_LONGUEUR = 6;

export function formatNumero(valeur) {
  const entier = Number.isFinite(valeur) ? Math.max(0, Math.trunc(valeur)) : 0;
  return `N°${String(entier).padStart(NUMERO_LONGUEUR, "0")}`;
}
