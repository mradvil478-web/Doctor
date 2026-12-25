import { db } from "./db.js";

function classerListe(valeur) {
  return valeur === "STUPEFIANT"
    ? "psychotrope"
    : valeur === "LISTE I"
      ? "reglemente"
      : "standard";
}

export const toMedicamentApi = (valeur) => ({
  ...valeur,
  classification: classerListe(valeur.liste),
  actif: valeur.disponibilite === "active",
});

export const findMedicament = (valeur) =>
  db.medicaments.find(
    (medicament) => String(medicament.produit_id) === String(valeur),
  );
