import { mockBilans } from "../data/mock/examens.js";
import { mockOrdonnances } from "../data/mock/ordonnances.js";
import { mockSpecialites } from "../data/mock/specialites.js";
import { mockMedecins } from "../data/mock/utilisateurs.js";
import { consultations } from "./consultationsDb.js";
import { aujourdhui, decalerDate, decalerDateHeure } from "./core.js";
import {
  db,
  findAssistantByUtilisateur,
  findMedecinByUtilisateur,
  getPermissionsUtilisateur,
  utilisateursDb,
} from "./db.js";

export function getNomSpecialite(specialiteId) {
  if (!specialiteId) {
    return "Médecine Générale";
  }
  const specialite = mockSpecialites.find(
    (specialite) => specialite.specialite_id === specialiteId,
  );
  return specialite?.nom_specialite ?? "Médecine Générale";
}

export function toUtilisateurApi(utilisateur) {
  const medecinByUtilisateur = findMedecinByUtilisateur(
    utilisateur.utilisateur_id,
  );
  const assistantByUtilisateur = findAssistantByUtilisateur(
    utilisateur.utilisateur_id,
  );
  return {
    utilisateur_id: utilisateur.utilisateur_id,
    email: utilisateur.email,
    nom: utilisateur.nom,
    prenom: utilisateur.prenom,
    photo_profil: utilisateur.photo_profil ?? null,
    role: medecinByUtilisateur ? "medecin" : "assistant",
    ...(medecinByUtilisateur
      ? {
          medecin_id: medecinByUtilisateur.medecin_id,
          specialite_id: medecinByUtilisateur.specialite_id,
          est_proprietaire: !!medecinByUtilisateur.est_proprietaire,
          titre: medecinByUtilisateur.titre ?? "Dr",
          numero_ordre: medecinByUtilisateur.numero_ordre ?? null,
          nom_specialite: getNomSpecialite(medecinByUtilisateur.specialite_id),
        }
      : {}),
    ...(assistantByUtilisateur
      ? {
          assistant_id: assistantByUtilisateur.assistant_id,
          poste: assistantByUtilisateur.poste ?? "secrétariat",
        }
      : {}),
    permissions: [...getPermissionsUtilisateur(utilisateur.utilisateur_id)],
  };
}

export function toCompteDemo(utilisateur) {
  return {
    ...toUtilisateurApi(utilisateur),
    statut: utilisateur.statut ?? "actif",
  };
}

export function toPatientResume(patient) {
  return {
    patient_id: patient.patient_id,
    numero_dossier: patient.numero_dossier,
    nom: patient.nom,
    prenom: patient.prenom,
    date_naissance: patient.date_naissance,
    sexe: patient.sexe,
    telephone: patient.telephone ?? null,
    statut: patient.statut ?? "actif",
    date_creation: patient.date_creation,
    photo: patient.photo ?? null,
  };
}

export function getStatsPatient(patientId) {
  const consultationsFiltres = consultations.filter(
    (consultation) => consultation.patient_id === patientId,
  );
  const ordonnancesFiltres = mockOrdonnances.filter(
    (ordonnance) => ordonnance.patient_id === patientId,
  );
  const bilansFiltres = mockBilans.filter(
    (bilan) => bilan.patient_id === patientId,
  );
  const consultationsFiltresMappesFiltres = consultationsFiltres
    .map((consultation) => consultation.date_consultation)
    .filter(Boolean)
    .sort();
  return {
    nb_consultations: consultationsFiltres.length,
    nb_ordonnances: ordonnancesFiltres.length,
    nb_bilans: bilansFiltres.length,
    derniere_visite: consultationsFiltresMappesFiltres.length
      ? String(
          consultationsFiltresMappesFiltres[
            consultationsFiltresMappesFiltres.length - 1
          ],
        ).slice(0, 10)
      : null,
  };
}

const STATUTS_RDV = {
  planifié: "planifie",
  terminé: "termine",
  annulé: "annule",
  planifie: "planifie",
  en_salle: "en_salle",
  en_cours: "en_cours",
  termine: "termine",
  annule: "annule",
  absent: "absent",
};

export function normaliserStatutRdv(valeur) {
  return STATUTS_RDV[String(valeur ?? "")] ?? "planifie";
}

function findConsultationByRdv(rdvId) {
  const consultation = consultations.find(
    (consultation) =>
      consultation.rdv_id === rdvId && consultation.statut !== "annulee",
  );
  return consultation?.consultation_id ?? null;
}

export function toRdvApi(rdv) {
  const patient = db.patients.find(
    (patient) => patient.patient_id === rdv.patient_id,
  );
  const medecin = mockMedecins.find(
    (medecin) => medecin.medecin_id === rdv.medecin_id,
  );
  const utilisateur = medecin?.utilisateur;
  return {
    ...rdv,
    statut: normaliserStatutRdv(rdv.statut),
    heure_arrivee: rdv.heure_arrivee ?? null,
    consultation_id: findConsultationByRdv(rdv.rdv_id),
    date_rdv: decalerDate(rdv.date_rdv),
    patient_nom: patient?.nom ?? "",
    patient_prenom: patient?.prenom ?? "",
    patient_telephone: patient?.telephone ?? null,
    patient_date_naissance: patient?.date_naissance ?? null,
    patient_sexe: patient?.sexe ?? null,
    patient_photo: patient?.photo ?? null,
    organisme_assurance: patient?.organisme_assurance ?? "non_assure",
    nom_specialite: getNomSpecialite(medecin?.specialite_id),
    medecin_nom: utilisateur?.nom ?? "",
    medecin_prenom: utilisateur?.prenom ?? "",
    medecin_titre: medecin?.titre ?? "Dr",
  };
}

