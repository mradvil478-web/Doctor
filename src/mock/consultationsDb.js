import {
  mockConstantes,
  mockConsultations,
} from "../data/mock/consultations.js";
import { decalerDateHeure } from "./core.js";

export const consultations = mockConsultations.map((consultation) => ({
  ...consultation,
  date_consultation:
    decalerDateHeure(consultation.date_consultation) ??
    consultation.date_consultation,
  date_creation:
    decalerDateHeure(consultation.date_creation) ?? consultation.date_creation,
}));

export const constantes = mockConstantes.map((constante) => ({
  ...constante,
  date_mesure: decalerDateHeure(constante.date_mesure) ?? constante.date_mesure,
}));

export const prochainNumeroConsultation = () => {
  const fullYear = new Date().getFullYear();
  const total = consultations.reduce(
    (acc, item) =>
      Math.max(
        acc,
        Number(String(item.numero_consultation).split("-").pop()) || 0,
      ),
    0,
  );
  return `CONS-${fullYear}-${String(total + 1).padStart(5, "0")}`;
};

export const visites = [];

const prochainNumeroVisite = () => {
  const fullYear = new Date().getFullYear();
  const total = visites.reduce(
    (acc, item) =>
      Math.max(acc, Number(String(item.numero_visite).split("-").pop()) || 0),
    0,
  );
  return `VIS-${fullYear}-${String(total + 1).padStart(5, "0")}`;
};

export function creerVisite(rdv) {
  const consultationId = rdv?.consultation_id ?? null;
  const visite = consultationId
    ? visites.find((visite) => visite.consultation_id === consultationId)
    : null;
  if (visite) {
    return visite;
  }
  const objet = {
    visite_id: `vis-${Date.now().toString(36)}-${visites.length + 1}`,
    numero_visite: prochainNumeroVisite(),
    patient_id: rdv?.patient_id,
    medecin_id: rdv?.medecin_id ?? "med-001",
    consultation_id: consultationId,
    rdv_id: rdv?.rdv_id ?? null,
    date_ouverture: rdv?.date_consultation ?? new Date().toISOString(),
    statut: "ouverte",
  };
  visites.unshift(objet);
  return objet;
}

export function assurerVisite(rdv) {
  return creerVisite(rdv);
}

[...consultations]
  .sort((a, b) =>
    String(a.date_consultation).localeCompare(String(b.date_consultation)),
  )
  .forEach((item) => {
    creerVisite(item);
  });

export function estVisiteValide(valeur, visiteId) {
  if (!visiteId) {
    return false;
  }
  const visite = visites.find((visite) => visite.visite_id === visiteId);
  if (visite) {
    valeur.visite_id = visite.visite_id;
    valeur.numero_visite = visite.numero_visite;
    return true;
  }
  return false;
}

export function rattacherVisite(valeur, consultationId) {
  if (!consultationId) {
    return;
  }
  const consultation = consultations.find(
    (consultation) => consultation.consultation_id === consultationId,
  );
  if (!consultation) {
    return;
  }
  const resultat = assurerVisite(consultation);
  valeur.visite_id = resultat.visite_id;
  valeur.numero_visite = resultat.numero_visite;
}
