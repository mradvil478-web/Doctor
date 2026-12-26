import { apiFetch } from "./apiClient.js";

export async function getRdvsPatient(patientId) {
  const reponse = await apiFetch(`/api/v1/agenda/rdv/patient/${patientId}`);
  return Array.isArray(reponse) ? reponse : [];
}

export async function getAgendaJour(date, medecinId) {
  const params = new URLSearchParams();
  if (date) params.set("date", date);
  if (medecinId) params.set("medecin_id", medecinId);
  const params2 = params.toString();
  const reponse = await apiFetch(`/api/v1/agenda/jour${params2 ? `?${params2}` : ""}`);
  return Array.isArray(reponse) ? reponse : [];
}

// Créneaux générés SmartClinic (horaires ∩ médecin − congés) + RDV du jour + plages libres.
export async function getCreneaux(date, medecinId) {
  const params = new URLSearchParams();
  if (date) params.set("date", date);
  if (medecinId) params.set("medecin_id", medecinId);
  const params2 = params.toString();
  return apiFetch(`/api/v1/agenda/creneaux${params2 ? `?${params2}` : ""}`);
}

export async function createRdv(payload) {
  return apiFetch("/api/v1/agenda/rdv", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function rdvAction(rdvId, action) {
  return apiFetch(`/api/v1/agenda/rdv/${rdvId}/${action}`, { method: "POST" });
}

export async function getAttente() {
  const reponse = await apiFetch("/api/v1/attente");
  return Array.isArray(reponse?.rows) ? reponse.rows : [];
}

export async function addAttente(payload) {
  return apiFetch("/api/v1/attente", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateAttenteStatut(attenteId, statut) {
  return apiFetch(`/api/v1/attente/${attenteId}`, {
    method: "PATCH",
    body: JSON.stringify({ statut }),
  });
}
