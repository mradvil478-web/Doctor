import {
  MALADIES_MDO,
  mockDeclarationsMdo,
} from "../data/mock/declarations.js";
import { decalerDate } from "./core.js";
import { db } from "./db.js";
import { mockMedecins, mockUtilisateurs } from "../data/mock/utilisateurs.js";

/**
 * Déclarations MDO : calcul de l'échéance légale, de l'urgence et des
 * compteurs. Une déclaration non faite dans le délai imposé par la maladie est
 * un manquement réglementaire — elle remonte donc avant tout le reste.
 */

const MS_HEURE = 3600000;
const MS_JOUR = 86400000;

export const LIBELLES_STATUT_MDO = {
  a_declarer: "À déclarer",
  declaree: "Déclarée",
  transmise: "Transmise",
};

const RANG_URGENCE = {
  en_retard: 0,
  imminente: 1,
  a_declarer: 2,
  declaree: 3,
  transmise: 4,
};

export const trouverMaladieMdo = (code) =>
  MALADIES_MDO.find((item) => item.code === code) ?? null;

const formatDateCourt = (iso) => {
  const [annee, mois, jour] = String(iso ?? "").slice(0, 10).split("-");
  return jour && mois && annee ? `${jour}/${mois}/${annee}` : "—";
};

const nomMedecin = (medecinId) => {
  const medecin = mockMedecins.find((item) => item.medecin_id === medecinId);
  const utilisateur = mockUtilisateurs.find(
    (item) => item.utilisateur_id === medecin?.utilisateur_id,
  );
  return utilisateur ? `Dr ${utilisateur.prenom} ${utilisateur.nom}` : null;
};

const texteRetard = (heures) => {
  const absolu = Math.abs(heures);
  if (absolu >= 24) {
    const jours = Math.floor(absolu / 24);
    return `En retard de ${jours} jour${jours > 1 ? "s" : ""}`;
  }
  return `En retard de ${absolu} h`;
};

const texteEcheance = (heuresRestantes) => {
  if (heuresRestantes <= 1) {
    return "Échéance dans moins d'une heure";
  }
  if (heuresRestantes <= 24) {
    return `Échéance dans ${heuresRestantes} h`;
  }
  const jours = Math.floor(heuresRestantes / 24);
  return `Échéance dans ${jours} jour${jours > 1 ? "s" : ""}`;
};

function enrichir(declaration) {
  const maladie = trouverMaladieMdo(declaration.maladie_code);
  const patient = db.patients.find(
    (item) => item.patient_id === declaration.patient_id,
  );
  const dateDiagnostic = decalerDate(declaration.date_diagnostic);
  const echeanceMs =
    new Date(`${dateDiagnostic}T00:00:00`).getTime() +
    (maladie?.delai_heures ?? 24) * MS_HEURE;
  const restantes = Math.round((echeanceMs - Date.now()) / MS_HEURE);
  const enAttente = declaration.statut === "a_declarer";
  const urgence = !enAttente
    ? null
    : restantes < 0
      ? "en_retard"
      : restantes <= 24
        ? "imminente"
        : "a_declarer";
  const dateDeclaration = decalerDate(declaration.date_declaration);
  const dateTransmission = decalerDate(declaration.date_transmission);

  return {
    ...declaration,
    maladie: maladie?.maladie ?? declaration.maladie_code,
    categorie: maladie?.categorie ?? null,
    note_maladie: maladie?.note ?? null,
    delai_heures: maladie?.delai_heures ?? 24,
    delai_texte:
      (maladie?.delai_heures ?? 24) >= 24
        ? `${Math.round((maladie?.delai_heures ?? 24) / 24)} j`
        : `${maladie?.delai_heures ?? 24} h`,
    date_diagnostic: dateDiagnostic,
    date_declaration: dateDeclaration,
    date_transmission: dateTransmission,
    echeance: new Date(echeanceMs).toISOString(),
    echeance_jour: new Date(echeanceMs).toISOString().slice(0, 10),
    heures_restantes: restantes,
    urgence,
    urgence_texte:
      urgence === "en_retard"
        ? texteRetard(restantes)
        : urgence === "imminente"
          ? texteEcheance(restantes)
          : urgence === "a_declarer"
            ? texteEcheance(restantes)
            : null,
    statut_label: LIBELLES_STATUT_MDO[declaration.statut] ?? declaration.statut,
    statut_detail:
      declaration.statut === "transmise"
        ? `Transmise le ${formatDateCourt(dateTransmission ?? dateDeclaration)}`
        : declaration.statut === "declaree"
          ? `Déclarée le ${formatDateCourt(dateDeclaration)}`
          : `Délai légal ${maladie?.delai_heures ?? 24} h`,
    medecin: nomMedecin(declaration.medecin_id),
    nom: patient?.nom ?? "Patient supprimé",
    prenom: patient?.prenom ?? "",
    numero_dossier: patient?.numero_dossier ?? "—",
    sexe: patient?.sexe ?? null,
    date_naissance: patient?.date_naissance ?? null,
    telephone: patient?.telephone ?? null,
    priorite: RANG_URGENCE[urgence ?? declaration.statut] ?? 9,
    diagnostic_texte: `Diagnostic le ${formatDateCourt(dateDiagnostic)}`,
  };
}

