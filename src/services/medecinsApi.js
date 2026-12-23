import { apiFetch } from "./apiClient.js";

export async function getMedecins() {
  const reponse = await apiFetch("/api/v1/utilisateurs/medecins");
  return Array.isArray(reponse) ? reponse : [];
}
