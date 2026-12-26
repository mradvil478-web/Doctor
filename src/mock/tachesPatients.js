import { mockBilans } from "../data/mock/examens.js";
import { mockPrescriptions } from "../data/mock/ordonnances.js";
import { aujourdhui, decalerDate } from "./core.js";
import { db } from "./db.js";
import {
  calculerFacture,
  facturationDb,
  getStatutFacture,
} from "./handlers/facturationDb.js";
import { normaliserStatutRdv } from "./mappers.js";

/**
 * Tâches « à faire » d'un patient : ce qu'il reste à faire au secrétariat et
 * au médecin, calculé sur les données du cabinet — rendez-vous à pointer,
 * factures à encaisser, bilans biologiques à récupérer ou à valider,
 * traitements de fond à renouveler, coordonnées à compléter.
 * Chaque tâche porte une sévérité, un libellé court pour la liste et un
 * détail plus explicite pour l'infobulle.
 */
export const TACHES_PATIENT = {
  bilan_a_recuperer: {
    label: "Bilan à récupérer",
    severite: "haute",
  },
  traitement_a_renouveler: {
    label: "Renouvellement",
    severite: "haute",
  },
  bilan_a_valider: {
    label: "Bilan à valider",
    severite: "moyenne",
  },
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

/** Jours après lesquels un bilan prescrit sans résultat devient une relance. */
const DELAI_BILAN_SANS_RESULTAT = 2;
/** Jours avant l'échéance d'une ordonnance où le renouvellement est à prévoir. */
const DELAI_RENOUVELLEMENT = 14;

const formatMontant = (valeur) =>
  `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(
    Math.round(valeur),
  )} DA`;

const MS_PAR_JOUR = 24 * 60 * 60 * 1000;

/** Nombre de jours entiers entre deux dates ISO (b − a). */
const joursEntre = (a, b) => {
  const debut = Date.parse(`${String(a).slice(0, 10)}T00:00:00Z`);
  const fin = Date.parse(`${String(b).slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(debut) || Number.isNaN(fin)) {
    return null;
  }
  return Math.round((fin - debut) / MS_PAR_JOUR);
};

const listerNoms = (valeurs, maximum = 2) => {
  const noms = (valeurs ?? []).filter(Boolean);
  if (noms.length > maximum) {
    return `${noms.slice(0, maximum).join(", ")}…`;
  }
  return noms.join(", ");
};

const formatDateCourt = (iso) => {
  if (!iso) {
    return null;
  }
  const [annee, mois, jour] = String(iso).slice(0, 10).split("-");
  return jour && mois && annee ? `${jour}/${mois}/${annee}` : null;
};

function tachesDuPatient(
  patient,
  rdvs,
  factures,
  bilans,
  prescriptions,
  aujourdhuiIso,
) {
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

  // 3. Bilans biologiques prescrits dont on n'a toujours pas le résultat :
  //    à récupérer auprès du laboratoire.
  const bilansPatient = bilans.filter(
    (bilan) => bilan.patient_id === patient.patient_id && !bilan.deleted_at,
  );
  const bilansSansResultat = bilansPatient
    .map((bilan) => ({
      ...bilan,
      date_demande: String(decalerDate(bilan.date_prescription) ?? "").slice(
        0,
        10,
      ),
    }))
    .map((bilan) => ({
      ...bilan,
      attente: joursEntre(bilan.date_demande, aujourdhuiIso),
    }))
    .filter(
      (bilan) =>
        /^prescrit/i.test(String(bilan.statut ?? "")) &&
        bilan.attente !== null &&
        bilan.attente >= DELAI_BILAN_SANS_RESULTAT,
    )
    .sort((a, b) => a.date_demande.localeCompare(b.date_demande));
  if (bilansSansResultat.length > 0) {
    const plusAncien = bilansSansResultat[0];
    taches.push({
      code: "bilan_a_recuperer",
      ...TACHES_PATIENT.bilan_a_recuperer,
      severite: plusAncien.attente >= 7 ? "haute" : "moyenne",
      nb: bilansSansResultat.length,
      detail: `${bilansSansResultat.length} bilan${bilansSansResultat.length > 1 ? "s" : ""} prescrit${bilansSansResultat.length > 1 ? "s" : ""} sans résultat — le plus ancien le ${formatDateCourt(plusAncien.date_demande) ?? "?"} (${listerNoms((plusAncien.analyses ?? []).map((analyse) => analyse.nom_analyse))}), prescrit il y a ${plusAncien.attente} jour${plusAncien.attente > 1 ? "s" : ""}.`,
    });
  }

  // 4. Bilans reçus du laboratoire mais pas encore validés par le médecin.
  const bilansRecus = bilansPatient.filter((bilan) =>
    /^re[çc]u/i.test(String(bilan.statut ?? "")),
  );
  if (bilansRecus.length > 0) {
    const dernier = bilansRecus
      .map((bilan) => ({
        ...bilan,
        date_reception: String(decalerDate(bilan.date_resultat) ?? "").slice(
          0,
          10,
        ),
      }))
      .sort((a, b) => String(b.date_reception).localeCompare(a.date_reception))[0];
    const attenteValidation = joursEntre(dernier.date_reception, aujourdhuiIso);
    taches.push({
      code: "bilan_a_valider",
      ...TACHES_PATIENT.bilan_a_valider,
      nb: bilansRecus.length,
      detail: `${bilansRecus.length} bilan${bilansRecus.length > 1 ? "s" : ""} reçu${bilansRecus.length > 1 ? "s" : ""} en attente de validation — dernier reçu le ${formatDateCourt(dernier.date_reception) ?? "?"} (${listerNoms((dernier.analyses ?? []).map((analyse) => analyse.nom_analyse))})${attenteValidation !== null ? `, il y a ${attenteValidation} jour${attenteValidation > 1 ? "s" : ""}` : ""}.`,
    });
  }

  // 5. Traitements de fond arrivés à échéance (ou sur le point de l'être) :
  //    l'ordonnance doit être renouvelée avant la rupture de traitement.
  const echeances = prescriptions
    .filter(
      (prescription) =>
        prescription.patient_id === patient.patient_id &&
        !prescription.deleted_at &&
        String(prescription.statut ?? "").toLowerCase() === "active",
    )
    .map((prescription) => ({
      ...prescription,
      date_emission: String(
        decalerDate(prescription.date_prescription) ?? "",
      ).slice(0, 10),
      expiration: String(
        decalerDate(prescription.date_expiration) ?? "",
      ).slice(0, 10),
      restants: joursEntre(
        aujourdhuiIso,
        String(decalerDate(prescription.date_expiration) ?? "").slice(0, 10),
      ),
    }))
    .filter(
      (prescription) =>
        prescription.restants !== null &&
        prescription.restants <= DELAI_RENOUVELLEMENT,
    )
    .sort((a, b) => a.restants - b.restants);
  if (echeances.length > 0) {
    const plusUrgente = echeances[0];
    const produits = listerNoms(
      (plusUrgente.lignes_prescription ?? []).map((item) => item.nom_produit),
      3,
    );
    const etat =
      plusUrgente.restants < 0
        ? `expirée depuis ${Math.abs(plusUrgente.restants)} jour${Math.abs(plusUrgente.restants) > 1 ? "s" : ""}`
        : plusUrgente.restants === 0
          ? "expire aujourd'hui"
          : `expire dans ${plusUrgente.restants} jour${plusUrgente.restants > 1 ? "s" : ""}`;
    taches.push({
      code: "traitement_a_renouveler",
      ...TACHES_PATIENT.traitement_a_renouveler,
      severite: plusUrgente.restants < 0 ? "haute" : "moyenne",
      nb: echeances.length,
      detail: `Ordonnance du ${formatDateCourt(plusUrgente.date_emission) ?? "?"}${produits ? ` (${produits})` : ""} ${etat}.`,
    });
  }

  // 6. Dossier incomplet : sans téléphone ni email, le patient est
  //    injoignable (rappel de rendez-vous, résultats).
  if (!patient.telephone && !patient.email) {
    taches.push({
      code: "dossier_a_completer",
      ...TACHES_PATIENT.dossier_a_completer,
      nb: 1,
      detail: "Ni téléphone ni email : le patient est injoignable.",
    });
  }

  // 7. Prochain rendez-vous : utile au comptoir pour répondre « c'est quand ? ».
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
  const bilans = mockBilans ?? [];
  const prescriptions = mockPrescriptions ?? [];
  const patients = db.patients.filter(
    (patient) => !patient.deleted_at && patient.statut === "actif",
  );

  const resultat = [];
  for (const patient of patients) {
    const taches = tachesDuPatient(
      patient,
      rdvs,
      factures,
      bilans,
      prescriptions,
      aujourdhuiIso,
    );
    if (taches.length === 0) {
      continue;
    }
    // Les plus graves d'abord : ce sont elles que la liste met en avant.
    const tachesTriees = [...taches].sort(
      (a, b) => RANG_SEVERITE[b.severite] - RANG_SEVERITE[a.severite],
    );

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
      taches: tachesTriees,
      nb_taches: tachesTriees.length,
      severite_max: tachesTriees.reduce(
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
