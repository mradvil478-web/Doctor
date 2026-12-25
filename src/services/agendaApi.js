import { apiFetch } from "./apiClient.js";

export async function getRdvsPatient(patientId) {
  const reponse = await apiFetch(`/api/v1/agenda/rdv/patient/${patientId}`);
  return Array.isArray(reponse) ? reponse : [];
}
