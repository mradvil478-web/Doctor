function sansAccents(valeur) {
  return String(valeur ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\((?:s|es)\)/g, "")
    .trim();
}

function normaliserTexte(texte) {
  return texte
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("fr-FR");
}

const UNITES_SINGULIER = {
  jour: "jour",
  jours: "jour",
  semaine: "semaine",
  semaines: "semaine",
  mois: "mois",
  an: "an",
  ans: "an",
  annee: "an",
  annees: "an",
};

const UNITES_PLURIEL = {
  jour: "jours",
  jours: "jours",
  semaine: "semaines",
  semaines: "semaines",
  mois: "mois",
  an: "ans",
  ans: "ans",
  annee: "ans",
  annees: "ans",
};

const CONDITIONNEMENTS = {
  boite: "boîte",
  boites: "boîte",
  flacon: "flacon",
  tube: "tube",
  sachet: "sachet",
  ampoule: "ampoule",
  patch: "patch",
  spray: "spray",
  stylo: "stylo",
  suppositoire: "suppositoire",
  dose: "dose",
  unite: "unité",
  autre: "unité",
};

export function formatDesignation(ligne) {
  let designation = String(ligne.designation ?? "").trim();
  const dosage = String(ligne.dosage ?? "").trim();
  if (
    dosage &&
    !normaliserTexte(designation).includes(normaliserTexte(dosage))
  ) {
    designation = `${designation} ${dosage}`.trim();
  }
  const party = designation.includes("—")
    ? designation.split("—").slice(-1)[0].trim()
    : "";
  const forme = (String(ligne.forme ?? "").trim() || party).trim();
  if (forme && !normaliserTexte(designation).includes(normaliserTexte(forme))) {
    designation = `${designation} — ${forme}`;
  }
  return designation;
}

function formatDuree(valeur, valeur2) {
  const valeur3 = String(valeur ?? "").trim();
  if (!valeur3) {
    return "";
  }
  const valeur4 = parseInt(valeur3, 10);
  const resultat = sansAccents(valeur2 || "jours");
  return `${valeur3} ${(valeur4 === 1 ? UNITES_SINGULIER : UNITES_PLURIEL)[resultat] ?? (resultat || "jours")}`;
}

function formatQuantite(valeur, valeur2) {
  const valeur3 = Math.max(1, Number(valeur) || 1);
  const resultat = sansAccents(valeur2 || "boîte");
  const item = CONDITIONNEMENTS[resultat] ?? String(valeur2 || "boîte");
  return `${valeur3} ${item}${valeur3 > 1 ? "s" : ""}`;
}

export function formatQsp(valeur) {
  const resultat = formatDuree(valeur.duree, valeur.uniteDuree);
  return resultat
    ? `Qsp ${resultat}`
    : formatQuantite(valeur.quantite, valeur.uniteQuantite);
}
