import { apiFetch } from "./apiClient.js";

function toNumberOrNull(valeur) {
  if (valeur == null) {
    return null;
  }
  if (typeof valeur == "number") {
    return Number.isFinite(valeur) ? valeur : null;
  }
  if (typeof valeur == "string") {
    const valeur2 = Number(valeur);
    return Number.isFinite(valeur2) ? valeur2 : null;
  }
  return null;
}

function mapConstantes(consultation) {
  return {
    constante_id: consultation.constante_id,
    patient_id: consultation.patient_id,
    medecin_id: consultation.medecin_id,
    consultation_id: consultation.consultation_id,
    date_mesure: consultation.date_mesure,
    temperature_c: toNumberOrNull(consultation.temperature_c),
    fc_bpm: toNumberOrNull(consultation.fc_bpm),
    fr_rpm: toNumberOrNull(consultation.fr_rpm),
    pas_mmhg: toNumberOrNull(consultation.pas_mmhg),
    pad_mmhg: toNumberOrNull(consultation.pad_mmhg),
    spo2_pct: toNumberOrNull(consultation.spo2_pct),
    glycemie_g_l: toNumberOrNull(consultation.glycemie_g_l),
    poids_kg: toNumberOrNull(consultation.poids_kg),
    taille_cm: toNumberOrNull(consultation.taille_cm),
    mesure_par: consultation.mesure_par,
  };
}

export async function createConstantes(valeur) {
  const reponse = await apiFetch("/api/v1/constantes", {
    method: "POST",
    body: JSON.stringify(valeur),
  });
  return mapConstantes(reponse);
}
