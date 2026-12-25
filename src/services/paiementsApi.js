import { apiFetch } from "./apiClient.js";

const PAIEMENTS_URL = "/api/v1/paiements";

export const paiementsApi = {
  enregistrerPaiement: (valeur) =>
    apiFetch(PAIEMENTS_URL, {
      method: "POST",
      body: JSON.stringify(valeur),
    }),
  getPaiementById: (valeur) => apiFetch(`${PAIEMENTS_URL}/${valeur}`),
  getPaiementsFacture: (valeur) =>
    apiFetch(`${PAIEMENTS_URL}/facture/${valeur}`),
  getPaiementsPatient: (patientId, options = {}) => {
    const params = new URLSearchParams();
    if (options.limit !== undefined) {
      params.set("limit", String(options.limit));
    }
    if (options.offset !== undefined) {
      params.set("offset", String(options.offset));
    }
    const params2 = params.toString();
    return apiFetch(
      `${PAIEMENTS_URL}/patient/${patientId}${params2 ? `?${params2}` : ""}`,
    );
  },
  getPaiementsCaisse: (caisseId) =>
    apiFetch(`${PAIEMENTS_URL}/caisse/${caisseId}`),
  annulerPaiement: (valeur) =>
    apiFetch(`${PAIEMENTS_URL}/${valeur}/annuler`, {
      method: "DELETE",
    }),
  getSoldePatient: (patientId) =>
    apiFetch(`${PAIEMENTS_URL}/solde/patient/${patientId}`),
  enregistrerAcompte: (valeur) =>
    apiFetch(`${PAIEMENTS_URL}/acomptes`, {
      method: "POST",
      body: JSON.stringify(valeur),
    }),
  getAcompteById: (valeur) => apiFetch(`${PAIEMENTS_URL}/acomptes/${valeur}`),
  getAcomptesPatient: (patientId, options = {}) => {
    const suffixe = options.non_rattaches ? "?non_rattaches=true" : "";
    return apiFetch(`${PAIEMENTS_URL}/acomptes/patient/${patientId}${suffixe}`);
  },
  getAcomptesMedecin: (medecinId, options = {}) => {
    const suffixe = options.non_rattaches ? "?non_rattaches=true" : "";
    return apiFetch(`${PAIEMENTS_URL}/acomptes/medecin/${medecinId}${suffixe}`);
  },
  rattacherAcompte: (valeur, options) =>
    apiFetch(`${PAIEMENTS_URL}/acomptes/${valeur}/rattacher`, {
      method: "PATCH",
      body: JSON.stringify(options),
    }),
};
