import { apiFetch } from "./apiClient.js";

export async function searchMedicaments(valeur = {}) {
  const params = new URLSearchParams();
  if (valeur.q != null) {
    params.set("q", valeur.q);
  }
  if (valeur.classification != null) {
    params.set("classification", valeur.classification);
  }
  if (valeur.liste != null) {
    params.set("liste", valeur.liste);
  }
  if (valeur.type_produit != null) {
    params.set("type_produit", valeur.type_produit);
  }
  if (valeur.pays != null) {
    params.set("pays", valeur.pays);
  }
  if (valeur.disponibilite != null) {
    params.set("disponibilite", valeur.disponibilite);
  }
  if (valeur.actif !== undefined) {
    params.set("actif", valeur.actif ? "true" : "false");
  }
  if (valeur.limit != null) {
    params.set("limit", String(valeur.limit));
  }
  if (valeur.offset != null) {
    params.set("offset", String(valeur.offset));
  }
  const params2 = params.toString();
  const reponse = await apiFetch(
    `/api/v1/medicaments${params2 ? `?${params2}` : ""}`,
  );
  return {
    total: reponse?.total ?? 0,
    rows: Array.isArray(reponse?.rows) ? reponse.rows : [],
    limit: reponse?.limit ?? valeur.limit ?? 20,
    offset: reponse?.offset ?? valeur.offset ?? 0,
  };
}
