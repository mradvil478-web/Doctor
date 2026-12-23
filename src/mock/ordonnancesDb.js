import {
  mockOrdonnances,
  mockPrescriptions,
} from "../data/mock/ordonnances.js";
import { mockMedecins } from "../data/mock/utilisateurs.js";
import { decalerDateHeure } from "./core.js";
import { configurationDb } from "./handlers/configuration.js";
import { findMedicament } from "./medicamentsDb.js";

const LONGUEUR_NUMERO_ORDONNANCE = 6;

export const formatNumeroOrdonnance = (valeur) =>
  `N°${String(valeur).padStart(LONGUEUR_NUMERO_ORDONNANCE, "0")}`;

export const parseNumeroOrdonnance = (valeur) => {
  const valeur2 = String(valeur ?? "").replace(/\D/g, "");
  return valeur2 ? parseInt(valeur2, 10) : 0;
};

export const lignesParOrdonnance = {};

const getPrescripteur = (medecinId) => {
  const medecin = mockMedecins.find(
    (medecin) => medecin.medecin_id === medecinId,
  );
  return {
    medecin_titre: medecin?.titre ?? null,
    medecin_nom: medecin?.utilisateur?.nom ?? "",
    medecin_prenom: medecin?.utilisateur?.prenom ?? "",
  };
};

const STATUTS_ORDONNANCE = {
  brouillon: "brouillon",
  active: "finalisee",
  finalisee: "finalisee",
  annulee: "annulee",
  annulée: "annulee",
  expiree: "finalisee",
  expirée: "finalisee",
};

export function toOrdonnanceDb(ordonnance, numeroParDefaut = 0) {
  const numeroOrdonnance =
    parseNumeroOrdonnance(ordonnance.numero_ordonnance) || numeroParDefaut;
  const statut =
    STATUTS_ORDONNANCE[String(ordonnance.statut ?? "")] ?? "finalisee";
  const condition = ordonnance._live === true;
  const dateImpression = (valeur) =>
    valeur ? (condition ? valeur : decalerDateHeure(valeur)) : null;
  const classificationMaximale =
    ordonnance.classification_maximale ??
    (ordonnance.contient_psychotrope
      ? "psychotrope"
      : ordonnance.contient_reglemente
        ? "reglemente"
        : "standard");
  return {
    ordonnance_id: ordonnance.ordonnance_id,
    numero_ordonnance:
      numeroOrdonnance > 0 ? formatNumeroOrdonnance(numeroOrdonnance) : null,
    visite_id: ordonnance.visite_id ?? null,
    numero_visite: ordonnance.numero_visite ?? null,
    patient_id: ordonnance.patient_id,
    medecin_id: ordonnance.medecin_id,
    consultation_id:
      ordonnance.consultation_id ??
      (ordonnance.prescription_id
        ? (mockPrescriptions.find(
            (prescription) =>
              prescription.prescription_id === ordonnance.prescription_id,
          )?.consultation_id ?? null)
        : null),
    origine_demande: "consultation",
    modele_id: ordonnance.modele_id ?? null,
    prescription_id: ordonnance.prescription_id ?? null,
    est_ordonnance_chronique: !!ordonnance.est_ordonnance_chronique,
    derniere_modification_chronique: null,
    contient_psychotrope: !!ordonnance.contient_psychotrope,
    contient_reglemente: !!ordonnance.contient_reglemente,
    classification_maximale: classificationMaximale,
    nombre_souches:
      ordonnance.nombre_souches ?? (ordonnance.contient_psychotrope ? 3 : 1),
    couleurs_souches: ordonnance.couleurs_souches ?? null,
    nombre_impressions: ordonnance.nombre_impressions ?? 0,
    qr_code_verification: ordonnance.qr_code_verification ?? null,
    hash_pdf: ordonnance.hash_pdf ?? null,
    hash_pdf_annulation: ordonnance.hash_pdf_annulation ?? null,
    date_impression: dateImpression(ordonnance.date_impression),
    imprime_par: ordonnance.imprime_par ?? null,
    statut,
    motif_annulation: ordonnance.motif_annulation ?? null,
    annulee_par: ordonnance.annulee_par ?? null,
    date_annulation: ordonnance.date_annulation ?? null,
    alerte_allergie: !!ordonnance.alerte_allergie,
    alerte_interaction: !!ordonnance.alerte_interaction,
    alerte_interaction_max_niveau:
      ordonnance.alerte_interaction_max_niveau ?? null,
    alerte_interaction_bloquante: !!ordonnance.alerte_interaction_bloquante,
    date_creation:
      dateImpression(ordonnance.date_creation ?? ordonnance.date_impression) ??
      new Date().toISOString(),
    cree_par: ordonnance.cree_par ?? ordonnance.imprime_par ?? "usr-001",
    deleted_at: null,
    deleted_by: null,
    ...getPrescripteur(ordonnance.medecin_id),
  };
}

