export function calculerAge(valeur, dateReference) {
  if (!valeur) {
    return null;
  }
  const date = new Date(valeur);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  const date2 = dateReference ? new Date(dateReference) : new Date();
  if (Number.isNaN(date2.getTime())) {
    return null;
  }
  let calcul = date2.getFullYear() - date.getFullYear();
  let calcul2 = date2.getMonth() - date.getMonth();
  if (date2.getDate() < date.getDate()) {
    calcul2 -= 1;
  }
  if (calcul2 < 0) {
    calcul -= 1;
    calcul2 += 12;
  }
  return calcul < 0
    ? null
    : calcul === 0
      ? `${Math.max(calcul2, 0)} mois`
      : calcul2 > 0
        ? `${calcul} ans ${calcul2} mois`
        : `${calcul} ans`;
}

export function formatDateLongue(valeur) {
  if (!valeur) {
    return "—";
  }
  try {
    return new Intl.DateTimeFormat("fr-FR", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date(valeur));
  } catch {
    return valeur;
  }
}

const THEME_COULEUR = {
  navy: "#0a1e30",
  navy2: "#1a3550",
  blue: "#1f4b6e",
  blue2: "#2e6a9e",
  bullet: "#4a7a9e",
  slate: "#2c4058",
  bar: "#a0bcd6",
  dash: "#aaaaaa",
  gray: "#555555",
};

const THEME_NOIR_BLANC = {
  navy: "#111111",
  navy2: "#111111",
  blue: "#222222",
  blue2: "#333333",
  bullet: "#444444",
  slate: "#222222",
  bar: "#cccccc",
  dash: "#999999",
  gray: "#555555",
};

export const getTheme = (valeur) => (valeur ? THEME_COULEUR : THEME_NOIR_BLANC);
