import { medicineSearchScore } from "../../utils/searchNormalization.js";
import { fail, ok } from "../core.js";
import { db } from "../db.js";
import { findMedicament, toMedicamentApi } from "../medicamentsDb.js";
import { get } from "../router.js";

get("/api/v1/medicaments", (req) => {
  const classification = req.url.searchParams.get("classification");
  const liste = req.url.searchParams.get("liste");
  const typeProduit = req.url.searchParams.get("type_produit");
  const pays = req.url.searchParams.get("pays");
  const disponibilite = req.url.searchParams.get("disponibilite");
  const actif = req.url.searchParams.get("actif");
  let medicamentsMappes = db.medicaments.map(toMedicamentApi);
  // Classement SmartClinic (medicineSearchScore) : marque exacte/prefixe d'abord,
  // termes pouvant se répartir sur plusieurs champs — au lieu d'un simple includes.
  const requete = (req.url.searchParams.get("q") ?? "").trim();
  if (requete) {
    medicamentsMappes = medicamentsMappes
      .map((medicament) => ({
        medicament,
        score: medicineSearchScore(requete, medicament.nom_marque, [
          medicament.dci,
          medicament.dci_base,
          medicament.laboratoire,
          medicament.forme,
          medicament.dosage,
        ]),
      }))
      .filter((item) => item.score !== null)
      .sort(
        (a, b) =>
          a.score - b.score ||
          String(a.medicament.dci).localeCompare(String(b.medicament.dci), "fr"),
      )
      .map((item) => item.medicament);
  }
  if (classification) {
    medicamentsMappes = medicamentsMappes.filter(
      (medicament) => medicament.classification === classification,
    );
  }
  if (liste) {
    medicamentsMappes = medicamentsMappes.filter(
      (medicament) => medicament.liste === liste,
    );
  }
  if (typeProduit) {
    medicamentsMappes = medicamentsMappes.filter(
      (medicament) => medicament.type_produit === typeProduit,
    );
  }
  if (pays) {
    medicamentsMappes = medicamentsMappes.filter(
      (medicament) => medicament.pays === pays,
    );
  }
  if (disponibilite) {
    medicamentsMappes = medicamentsMappes.filter(
      (medicament) => medicament.disponibilite === disponibilite,
    );
  }
  if (actif === "true") {
    medicamentsMappes = medicamentsMappes.filter(
      (medicament) => medicament.actif,
    );
  }
  if (actif === "false") {
    medicamentsMappes = medicamentsMappes.filter(
      (medicament) => !medicament.actif,
    );
  }
  medicamentsMappes = [...medicamentsMappes].sort(
    (a, b) =>
      String(a.dci).localeCompare(String(b.dci), "fr") ||
      String(a.nom_marque).localeCompare(String(b.nom_marque), "fr"),
  );
  const nbMedicamentsMappes = medicamentsMappes.length;
  const limit = Math.min(
    10000,
    Math.max(1, Number(req.url.searchParams.get("limit")) || 20),
  );
  const offset = Math.max(0, Number(req.url.searchParams.get("offset")) || 0);
  return ok({
    total: nbMedicamentsMappes,
    rows: medicamentsMappes.slice(offset, offset + limit),
    limit,
    offset,
  });
});

get("/api/v1/medicaments/facettes", () => {
  const medicamentsMappes = db.medicaments.map(toMedicamentApi);
  const parDisponibilite = (valeur) => {
    const objet = {};
    for (const medicamentsMappe of medicamentsMappes) {
      const resultat = valeur(medicamentsMappe);
      objet[resultat] = (objet[resultat] ?? 0) + 1;
    }
    return objet;
  };
  const resultat = parDisponibilite((valeur) => valeur.pays || "—");
  return ok({
    version: "Août 2026",
    source: "Nomenclature nationale des produits pharmaceutiques (MIPH)",
    total: medicamentsMappes.length,
    actifs: medicamentsMappes.filter((medicament) => medicament.actif).length,
    par_disponibilite: parDisponibilite((valeur) => valeur.disponibilite),
    par_liste: parDisponibilite((valeur) => valeur.liste ?? "hors_liste"),
    par_type: parDisponibilite((valeur) => valeur.type_produit || "—"),
    par_origine: parDisponibilite((valeur) => valeur.origine || "—"),
    pays: Object.entries(resultat)
      .map(([pays, nombre]) => ({
        pays,
        n: nombre,
      }))
      .sort((a, b) => b.n - a.n),
  });
});

get("/api/v1/medicaments/:id", (req) => {
  const medicament = findMedicament(req.params[0]);
  return medicament
    ? ok(toMedicamentApi(medicament))
    : fail(404, "PRODUIT_INCONNU", "Produit introuvable dans la nomenclature.");
});
