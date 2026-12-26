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
    return "Aujourd'hui";
  }
  if (ageEnJours < 7) {
    return formatJours(ageEnJours);
  }
  if (ageEnJours < 30) {
    const valeur = Math.floor(ageEnJours / 7);
    const valeur2 = ageEnJours % 7;
    const resultat = formatSemaines(valeur);
    return valeur2 === 0
      ? resultat
      : `${resultat} et ${formatJours(valeur2)}`;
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
    return valeur === 0 ? resultat : `${resultat} et ${formatJours(valeur)}`;
  }
  const valeur = ageEnMois - ageEnAnnees * 12;
  const resultat = formatAns(ageEnAnnees);
  return valeur === 0
    ? resultat
    : `${resultat} et ${formatMois(valeur)}`;
}

export function formatNaissance(texte, sexe) {
  const resultat = formatAge(texte);
  const resultat2 = formatDate(texte);
  const participe =
    sexe === "F" ? "née" : sexe === "M" ? "né" : "naissance";
  if (resultat === "Aujourd'hui") {
    return participe === "naissance"
      ? `Naissance aujourd'hui (${resultat2})`
      : `${participe} aujourd'hui (${resultat2})`;
  }
  if (resultat === "À naître") {
    return `À naître (${resultat2})`;
  }
  return participe === "naissance"
    ? `${resultat} · naissance le ${resultat2}`
    : `${resultat} · ${participe} le ${resultat2}`;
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

/**
 * Libellé du sexe tenant compte de l'âge : « Garçon » / « Fille » avant 18 ans,
 * « Homme » / « Femme » ensuite. Appeler un nouveau-né « Homme » n'a pas de sens
 * et se lisait mal dans la liste des patients.
 */
export function libelleSexe(sexe, dateNaissance) {
  if (sexe !== "M" && sexe !== "F") {
    return null;
  }
  const mineur = dateNaissance ? getAgeEnAnnees(dateNaissance) < 18 : false;
  if (sexe === "F") {
    return mineur ? "Fille" : "Femme";
  }
  return mineur ? "Garçon" : "Homme";
}

/** Âge compact pour les tableaux : « 26 j », « 8 mois », « 34 ans ». */
export function formatAgeCourt(texte) {
  const dateUtc = parseDateUtc(texte);
  const date = todayUtc();
  if (isInvalidOrFuture(dateUtc, date)) {
    return "À naître";
  }
  const ageEnJours = getAgeEnJours(texte);
  if (ageEnJours === 0) {
    return "aujourd'hui";
  }
  if (ageEnJours < 28) {
    return `${ageEnJours} j`;
  }
  const ageEnMois = getAgeEnMois(texte);
  if (ageEnMois < 24) {
    return formatMois(ageEnMois);
  }
  const ageEnAnnees = getAgeEnAnnees(texte);
  if (ageEnAnnees >= 18) {
    return formatAns(ageEnAnnees);
  }
  const reste = ageEnMois - ageEnAnnees * 12;
  return reste === 0
    ? formatAns(ageEnAnnees)
    : `${formatAns(ageEnAnnees)} et ${formatMois(reste)}`;
}

/**
 * Description unique d'un patient pour les badges, listes et en-têtes.
 * `resume` évite la redondance « 3 semaines 5 jours · Nouveau-né » : la
 * catégorie et l'âge précis sont combinés, jamais répétés.
 */
export function decrireIdentitePatient(patient) {
  const dateNaissance = patient?.date_naissance;
  const sexe = patient?.sexe;
  const dateUtc = parseDateUtc(dateNaissance);
  const estFutur =
    !isNaN(dateUtc.getTime()) && dateUtc.getTime() > todayUtc().getTime();
  const sexeLabel = estFutur ? null : libelleSexe(sexe, dateNaissance);
  const ageLong = formatAge(dateNaissance);
  const ageCourt = formatAgeCourt(dateNaissance);
  const categorie = estFutur ? null : getTrancheAge(dateNaissance);
  const categorieLabel =
    categorie && categorie !== "adulte" ? TRANCHES_AGE[categorie]?.label : null;
  const accouchement =
    sexe === "F" ? "Née aujourd'hui" : sexe === "M" ? "Né aujourd'hui" : "Naissance aujourd'hui";

  const segments = [];
  if (sexeLabel) {
    segments.push(sexeLabel);
  }
  if (estFutur) {
    segments.push("À naître");
  } else if (ageCourt === "aujourd'hui") {
    segments.push(accouchement);
  } else {
    if (categorieLabel) {
      segments.push(categorieLabel);
    }
    segments.push(ageCourt);
  }

  const detailSegments = [sexeLabel, formatNaissance(dateNaissance, sexe)].filter(
    Boolean,
  );

  return {
    sexeLabel,
    ageLong,
    ageCourt,
    categorie,
    categorieLabel,
    resume: segments.join(" · "),
    detail: detailSegments.join(" · "),
  };
}