export function toRdvStatut(rdv) {
  return {
    ...rdv,
    statut: normaliserStatutRdv(rdv.statut),
    heure_arrivee: rdv.heure_arrivee ?? null,
    consultation_id: findConsultationByRdv(rdv.rdv_id),
    date_rdv: decalerDate(rdv.date_rdv),
  };
}

export function getIdentitePatient(patientId) {
  const patient = db.patients.find(
    (patient) => patient.patient_id === patientId,
  );
  return {
    nom: patient?.nom ?? "",
    prenom: patient?.prenom ?? "",
    telephone: patient?.telephone ?? null,
  };
}

export function toRappelApi(patient) {
  const identitePatient = getIdentitePatient(patient.patient_id);
  return {
    rappel_id: patient.rappel_id,
    type_rappel: patient.type_rappel,
    libelle_rappel: String(patient.type_rappel ?? "rappel").replace(
      /[_-]/g,
      " ",
    ),
    patient_nom: identitePatient.nom || null,
    patient_prenom: identitePatient.prenom || null,
    patient_telephone: identitePatient.telephone,
    date_rappel_prevue:
      decalerDateHeure(patient.date_rappel_prevue) ??
      patient.date_rappel_prevue,
    cree_auto: true,
  };
}

export function toBilanAttente(bilan) {
  const identitePatient = getIdentitePatient(bilan.patient_id);
  return {
    bilan_id: bilan.bilan_id,
    numero_bilan: bilan.numero_bilan ?? bilan.bilan_id,
    intitule:
      bilan.intitule ?? bilan.type_bilan ?? bilan.libelle ?? "Bilan biologique",
    patient_nom: identitePatient.nom,
    patient_prenom: identitePatient.prenom,
    heures_attente: bilan.heures_attente ?? 2,
    statut_rendu: bilan.statut ?? bilan.statut_rendu ?? "en_attente",
  };
}

export function toOrdonnanceResume(ordonnance) {
  const identitePatient = getIdentitePatient(ordonnance.patient_id);
  return {
    ordonnance_id:
      ordonnance.ordonnance_id ??
      ordonnance.prescription_id ??
      ordonnance.ordonnance_chronique_id,
    patient_nom: identitePatient.nom,
    patient_prenom: identitePatient.prenom,
    nom_produit:
      ordonnance.nom_produit ??
      ordonnance.medicament_nom ??
      ordonnance.dci ??
      "Traitement chronique",
    dci: ordonnance.dci ?? null,
    date_fin_estimee:
      decalerDate(
        ordonnance.date_fin ??
          ordonnance.date_fin_estimee ??
          ordonnance.date_debut,
      ) ?? aujourdhui(),
  };
}

export function listerMedecins() {
  return mockMedecins.map((medecin) => {
    return {
      medecin_id: medecin.medecin_id,
      utilisateur_id: medecin.utilisateur_id,
      nom: medecin.utilisateur?.nom ?? "",
      prenom: medecin.utilisateur?.prenom ?? "",
      titre: medecin.titre ?? "Dr",
      specialite_id: medecin.specialite_id,
      nom_specialite: getNomSpecialite(medecin.specialite_id),
      est_proprietaire: !!medecin.est_proprietaire,
      numero_ordre: medecin.numero_ordre ?? null,
    };
  });
}

export function toUtilisateurListe(utilisateur) {
  const medecin = utilisateursDb.medecins.find(
    (medecin) => medecin.utilisateur_id === utilisateur.utilisateur_id,
  );
  const assistant = utilisateursDb.assistants.find(
    (assistant) => assistant.utilisateur_id === utilisateur.utilisateur_id,
  );
  return {
    utilisateur_id: utilisateur.utilisateur_id,
    nom: utilisateur.nom,
    prenom: utilisateur.prenom,
    email: utilisateur.email,
    telephone: utilisateur.telephone ?? null,
    photo_profil: utilisateur.photo_profil ?? null,
    role: medecin ? "medecin" : "assistant",
    statut: utilisateur.statut ?? "actif",
    date_creation: utilisateur.date_creation,
    derniere_connexion:
      decalerDateHeure(utilisateur.derniere_connexion) ??
      utilisateur.derniere_connexion ??
      null,
    tentatives_connexion: utilisateur.tentatives_connexion ?? 0,
    bloque_jusqu_a: utilisateur.bloque_jusqu_a ?? null,
    medecin_id: medecin?.medecin_id ?? null,
    specialite_id: medecin?.specialite_id ?? null,
    nom_specialite: medecin ? getNomSpecialite(medecin.specialite_id) : null,
    est_proprietaire: medecin ? !!medecin.est_proprietaire : null,
    titre: medecin?.titre ?? null,
    numero_ordre: medecin?.numero_ordre ?? null,
    tarif_consultation: medecin?.tarif_consultation ?? null,
    assistant_id: assistant?.assistant_id ?? null,
    poste: assistant?.poste ?? null,
    deleted_at: utilisateur.deleted_at ?? null,
    deleted_by: utilisateur.deleted_by ?? null,
  };
}

export function listerUtilisateurs() {
  const getRang = (utilisateur) =>
    utilisateur.est_proprietaire ? 0 : utilisateur.role === "medecin" ? 1 : 2;
  return utilisateursDb.users
    .filter((user) => !user.deleted_at)
    .map(toUtilisateurListe)
    .sort(
      (a, b) => getRang(a) - getRang(b) || a.nom.localeCompare(b.nom, "fr"),
    );
}
