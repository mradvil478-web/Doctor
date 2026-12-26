import { apiFetch } from "./apiClient.js";

const MEDECINS_URL = "/api/v1/medecins";

export async function getListesConsultation(medecinId) {
  const reponse = await apiFetch(
    `${MEDECINS_URL}/${medecinId}/listes-consultation`,
  );
  return {
    medecin_id: medecinId,
    motif_ids: Array.isArray(reponse?.motif_ids) ? reponse.motif_ids : [],
    diagnostic_ids: Array.isArray(reponse?.diagnostic_ids)
      ? reponse.diagnostic_ids
      : Array.isArray(reponse?.cim10_codes)
        ? reponse.cim10_codes
        : [],
    date_maj: reponse?.date_maj ?? null,
  };
}

// Fréquences réelles du médecin (SmartClinic frequent-reasons/diagnoses),
// comptées sur ses consultations terminées — remplace les compteurs fabriqués.
export async function getFrequencesMedecin(medecinId) {
  return apiFetch(`${MEDECINS_URL}/${medecinId}/frequences`);
}

export async function updateListesConsultation(valeur, donnees) {
  return apiFetch(`${MEDECINS_URL}/${valeur}/listes-consultation`, {
    method: "PUT",
    body: JSON.stringify(donnees),
  });
}