export const ordonnances = mockOrdonnances.map((ordonnance, index) =>
  toOrdonnanceDb(ordonnance, index + 1),
);

function parseDureeTexte(texte) {
  if (typeof texte != "string") {
    return null;
  }
  const match = texte
    .trim()
    .toLowerCase()
    .match(/^(\d+)\s*(jours?|semaines?|mois|ans?|annees?)$/);
  if (!match) {
    return null;
  }
  let duree = parseInt(match[1], 10);
  let unite = match[2].startsWith("jour")
    ? "jours"
    : match[2].startsWith("semaine")
      ? "semaines"
      : match[2] === "mois"
        ? "mois"
        : "annees";
  if (unite === "jours" && duree >= 30 && duree % 30 === 0) {
    duree = duree / 30;
    unite = "mois";
  }
  return {
    duree,
    unite,
  };
}

export function getLignesOrdonnance(ordonnance) {
  const item = lignesParOrdonnance[ordonnance.ordonnance_id];
  if (item) {
    return item;
  }
  const prescription = mockPrescriptions.find(
    (prescription) =>
      prescription.prescription_id === ordonnance.prescription_id,
  );
  return (prescription?.lignes_prescription ?? []).map((medicament, index) => ({
    ligne_id:
      medicament.ligne_id ?? `lo-${ordonnance.ordonnance_id}-${index + 1}`,
    ordonnance_id: ordonnance.ordonnance_id,
    ordre: index + 1,
    medicament_id: medicament.medicament_id ?? null,
    nom_produit: medicament.nom_produit ?? "",
    dci: medicament.dci ?? null,
    dosage: medicament.dosage ?? null,
    forme: medicament.forme ?? null,
    classification_ligne: "standard",
    posologie: medicament.posologie ?? "",
    ...(function () {
      const dureeTexte = parseDureeTexte(
        medicament.duree ?? medicament.duree_traitement_texte,
      );
      if (dureeTexte) {
        return {
          duree_traitement: dureeTexte.duree,
          unite_duree: dureeTexte.unite,
          quantite_delivree: null,
          unite_quantite: null,
        };
      }
      const quantiteDelivree = Number(
        medicament.quantite_delivree ?? medicament.quantite,
      );
      return quantiteDelivree > 0
        ? {
            duree_traitement: null,
            unite_duree: null,
            quantite_delivree: quantiteDelivree,
            unite_quantite: medicament.unite_quantite ?? "boite",
          }
        : {
            duree_traitement: null,
            unite_duree: null,
            quantite_delivree: null,
            unite_quantite: null,
          };
    })(),
    est_chronique: false,
    date_debut_chronique: null,
    sans_limite: false,
    duree_chronique: null,
    unite_duree_chronique: null,
    motif_arret: null,
    date_arret: null,
  }));
}

export function toLigneOrdonnance(ordonnanceId, medicament, index) {
  const medicament2 = medicament?.medicament_id
    ? findMedicament(medicament.medicament_id)
    : undefined;
  return {
    ligne_id: `lo-${ordonnanceId}-${index + 1}`,
    ordonnance_id: ordonnanceId,
    ordre: medicament?.ordre ?? index + 1,
    medicament_id: medicament?.medicament_id ?? null,
    nom_produit: medicament?.nom_produit ?? medicament2?.nom_marque ?? "",
    dci: medicament?.dci ?? medicament2?.dci ?? null,
    dosage: medicament?.dosage ?? medicament2?.dosage ?? null,
    forme: medicament?.forme ?? medicament2?.forme ?? null,
    classification_ligne: medicament2?.classification ?? "standard",
    posologie: medicament?.posologie ?? "",
    duree_traitement: medicament?.duree_traitement ?? null,
    unite_duree: medicament?.unite_duree ?? null,
    quantite_delivree: medicament?.quantite_delivree ?? null,
    unite_quantite: medicament?.unite_quantite ?? null,
    est_chronique: false,
    date_debut_chronique: null,
    sans_limite: false,
    duree_chronique: null,
    unite_duree_chronique: null,
    motif_arret: null,
    date_arret: null,
  };
}

export function prochainNumeroOrdonnance() {
  const total = ordonnances.reduce(
    (acc, item) => Math.max(acc, parseNumeroOrdonnance(item.numero_ordonnance)),
    0,
  );
  const ordonnanceNumeroDebut = Number(
    configurationDb.configuration.ordonnance_numero_debut,
  );
  const dernierNumero = Number.isFinite(ordonnanceNumeroDebut)
    ? Math.max(1, Math.trunc(ordonnanceNumeroDebut))
    : 1;
  return Math.max(total + 1, dernierNumero);
}
