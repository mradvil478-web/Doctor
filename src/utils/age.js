import { formatDate } from "./patientDisplay.js";

function parseDateUtc(texte) {
  if (!texte || typeof texte != "string") {
    return new Date(NaN);
  }
  const partiesMappes = (
    texte.includes("T") ? texte.split("T")[0] : texte.trim()
  )
    .split("-")
    .map(Number);
  if (
    partiesMappes.length !== 3 ||
    partiesMappes.some((party) => isNaN(party))
  ) {
    return new Date(NaN);
  }
  const [annee, mois, jour] = partiesMappes;
  return annee < 1 ||
    annee > 9999 ||
    mois < 1 ||
    mois > 12 ||
    jour < 1 ||
    jour > 31
    ? new Date(NaN)
    : new Date(Date.UTC(annee, mois - 1, jour));
}

function todayUtc() {
  const date = new Date();
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

function isInvalidOrFuture(date, date2) {
  return isNaN(date.getTime()) ? true : date.getTime() > date2.getTime();
}

function formatJours(valeur) {
  return valeur === 1 ? "1 jour" : `${valeur} jours`;
}

function formatSemaines(valeur) {
  return valeur === 1 ? "1 semaine" : `${valeur} semaines`;
}

function formatMois(valeur) {
  return valeur === 1 ? "1 mois" : `${valeur} mois`;
}

function formatAns(valeur) {
  return valeur === 1 ? "1 an" : `${valeur} ans`;
}

function getAgeEnJours(texte) {
  const dateUtc = parseDateUtc(texte);
  const date = todayUtc();
  return isInvalidOrFuture(dateUtc, date)
    ? 0
    : Math.floor((date.getTime() - dateUtc.getTime()) / 86400000);
}

function getAgeEnMois(texte) {
  const dateUtc = parseDateUtc(texte);
  const date = todayUtc();
  if (isInvalidOrFuture(dateUtc, date)) {
    return 0;
  }
  let calcul =
    (date.getUTCFullYear() - dateUtc.getUTCFullYear()) * 12 +
    (date.getUTCMonth() - dateUtc.getUTCMonth());
  if (date.getUTCDate() < dateUtc.getUTCDate()) {
    calcul--;
  }
  return Math.max(0, calcul);
}

export function getAgeEnAnnees(texte) {
  const dateUtc = parseDateUtc(texte);
  const date = todayUtc();
  if (isInvalidOrFuture(dateUtc, date)) {
    return 0;
  }
  let calcul = date.getUTCFullYear() - dateUtc.getUTCFullYear();
  const date2 = new Date(
    Date.UTC(
      date.getUTCFullYear(),
      dateUtc.getUTCMonth(),
      dateUtc.getUTCDate(),
    ),
  );
  if (date.getTime() < date2.getTime()) {
    calcul--;
  }
  return Math.max(0, calcul);
}

export function formatAge(texte) {
  const dateUtc = parseDateUtc(texte);
  const date = todayUtc();
  if (isInvalidOrFuture(dateUtc, date)) {
    return "À naître";
  }
  const ageEnJours = getAgeEnJours(texte);
  const ageEnMois = getAgeEnMois(texte);
  const ageEnAnnees = getAgeEnAnnees(texte);
  if (ageEnJours === 0) {
    return "Né aujourd'hui";
  }
  if (ageEnJours < 7) {
    return formatJours(ageEnJours);
  }
  if (ageEnJours < 30) {
    const valeur = Math.floor(ageEnJours / 7);
    const valeur2 = ageEnJours % 7;
    const resultat = formatSemaines(valeur);
    return valeur2 === 0 ? resultat : `${resultat} ${formatJours(valeur2)}`;
  }
  if (ageEnAnnees < 2) {
    let uTCMonth = date.getUTCMonth();
    let uTCFullYear = date.getUTCFullYear();
    if (date.getUTCDate() < dateUtc.getUTCDate()) {
      uTCMonth--;
      if (uTCMonth < 0) {
        uTCMonth = 11;
        uTCFullYear--;
      }
    }
    const uTCDate = new Date(
      Date.UTC(uTCFullYear, uTCMonth + 1, 0),
    ).getUTCDate();
    const uTCDate2 = Math.min(dateUtc.getUTCDate(), uTCDate);
    const date2 = new Date(Date.UTC(uTCFullYear, uTCMonth, uTCDate2));
    const valeur = Math.max(
      0,
      Math.floor((date.getTime() - date2.getTime()) / 86400000),
    );
    const resultat = formatMois(ageEnMois);
    return valeur === 0 ? resultat : `${resultat} ${formatJours(valeur)}`;
  }
  const valeur = ageEnMois - ageEnAnnees * 12;
  const resultat = formatAns(ageEnAnnees);
  return valeur === 0 ? resultat : `${resultat} ${formatMois(valeur)}`;
}

export function formatNaissance(texte) {
  const resultat = formatAge(texte);
  const resultat2 = formatDate(texte);
  return resultat === "Né aujourd'hui"
    ? `Né aujourd'hui (${resultat2})`
    : resultat === "À naître"
      ? `À naître (${resultat2})`
      : `${resultat} · né le ${resultat2}`;
}

export function getTrancheAge(texte) {
  const dateUtc = parseDateUtc(texte);
  const date = todayUtc();
  if (isInvalidOrFuture(dateUtc, date)) {
    return "adulte";
  }
  const ageEnJours = getAgeEnJours(texte);
  const ageEnAnnees = getAgeEnAnnees(texte);
  return ageEnJours < 28
    ? "nouveau-ne"
    : ageEnAnnees < 2
      ? "nourrisson"
      : ageEnAnnees < 18
        ? "enfant"
        : ageEnAnnees >= 65
          ? "senior"
          : "adulte";
}

export const TRANCHES_AGE = {
  "nouveau-ne": {
    color: "var(--color-danger)",
    bg: "var(--color-danger-bg)",
    border: "var(--color-danger-border)",
    label: "Nouveau-né",
  },
  nourrisson: {
    color: "var(--color-indigo)",
    bg: "var(--color-indigo-bg)",
    border: "var(--color-indigo-border)",
    label: "Nourrisson",
  },
  enfant: {
    color: "var(--color-warn)",
    bg: "var(--color-warn-bg)",
    border: "var(--color-warn-border)",
    label: "Mineur",
  },
  adulte: {
    color: "var(--color-text-secondary)",
    bg: "var(--color-surface)",
    border: "var(--color-border)",
  },
  senior: {
    color: "var(--color-purple)",
    bg: "var(--color-purple-bg)",
    border: "var(--color-purple-border)",
    label: "Senior",
  },
};