/** Déclarations MDO triées par urgence, avec leurs compteurs. */
export function listerDeclarationsMdo() {
  const declarations = db.declarations
    .filter((declaration) => !declaration.deleted_at)
    .map(enrichir)
    .sort((a, b) => a.priorite - b.priorite || a.echeance.localeCompare(b.echeance));

  const resume = {
    total: declarations.length,
    a_declarer: declarations.filter((item) => item.statut === "a_declarer").length,
    en_retard: declarations.filter((item) => item.urgence === "en_retard").length,
    declarees: declarations.filter((item) => item.statut === "declaree").length,
    transmises: declarations.filter((item) => item.statut === "transmise").length,
  };

  return { declarations, resume };
}

/** Une déclaration non transmise existe-t-elle déjà pour ce couple ? */
export function declarationEnCours(patientId, maladieCode) {
  return (
    db.declarations.find(
      (declaration) =>
        !declaration.deleted_at &&
        declaration.patient_id === patientId &&
        declaration.maladie_code === maladieCode &&
        declaration.statut !== "transmise",
    ) ?? null
  );
}

export function ajouterDeclarationMdo(valeur) {
  db.declarations.unshift(valeur);
  return valeur;
}

/** Transition de statut : à déclarer → déclarée → transmise. */
export function changerStatutMdo(declarationId, statut, utilisateurId) {
  const declaration = db.declarations.find(
    (item) => item.declaration_id === declarationId,
  );
  if (!declaration) {
    return null;
  }
  const horodatage = new Date().toISOString();
  declaration.statut = statut;
  declaration.modifie_par_utilisateur_id = utilisateurId;
  declaration.date_modification = horodatage;
  if (statut === "declaree") {
    declaration.date_declaration = horodatage.slice(0, 10);
    declaration.numero_formulaire =
      declaration.numero_formulaire ??
      `DCL-${new Date().getFullYear()}-${String(
        db.declarations.filter((item) => item.date_declaration).length + 1,
      ).padStart(5, "0")}`;
  }
  if (statut === "transmise") {
    declaration.date_transmission = horodatage.slice(0, 10);
    declaration.date_declaration =
      declaration.date_declaration ?? horodatage.slice(0, 10);
    declaration.numero_formulaire =
      declaration.numero_formulaire ??
      `DCL-${new Date().getFullYear()}-${String(
        db.declarations.filter((item) => item.date_declaration).length + 1,
      ).padStart(5, "0")}`;
  }
  return declaration;
}

export const JOUR_MS = MS_JOUR;
export { mockDeclarationsMdo };
