import {
  CATALOGUE_PAR_SPECIALITE,
  MOTIFS_COMMUNS,
} from "../data/mock/motifsDiagnostics.js";
import { mockSpecialites } from "../data/mock/specialites.js";
import { normaliser } from "./core.js";

// Référentiels de consultation (mock) : motifs et diagnostics PAR SPÉCIALITÉ.
// Aucun code CIM-10 n'est exposé : seules les clés techniques internes
// (motif_id, diagnostic_id) et les libellés sont utilisés par l'interface.

const NOM_SPECIALITE = new Map(
  mockSpecialites.map((specialite) => [
    specialite.specialite_id,
    specialite.nom_specialite,
  ]),
);

const numeroSpecialite = (specialiteId) =>
  String(specialiteId ?? "").replace(/^spe-/, "") || "000";

const avecOrdreAffichage = (rows) =>
  rows.map((row, index) => ({ ...row, ordre_affichage: index + 1 }));

const motifsCommunsRows = MOTIFS_COMMUNS.map((libelle, index) => ({
  motif_id: `mot-com-${String(index + 1).padStart(3, "0")}`,
  libelle,
  specialite_id: null,
  nom_specialite: "Motifs communs",
  section_specialite: null,
  medecin_id: null,
  est_systeme: true,
  actif: true,
  ordre_affichage: index + 1,
  nombre_utilisations: 12 + ((index * 11) % 48),
  date_creation: "2024-09-01T08:00:00+01:00",
  deleted_at: null,
}));

const motifsParSpecialiteRows = CATALOGUE_PAR_SPECIALITE.flatMap(
  (entree, indexSpecialite) =>
    entree.motifs.map((libelle, index) => ({
      motif_id: `mot-${numeroSpecialite(entree.specialite_id)}-${String(index + 1).padStart(2, "0")}`,
      libelle,
      specialite_id: entree.specialite_id,
      nom_specialite:
        NOM_SPECIALITE.get(entree.specialite_id) ?? entree.specialite_id,
      section_specialite: null,
      medecin_id: null,
      est_systeme: true,
      actif: true,
      ordre_affichage: index + 1,
      nombre_utilisations: 3 + ((indexSpecialite * 31 + index * 7) % 42),
      date_creation: "2024-09-01T08:00:00+01:00",
      deleted_at: null,
    })),
);

const tousLesMotifsRows = [...motifsCommunsRows, ...motifsParSpecialiteRows];

// Sans argument : tous les motifs (communs puis chaque spécialité, dans
// l'ordre du catalogue). Avec un specialite_id : les motifs de cette
// spécialité d'abord, puis les motifs communs (dédoublonnés par libellé).
export const listerMotifs = (specialiteId) => {
  if (!specialiteId) {
    return avecOrdreAffichage(tousLesMotifsRows);
  }
  const deLaSpecialite = motifsParSpecialiteRows.filter(
    (motif) => motif.specialite_id === specialiteId,
  );
  if (deLaSpecialite.length === 0) {
    return avecOrdreAffichage(tousLesMotifsRows);
  }
  const libellesDeLaSpecialite = new Set(
    deLaSpecialite.map((motif) => motif.libelle),
  );
  const communsSansDoublon = motifsCommunsRows.filter(
    (motif) => !libellesDeLaSpecialite.has(motif.libelle),
  );
  return avecOrdreAffichage([...deLaSpecialite, ...communsSansDoublon]);
};

const libelleDiagnostic = (entree) =>
  typeof entree === "string" ? entree : entree.libelle;

const estMdoDiagnostic = (entree) =>
  typeof entree !== "string" && entree.est_mdo === true;

const tousLesDiagnosticsRows = CATALOGUE_PAR_SPECIALITE.flatMap((entree) =>
  entree.diagnostics.map((diagnostic, index) => ({
    diagnostic_id: `diag-${numeroSpecialite(entree.specialite_id)}-${String(index + 1).padStart(2, "0")}`,
    libelle: libelleDiagnostic(diagnostic),
    specialite_id: entree.specialite_id,
    nom_specialite:
      NOM_SPECIALITE.get(entree.specialite_id) ?? entree.specialite_id,
    est_mdo: estMdoDiagnostic(diagnostic),
    actif: true,
  })),
);

// Filtres optionnels : specialite_id, q (libellé ou nom de spécialité,
// insensible aux accents), estMdo (booléen).
export const listerDiagnostics = ({
  specialiteId = null,
  q = "",
  estMdo = null,
} = {}) => {
  const terme = normaliser(String(q).trim());
  return tousLesDiagnosticsRows.filter((diagnostic) => {
    if (specialiteId && diagnostic.specialite_id !== specialiteId) {
      return false;
    }
    if (estMdo !== null && diagnostic.est_mdo !== estMdo) {
      return false;
    }
    if (
      terme &&
      !normaliser(diagnostic.libelle).includes(terme) &&
      !normaliser(diagnostic.nom_specialite ?? "").includes(terme)
    ) {
      return false;
    }
    return true;
  });
};

// Même filtre que listerDiagnostics, avec pagination (limit/offset).
export const rechercherDiagnostics = ({
  specialiteId = null,
  q = "",
  estMdo = null,
  limit = null,
  offset = 0,
} = {}) => {
  const filtres = listerDiagnostics({ specialiteId, q, estMdo });
  const total = filtres.length;
  const debut = Number.isFinite(offset) && offset > 0 ? offset : 0;
  const rows =
    limit === null
      ? filtres.slice(debut)
      : filtres.slice(debut, debut + limit);
  return { total, rows };
};
