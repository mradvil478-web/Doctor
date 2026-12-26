import { apiFetch } from "./apiClient.js";

export async function getAntecedentsPatient(patientId, options) {
  const reponse = await apiFetch(`/api/v1/antecedents/patient/${patientId}`);
  return Array.isArray(reponse) ? reponse : [];
}

export async function getAllergiesPatient(patientId, options) {
  const reponse = await apiFetch(
    `/api/v1/antecedents/allergies/patient/${patientId}`,
  );
  return Array.isArray(reponse) ? reponse : [];
}

export async function creerAntecedent(patientId, donnees) {
  return apiFetch("/api/v1/antecedents", {
    method: "POST",
    body: JSON.stringify({ patient_id: patientId, ...donnees }),
  });
}

export async function creerAllergie(patientId, donnees) {
  return apiFetch("/api/v1/antecedents/allergies", {
    method: "POST",
    body: JSON.stringify({ patient_id: patientId, ...donnees }),
  });
}

export async function verifierAllergieMedicament(valeur, medicamentId) {
  return apiFetch(
    `/api/v1/antecedents/allergies/verifier/${valeur}/${medicamentId}`,
  );
}

export async function verifierAllergies(patientId, donnees) {
  return apiFetch("/api/v1/antecedents/allergies/verifier", {
    method: "POST",
    body: JSON.stringify({
      patient_id: patientId,
      ...donnees,
    }),
  });
}
