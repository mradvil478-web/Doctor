import { aujourdhui, decalerDate } from "./core.js";
import { db } from "./db.js";
import {
  calculerFacture,
  facturationDb,
  getStatutFacture,
} from "./handlers/facturationDb.js";
import { normaliserStatutRdv } from "./mappers.js";

/**
 * Tâches « à faire » d'un patient : ce qu'il reste à faire au secrétariat,
 * calculé sur les données du cabinet (rendez-vous, factures, dossier).
 * Chaque tâche porte une sévérité, un libellé court pour la liste et un
 * détail plus explicite pour l'infobulle.
 */
export const TACHES_PATIENT = {
  rdv_a_cloturer: {
    label: "Rendez-vous à clôturer",
    severite: "haute",
  },
  facture_a_encaisser: {
    label: "Facture à encaisser",
    severite: "haute",
  },
  dossier_a_completer: {
    label: "Coordonnées à compléter",
    severite: "moyenne",
  },
  rdv_a_venir: {
    label: "Rendez-vous à venir",
    severite: "basse",
  },
};

const RANG_SEVERITE = { haute: 3, moyenne: 2, basse: 1 };

const formatMontant = (valeur) =>
  `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(
    Math.round(valeur),
  )} DA`;

const formatDateCourt = (iso) => {
  if (!iso) {
    return null;
  }
  const [annee, mois, jour] = String(iso).slice(0, 10).split("-");
  return jour && mois && annee ? `${jour}/${mois}/${annee}` : null;
};

function tachesDuPatient(patient, rdvs, factures, aujourdhuiIso) {
  const taches = [];

  // 1. Rendez-vous planifiés dont la date est passée : à pointer (venu,
  //    absent ou annulé), sinon l'agenda reste faux.
  const rdvsPatient = rdvs.filter(
    (rdv) => rdv.patient_id === patient.patient_id && !rdv.deleted_at,
  );
  const planifies = rdvsPatient.filter(
    (rdv) => normaliserStatutRdv(rdv.statut) === "planifie",
  );
  const retard = planifies.filter(
    (rdv) => String(decalerDate(rdv.date_rdv) ?? "").slice(0, 10) < aujourdhuiIso,
  );
  if (retard.length > 0) {
    const plusAncien = retard
      .map((rdv) => String(decalerDate(rdv.date_rdv) ?? "").slice(0, 10))
      .sort()[0];
    taches.push({
      code: "rdv_a_cloturer",
      ...TACHES_PATIENT.rdv_a_cloturer,
      nb: retard.length,
      detail: `${retard.length} rendez-vous passé${retard.length > 1 ? "s" : ""} non clôturé${retard.length > 1 ? "s" : ""} — le plus ancien le ${formatDateCourt(plusAncien) ?? "?"}.`,
    });
  }

  // 2. Factures avec un reste dû : à encaisser.
  const facturesPatient = factures.filter(
    (facture) => facture.patient_id === patient.patient_id,
  );
  const impayees = facturesPatient.filter((facture) => {
    const statut = getStatutFacture(facture);
    if (
      statut === "annulee" ||
      statut === "brouillon" ||
      statut === "remboursee" ||
      statut === "payee"
    ) {
      return false;
    }
    return calculerFacture(facture).reste > 0;
  });
  if (impayees.length > 0) {
    const reste = impayees.reduce(
      (acc, facture) => acc + calculerFacture(facture).reste,
      0,
    );
    taches.push({
      code: "facture_a_encaisser",
      ...TACHES_PATIENT.facture_a_encaisser,
      nb: impayees.length,
      detail: `${impayees.length} facture${impayees.length > 1 ? "s" : ""} en attente · ${formatMontant(reste)} à encaisser.`,
    });
  }

  // 3. Dossier incomplet : sans téléphone ni email, le patient est
  //    injoignable (rappel de rendez-vous, résultats).
  if (!patient.telephone && !patient.email) {
    taches.push({
      code: "dossier_a_completer",
      ...TACHES_PATIENT.dossier_a_completer,
      nb: 1,
      detail: "Ni téléphone ni email : le patient est injoignable.",
    });
  }

  // 4. Prochain rendez-vous : utile au comptoir pour répondre « c'est quand ? ».
  const aVenir = planifies
    .filter(
      (rdv) =>
        String(decalerDate(rdv.date_rdv) ?? "").slice(0, 10) >= aujourdhuiIso,
    )
    .sort((a, b) =>
      `${decalerDate(a.date_rdv)} ${a.heure_debut}`.localeCompare(
        `${decalerDate(b.date_rdv)} ${b.heure_debut}`,
      ),
    );
  if (aVenir.length > 0) {
    const prochain = aVenir[0];
    taches.push({
      code: "rdv_a_venir",
      ...TACHES_PATIENT.rdv_a_venir,
      nb: aVenir.length,
      detail: `Prochain rendez-vous le ${formatDateCourt(decalerDate(prochain.date_rdv)) ?? "?"} à ${String(prochain.heure_debut ?? "").slice(0, 5)}.`,
    });
  }

  return taches;
}

/**
 * Liste des patients ayant au moins une tâche, triée par priorité :
 * tâches les plus graves d'abord, puis nombre de tâches, puis nom.
 */
export function listerPatientsAvecTaches() {
  const aujourdhuiIso = aujourdhui();
  const rdvs = db.rdvs ?? [];
  const factures = facturationDb.factures ?? [];
  const patients = db.patients.filter(
    (patient) => !patient.deleted_at && patient.statut === "actif",
  );

  const resultat = [];
  for (const patient of patients) {
    const taches = tachesDuPatient(patient, rdvs, factures, aujourdhuiIso);
    if (taches.length === 0) {
      continue;
    }
    resultat.push({
      patient_id: patient.patient_id,
      numero_dossier: patient.numero_dossier,
      nom: patient.nom,
      prenom: patient.prenom,
      date_naissance: patient.date_naissance,
      sexe: patient.sexe,
      telephone: patient.telephone ?? null,
      statut: patient.statut,
      date_creation: patient.date_creation,
      photo: patient.photo ?? null,
      taches,
      nb_taches: taches.length,
      severite_max: taches.reduce(
        (acc, tache) =>
          RANG_SEVERITE[tache.severite] > RANG_SEVERITE[acc] ? tache.severite : acc,
        "basse",
      ),
    });
  }

  resultat.sort((a, b) => {
    const parSeverite =
      RANG_SEVERITE[b.severite_max] - RANG_SEVERITE[a.severite_max];
    if (parSeverite !== 0) {
      return parSeverite;
    }
    if (b.nb_taches !== a.nb_taches) {
      return b.nb_taches - a.nb_taches;
    }
    return `${a.nom} ${a.prenom}`.localeCompare(`${b.nom} ${b.prenom}`, "fr");
  });

  const resume = resultat.reduce((acc, patient) => {
    for (const tache of patient.taches) {
      acc[tache.code] = (acc[tache.code] ?? 0) + tache.nb;
    }
    return acc;
  }, {});

  return {
    patients: resultat,
    resume: { ...resume, patients: resultat.length },
  };
}
