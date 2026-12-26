import {
  mockOrdonnances,
  mockPrescriptions,
} from "../data/mock/ordonnances.js";
import { aujourdhui, decalerDate } from "./core.js";
import { db } from "./db.js";

/**
 * Patients sous traitement psychotrope : molécules, durée réglementaire,
 * support d'ordonnance (souches) et échéance. Sert à l'onglet « Psychotropes »
 * de la page Patients — la délivrance ne peut pas être prolongée sans un
 * nouvel examen, donc l'échéance doit sauter aux yeux.
 */
export const LIBELLES_STATUT_PSY = {
  en_cours: "En cours",
  a_renouveler: "À renouveler",
  echue: "Échue",
};

/** Jours avant échéance à partir desquels un renouvellement est à prévoir. */
const DELAI_ALERTE_PSY = 7;

const MS_PAR_JOUR = 24 * 60 * 60 * 1000;

const joursEntre = (a, b) => {
  const debut = Date.parse(`${String(a).slice(0, 10)}T00:00:00Z`);
  const fin = Date.parse(`${String(b).slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(debut) || Number.isNaN(fin)) {
    return null;
  }
  return Math.round((fin - debut) / MS_PAR_JOUR);
};

const formatDateCourt = (iso) => {
  const [annee, mois, jour] = String(iso ?? "").slice(0, 10).split("-");
  return jour && mois && annee ? `${jour}/${mois}/${annee}` : null;
};

const statutPsychotrope = (joursRestants) => {
  if (joursRestants === null) {
    return "en_cours";
  }
  if (joursRestants < 0) {
    return "echue";
  }
  if (joursRestants <= DELAI_ALERTE_PSY) {
    return "a_renouveler";
  }
  return "en_cours";
};

const decrireEcheance = (joursRestants) => {
  if (joursRestants === null) {
    return "échéance inconnue";
  }
  if (joursRestants < 0) {
    return `échue depuis ${Math.abs(joursRestants)} jour${Math.abs(joursRestants) > 1 ? "s" : ""}`;
  }
  if (joursRestants === 0) {
    return "échéance aujourd'hui";
  }
  return `échéance dans ${joursRestants} jour${joursRestants > 1 ? "s" : ""}`;
};

const estPsychotrope = (prescription) =>
  prescription.contient_psychotrope === true;

/**
 * Patients ayant au moins une prescription psychotrope : les traitements
 * échus d'abord, puis ceux à renouveler, puis les cures en cours.
 */
export function listerPatientsPsychotropes() {
  const aujourdhuiIso = aujourdhui();
  const patients = db.patients.filter(
    (patient) => !patient.deleted_at && patient.statut === "actif",
  );
  const ordonnancesParPrescription = new Map();
  for (const ordonnance of mockOrdonnances) {
    if (ordonnance.deleted_at) {
      continue;
    }
    ordonnancesParPrescription.set(ordonnance.prescription_id, ordonnance);
  }

  const traitementsParPatient = new Map();
  for (const prescription of mockPrescriptions) {
    if (prescription.deleted_at || !estPsychotrope(prescription)) {
      continue;
    }
    const datePrescription = String(
      decalerDate(prescription.date_prescription) ?? "",
    ).slice(0, 10);
    const dateExpiration = String(
      decalerDate(prescription.date_expiration) ?? "",
    ).slice(0, 10);
    const joursRestants = joursEntre(aujourdhuiIso, dateExpiration);
    const statut = statutPsychotrope(joursRestants);
    const ordonnance = ordonnancesParPrescription.get(
      prescription.prescription_id,
    );
    const lignes = prescription.lignes_prescription ?? [];
    const molecules = lignes
      .map((item) =>
        [item.nom_produit, item.dosage].filter(Boolean).join(" "),
      )
      .filter(Boolean);

    const traitement = {
      prescription_id: prescription.prescription_id,
      patient_id: prescription.patient_id,
      molecules,
      moleculesTexte: molecules.join(" + "),
      posologie: lignes
        .map((item) => item.posologie)
        .filter(Boolean)
        .join(" · "),
      duree: lignes[0]?.duree ?? null,
      date_prescription: datePrescription,
      date_expiration: dateExpiration,
      jours_restants: joursRestants,
      statut,
      statut_label: LIBELLES_STATUT_PSY[statut],
      echeance_texte: decrireEcheance(joursRestants),
      alerte_interaction: prescription.alerte_interaction === true,
      ordonnance: ordonnance
        ? {
            ordonnance_id: ordonnance.ordonnance_id,
            numero: ordonnance.numero_ordonnance,
            date_impression: String(
              decalerDate(ordonnance.date_impression) ?? "",
            ).slice(0, 10),
            souches: ordonnance.nombre_souches ?? 1,
            couleurs: ordonnance.couleurs_souches ?? [],
            statut: ordonnance.statut ?? null,
          }
        : null,
    };

    traitement.detail = [
      `${traitement.moleculesTexte}${traitement.posologie ? ` — ${traitement.posologie}` : ""}`,
      traitement.ordonnance
        ? `ordonnance ${traitement.ordonnance.numero} du ${formatDateCourt(traitement.ordonnance.date_impression) ?? "?"} (${traitement.ordonnance.souches} souche${traitement.ordonnance.souches > 1 ? "s" : ""}${traitement.ordonnance.couleurs.length > 0 ? ` : ${traitement.ordonnance.couleurs.join(", ")}` : ""})`
        : "ordonnance non imprimée",
      `${traitement.echeance_texte}${traitement.date_expiration ? ` (${formatDateCourt(traitement.date_expiration)})` : ""}`,
      traitement.alerte_interaction ? "interaction médicamenteuse signalée" : null,
      "pas de renouvellement sans nouvel examen",
    ]
      .filter(Boolean)
      .join(" · ");

    const liste = traitementsParPatient.get(prescription.patient_id) ?? [];
    liste.push(traitement);
    traitementsParPatient.set(prescription.patient_id, liste);
  }

  const resultat = [];
  for (const patient of patients) {
    const traitements = (traitementsParPatient.get(patient.patient_id) ?? [])
      .slice()
      .sort((a, b) => (a.jours_restants ?? 0) - (b.jours_restants ?? 0));
    if (traitements.length === 0) {
      continue;
    }
    const plusUrgent = traitements[0];
    resultat.push({
      patient_id: patient.patient_id,
      numero_dossier: patient.numero_dossier,
      nom: patient.nom,
      prenom: patient.prenom,
      sexe: patient.sexe,
      date_naissance: patient.date_naissance,
      telephone: patient.telephone ?? null,
      statut: patient.statut,
      date_creation: patient.date_creation,
      photo: patient.photo ?? null,
      traitements,
      traitement: plusUrgent,
      nb_traitements: traitements.length,
      statut_psy: plusUrgent.statut,
    });
  }

  const rang = { echue: 0, a_renouveler: 1, en_cours: 2 };
  resultat.sort((a, b) => {
    if (rang[a.statut_psy] !== rang[b.statut_psy]) {
      return rang[a.statut_psy] - rang[b.statut_psy];
    }
    const restantsA = a.traitement.jours_restants ?? 0;
    const restantsB = b.traitement.jours_restants ?? 0;
    if (restantsA !== restantsB) {
      return restantsA - restantsB;
    }
    return `${a.nom} ${a.prenom}`.localeCompare(`${b.nom} ${b.prenom}`, "fr");
  });

  return {
    patients: resultat,
    resume: {
      patients: resultat.length,
      en_cours: resultat.filter((ligne) => ligne.statut_psy === "en_cours")
        .length,
      a_renouveler: resultat.filter(
        (ligne) => ligne.statut_psy === "a_renouveler",
      ).length,
      echues: resultat.filter((ligne) => ligne.statut_psy === "echue").length,
    },
  };
}
