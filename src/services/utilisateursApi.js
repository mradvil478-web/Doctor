import { apiFetch } from "./apiClient.js";

const UTILISATEURS_URL = "/api/v1/utilisateurs";

export const utilisateursApi = {
  getAll: () => apiFetch(UTILISATEURS_URL),
  create: (valeur) =>
    apiFetch(UTILISATEURS_URL, {
      method: "POST",
      body: JSON.stringify(valeur),
    }),
  getById: (valeur) => apiFetch(`${UTILISATEURS_URL}/${valeur}`),
  update: (valeur, donnees) =>
    apiFetch(`${UTILISATEURS_URL}/${valeur}`, {
      method: "PATCH",
      body: JSON.stringify(donnees),
    }),
  updateStatut: (valeur, donnees) =>
    apiFetch(`${UTILISATEURS_URL}/${valeur}/statut`, {
      method: "PATCH",
      body: JSON.stringify(donnees),
    }),
  desactiver: (valeur) =>
    apiFetch(`${UTILISATEURS_URL}/${valeur}/desactiver`, {
      method: "POST",
      body: JSON.stringify({}),
    }),
  delete: (valeur) =>
    apiFetch(`${UTILISATEURS_URL}/${valeur}`, {
      method: "DELETE",
    }),
  resetPassword: (valeur, donnees) =>
    apiFetch(`${UTILISATEURS_URL}/${valeur}/reset-password`, {
      method: "POST",
      body: JSON.stringify(donnees),
    }),
  getPermissions: (valeur) =>
    apiFetch(`${UTILISATEURS_URL}/${valeur}/permissions`),
  upsertPermission: (valeur, donnees) =>
    apiFetch(`${UTILISATEURS_URL}/${valeur}/permissions`, {
      method: "POST",
      body: JSON.stringify(donnees),
    }),
  bulkUpsertPermissions: (valeur, donnees) =>
    apiFetch(`${UTILISATEURS_URL}/${valeur}/permissions/bulk`, {
      method: "POST",
      body: JSON.stringify(donnees),
    }),
  deletePermission: (valeur, donnees) =>
    apiFetch(`${UTILISATEURS_URL}/${valeur}/permissions`, {
      method: "DELETE",
      body: JSON.stringify(donnees),
    }),
  getSessions: (valeur) => apiFetch(`${UTILISATEURS_URL}/${valeur}/sessions`),
  revokeSessions: (valeur) =>
    apiFetch(`${UTILISATEURS_URL}/${valeur}/sessions`, {
      method: "DELETE",
    }),
  getMedecins: () => apiFetch(`${UTILISATEURS_URL}/medecins`),
  getDemoComptes: () => apiFetch(`${UTILISATEURS_URL}/demo-comptes`),
};
