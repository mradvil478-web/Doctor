// Données importées de SmartClinic (mradvil478-web/SmartClinic), adaptées au mock Doctor.
//
// Provenance (fichiers source SmartClinic) :
// - catalogue-clinique.json ← data/clinical-catalog-drive.json (sha256 e934d12a…, version demo-5)
//   1062 motifs + 994 diagnostics, avec groupe, spécialités indicatives et synonymes.
//   Les identifiants d'origine contenaient des codes « historiques non vérifiés » :
//   ils ont été remplacés par des identifiants opaques SC-MOT-xxxx / SC-DIAG-xxxx.
//   Le Doctor n'expose volontairement aucun code CIM (voir referentiels.js).
// - catalogue-analyses.json ← data/lab-catalog-import.json (sha256 4f0563f8…), 398 analyses.
// - catalogue-allergenes.json ← lib/allergen-catalog.ts, 168 allergènes (ALG-0001…0168).
//
// Avertissement d'origine conservé : catalogue de démonstration incomplet, non
// officiel et non validé cliniquement ; spécialités indicatives uniquement.

import catalogueClinique from "../data/mock/smartclinic/catalogue-clinique.json" with { type: "json" };
import catalogueAnalysesSmartClinic from "../data/mock/smartclinic/catalogue-analyses.json" with { type: "json" };
import catalogueAllergenes from "../data/mock/smartclinic/catalogue-allergenes.json" with { type: "json" };
import { catalogueAnalyses } from "../data/mock/specialites.js";
import {
  matchesSearchFields,
  normalizeSearchTerm,
} from "../utils/searchNormalization.js";

export const CLINICAL_CATALOG_SOURCE =
  "SmartClinic data/clinical-catalog-drive.json (2056 lignes, démo-5) — démonstration, non validé";
// 2056 lignes
export const CATALOGUE_CLINIQUE = catalogueClinique;
export const ALLERGEN_CATALOG = catalogueAllergenes;
export const ALLERGEN_CATEGORIES = [
  ...new Set(catalogueAllergenes.map((item) => item.categorie)),
];

// --- Allergènes (règles SmartClinic lib/allergen-catalog.ts) -----------------

export function filterAllergens(query = "", categorie = "all", groupe = "all") {
  return catalogueAllergenes
    .filter((item) =>
      (categorie === "all" || item.categorie === categorie) &&
      (groupe === "all" || item.groupe === groupe) &&
      matchesSearchFields(query, [item.libelle, item.id, item.categorie, item.groupe, ...(item.synonymes ?? [])]))
    .sort((a, b) => a.libelle.localeCompare(b.libelle, "fr", { sensitivity: "base" }) || a.id.localeCompare(b.id));
}

// Uniquement libellé identique ou synonyme explicitement connu du catalogue :
// jamais de réactivité croisée déduite entre molécules distinctes.
export function allergenNamesMatch(a, b) {
  const left = normalizeSearchTerm(a);
  const right = normalizeSearchTerm(b);
  if (!left || !right) return false;
  if (left === right) return true;
  return catalogueAllergenes.some((item) => {
    const names = [item.libelle, ...(item.synonymes ?? [])].map(normalizeSearchTerm);
    return names.includes(left) && names.includes(right);
  });
}

export function allergenCatalogCsv(items) {
  const cell = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
  const rows = [
    ["Identifiant interne", "Libellé", "Catégorie", "Famille", "Autres libellés"],
    ...items.map((item) => [item.id, item.libelle, item.categorie, item.groupe, (item.synonymes ?? []).join(" | ")]),
  ];
  return `\uFEFF${rows.map((row) => row.map(cell).join(";")).join("\r\n")}\r\n`;
}

// --- Catalogue clinique → lignes au format Doctor ----------------------------

const rowBase = (row) => ({
  libelle: row.libelle,
  groupe: row.groupe,
  synonymes: row.synonymes ?? [],
  specialites_indicatives: (row.specialites ?? []).join(" | "),
  origine: "smartclinic",
  actif: true,
  est_systeme: true,
});

export function motifsSmartClinicRows() {
  return catalogueClinique
    .filter((row) => row.type === "Motif")
    .map((row, index) => ({
      ...rowBase(row),
      motif_id: row.id,
      specialite_id: null,
      nom_specialite: "Catalogue SmartClinic",
      section_specialite: null,
      medecin_id: null,
      ordre_affichage: index + 1,
      nombre_utilisations: 0,
      date_creation: null,
      deleted_at: null,
    }));
}

export function diagnosticsSmartClinicRows() {
  return catalogueClinique
    .filter((row) => row.type === "Diagnostic")
    .map((row) => ({
      ...rowBase(row),
      diagnostic_id: row.id,
      specialite_id: null,
      nom_specialite: "Catalogue SmartClinic",
      est_mdo: false,
    }));
}

export function clinicalRowMatches(row, query) {
  return matchesSearchFields(query, [
    row.libelle,
    row.groupe,
    row.id,
    ...(row.synonymes ?? []),
    ...(row.specialites ?? row.specialites_indicatives?.split("|").map((s) => s.trim()) ?? []),
  ]);
}

// --- Analyses de biologie : extras SmartClinic absents du catalogue Doctor --

const LAB_TYPE_MAP = { "Numérique": "numerique", "Positif/Négatif": "qualitatif", "Texte": "qualitatif" };

// Entrées Doctor prioritaires : un extra n'est ajouté que si son libellé normalisé
// n'existe pas déjà (le catalogue Doctor a ses propres codes/unité/plages).
export function catalogueAnalysesExtras() {
  const nomsDoctor = new Set(
    catalogueAnalyses.map((item) => normalizeSearchTerm(item.nom_analyse)),
  );
  return catalogueAnalysesSmartClinic
    .filter((row) => row.analyse && !nomsDoctor.has(normalizeSearchTerm(row.analyse)))
    .map((row) => ({
      code_analyse: row.id,
      nom_analyse: row.analyse,
      unite: row.unite ?? "",
      type_resultat: LAB_TYPE_MAP[row.type_resultat] ?? "qualitatif",
      categorie: row.categorie ?? "",
      jeune_a_confirmer: row.jeune ?? "",
      abreviation: row.abreviation ?? "",
      synonymes: row.synonymes ?? "",
      origine: "smartclinic",
    }));
}
