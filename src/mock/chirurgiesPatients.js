import { aujourdhui } from "./core.js";
import { chirurgies } from "./chirurgiesDb.js";
import { db } from "./db.js";

/**
 * Regroupement des interventions chirurgicales par patient pour l'onglet
 * « Chirurgies » de la page Patients : qui a été opéré, de quoi, où, par qui,
 * et qui a une intervention programmée.
 */
export const LIBELLES_STATUT_CHIRURGIE = {
  realisee: "Réalisée",
  planifiee: "Programmée",
  annulee: "Annulée",
};

export const LIBELLES_TYPE_CHIRURGIE = {
  programmee: "Programmée",
  urgente: "Urgence",
};

const formatDate = (iso) => {
  const [annee, mois, jour] = String(iso ?? "").slice(0, 10).split("-");
  return jour && mois && annee ? `${jour}/${mois}/${annee}` : "—";
};

const formatHeure = (iso) => String(iso ?? "").slice(11, 16) || null;

function decrireIntervention(chirurgie) {
  const statut = LIBELLES_STATUT_CHIRURGIE[chirurgie.statut] ?? "—";
  const morceaux = [
    `${chirurgie.acte} — ${formatDate(chirurgie.date_intervention)}`,
    `${chirurgie.chirurgien} (${chirurgie.etablissement})`,
    `${statut} · ${chirurgie.classification_asa}`,
  ];
  if (chirurgie.suites) {
    morceaux.push(
      chirurgie.suites === "compliquees"
        ? `Suites compliquées : ${chirurgie.notes}`
        : "Suites simples",
    );
  }
  if (chirurgie.motif_annulation) {
    morceaux.push(`Motif d'annulation : ${chirurgie.motif_annulation}`);
  }
  return morceaux.join(" · ");
}

/**
 * Patients actifs ayant au moins une intervention :
 * ceux qui ont une intervention programmée d'abord, puis les plus récemment
 * opérés.
 */
export function listerPatientsChirurgies() {
  const aujourdhuiIso = aujourdhui();
  const patients = db.patients.filter(
    (patient) => !patient.deleted_at && patient.statut === "actif",
  );
  const parPatient = new Map();

  for (const chirurgie of chirurgies) {
    if (chirurgie.deleted_at) {
      continue;
    }
    const liste = parPatient.get(chirurgie.patient_id) ?? [];
    liste.push(chirurgie);
    parPatient.set(chirurgie.patient_id, liste);
  }

  const resultat = [];
  for (const patient of patients) {
    const interventions = (parPatient.get(patient.patient_id) ?? [])
      .sort((a, b) =>
        String(b.date_intervention).localeCompare(String(a.date_intervention)),
      )
      .map((chirurgie) => ({
        chirurgie_id: chirurgie.chirurgie_id,
        numero_intervention: chirurgie.numero_intervention,
        acte: chirurgie.acte,
        type_intervention: chirurgie.type_intervention,
        type_label:
          LIBELLES_TYPE_CHIRURGIE[chirurgie.type_intervention] ?? "—",
        voie_abord: chirurgie.voie_abord,
        date_intervention: String(chirurgie.date_intervention).slice(0, 10),
        heure: formatHeure(chirurgie.date_intervention),
        duree_min: chirurgie.duree_min,
        chirurgien: chirurgie.chirurgien,
        etablissement: chirurgie.etablissement,
        classification_asa: chirurgie.classification_asa,
        statut: chirurgie.statut,
        statut_label: LIBELLES_STATUT_CHIRURGIE[chirurgie.statut] ?? "—",
        suites: chirurgie.suites ?? null,
        notes: chirurgie.notes ?? null,
        motif_annulation: chirurgie.motif_annulation ?? null,
        detail: decrireIntervention(chirurgie),
      }));

    if (interventions.length === 0) {
      continue;
    }

    const planifiees = interventions.filter(
      (item) =>
        item.statut === "planifiee" && item.date_intervention >= aujourdhuiIso,
    );
    const realisations = interventions.filter(
      (item) => item.statut === "realisee",
    );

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
      interventions,
      nb_interventions: interventions.filter(
        (item) => item.statut !== "annulee",
      ).length,
      nb_realisees: realisations.length,
      nb_planifiees: planifiees.length,
      nb_annulees: interventions.filter((item) => item.statut === "annulee")
        .length,
      prochaine: planifiees.length > 0 ? planifiees.at(-1) : null,
      derniere: realisations.length > 0 ? realisations[0] : null,
    });
  }

  resultat.sort((a, b) => {
    if (a.prochaine && b.prochaine) {
      const comparaison = a.prochaine.date_intervention.localeCompare(
        b.prochaine.date_intervention,
      );
      if (comparaison !== 0) {
        return comparaison;
      }
    } else if (a.prochaine) {
      return -1;
    } else if (b.prochaine) {
      return 1;
    }
    const dateA = a.derniere?.date_intervention ?? "";
    const dateB = b.derniere?.date_intervention ?? "";
    if (dateA !== dateB) {
      return dateB.localeCompare(dateA);
    }
    return `${a.nom} ${a.prenom}`.localeCompare(`${b.nom} ${b.prenom}`, "fr");
  });

  return {
    patients: resultat,
    resume: {
      patients: resultat.length,
      interventions: resultat.reduce(
        (acc, patient) => acc + patient.nb_interventions,
        0,
      ),
      realisees: resultat.reduce((acc, p) => acc + p.nb_realisees, 0),
      planifiees: resultat.reduce((acc, p) => acc + p.nb_planifiees, 0),
      annulees: resultat.reduce((acc, p) => acc + p.nb_annulees, 0),
    },
  };
}
