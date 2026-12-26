import { apiFetch } from "./apiClient.js";

const FACTURATION_URL = "/api/v1/facturation";

export const facturationApi = {
  getActes: () => apiFetch(`${FACTURATION_URL}/actes`),
  getActesMedecin: (valeur) =>
    apiFetch(
      `${FACTURATION_URL}/actes?medecin_id=${encodeURIComponent(valeur)}`,
    ),
  modifierActe: (itemId, options) =>
    apiFetch(`${FACTURATION_URL}/actes/${itemId}`, {
      method: "PUT",
      body: JSON.stringify(options),
    }),
  getActeById: (itemId) => apiFetch(`${FACTURATION_URL}/actes/${itemId}`),
  creerActe: (valeur) =>
    apiFetch(`${FACTURATION_URL}/actes`, {
      method: "POST",
      body: JSON.stringify(valeur),
    }),
  supprimerActe: (itemId) =>
    apiFetch(`${FACTURATION_URL}/actes/${itemId}`, {
      method: "DELETE",
    }),
  getTarifsMedecin: (valeur) => apiFetch(`${FACTURATION_URL}/tarifs/${valeur}`),
  setTarifMedecin: (valeur) =>
    apiFetch(`${FACTURATION_URL}/tarifs`, {
      method: "POST",
      body: JSON.stringify(valeur),
    }),
  creerFacture: (valeur) =>
    apiFetch(`${FACTURATION_URL}/factures`, {
      method: "POST",
      body: JSON.stringify(valeur),
    }),
  getFacturesPatient: (patientId, options = {}) => {
    const params = new URLSearchParams();
    if (options.limit != null) {
      params.set("limit", String(options.limit));
    }
    if (options.offset != null) {
      params.set("offset", String(options.offset));
    }
    const params2 = params.toString();
    return apiFetch(
      `${FACTURATION_URL}/factures/patient/${patientId}${params2 ? `?${params2}` : ""}`,
    );
  },
  getFacturesMedecin: (medecinId, options = {}) => {
    const params = new URLSearchParams();
    if (options.statut != null) {
      params.set("statut", options.statut);
    }
    if (options.limit != null) {
      params.set("limit", String(options.limit));
    }
    if (options.offset != null) {
      params.set("offset", String(options.offset));
    }
    const params2 = params.toString();
    return apiFetch(
      `${FACTURATION_URL}/factures/medecin/${medecinId}${params2 ? `?${params2}` : ""}`,
    );
  },
  getFactureById: (itemId) => apiFetch(`${FACTURATION_URL}/factures/${itemId}`),
  changerStatutFacture: (itemId, options) =>
    apiFetch(`${FACTURATION_URL}/factures/${itemId}/statut`, {
      method: "PATCH",
      body: JSON.stringify(options),
    }),
  supprimerFacture: (itemId) =>
    apiFetch(`${FACTURATION_URL}/factures/${itemId}`, {
      method: "DELETE",
    }),
  ajouterActeConsultation: (valeur) =>
    apiFetch(`${FACTURATION_URL}/consultation-actes`, {
      method: "POST",
      body: JSON.stringify(valeur),
    }),
  getActesConsultation: (valeur) =>
    apiFetch(`${FACTURATION_URL}/consultation-actes/${valeur}`),
  // SmartClinic : résumé finances + revenus individuels par médecin.
  getResume: () => apiFetch(`${FACTURATION_URL}/resume`),
  getDepenses: () => apiFetch(`${FACTURATION_URL}/depenses`),
  // Création validée côté mock : parts entières, somme = total, médecins actifs distincts.
  // Lève une ApiError avec `details` (erreurs par champ/ligne) si la répartition est invalide.
  // L'ApiError portera `details` (erreurs de répartition) si le mock les renvoie.
  creerDepense: (valeur) =>
    apiFetch(`${FACTURATION_URL}/depenses`, {
      method: "POST",
      body: JSON.stringify(valeur),
    }),
  getFactures: () => apiFetch(`${FACTURATION_URL}/factures`),
};
