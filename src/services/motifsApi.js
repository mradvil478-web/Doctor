import { apiFetch } from "./apiClient.js";

// Recherche de diagnostics (libellés uniquement, sans code CIM-10),
// filtrables par spécialité du médecin.
export async function searchDiagnostics(valeur) {
  const params = new URLSearchParams();
  if (valeur.q != null) {
    params.set("q", valeur.q);
  }
  if (valeur.specialiteId != null) {
    params.set("specialite_id", valeur.specialiteId);
  }
  if (valeur.offset != null) {
    params.set("offset", String(valeur.offset));
  }
  if (valeur.limit != null) {
    params.set("limit", String(valeur.limit));
  }
  if (valeur.offset != null) {
    params.set("offset", String(valeur.offset));
  }
  if (valeur.estMdo !== undefined) {
    params.set("estMdo", valeur.estMdo ? "true" : "false");
  }
  if (valeur.actif !== undefined) {
    params.set("actif", valeur.actif ? "true" : "false");
  }
  const params2 = params.toString();
  const reponse = await apiFetch(
    `/api/v1/diagnostics/search${params2 ? `?${params2}` : ""}`,
  );
  return {
    total: reponse?.total ?? 0,
    rows: Array.isArray(reponse?.rows) ? reponse.rows : [],
  };
}

export async function getMotifsSpecialite(valeur) {
  const reponse = await apiFetch(
    `/api/v1/motifs/specialite/${encodeURIComponent(valeur)}`,
  );
  return Array.isArray(reponse) ? reponse : [];
}

export async function getMotifs() {
  const reponse = await apiFetch("/api/v1/motifs");
  return Array.isArray(reponse) ? reponse : [];
}

// Motifs Doctor + catalogue SmartClinic (synonymes inclus) quand q est fourni.
export async function searchMotifs(q) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  const params2 = params.toString();
  const reponse = await apiFetch(`/api/v1/motifs${params2 ? `?${params2}` : ""}`);
  return Array.isArray(reponse) ? reponse : [];
}

// Catalogue SmartClinic complet (1062 motifs / 994 diagnostics, non filtré par le Doctor).
export async function getCatalogueClinique({ type, q } = {}) {
  const params = new URLSearchParams();
  if (type) params.set("type", type);
  if (q) params.set("q", q);
  const params2 = params.toString();
  return apiFetch(`/api/v1/catalogues/clinique${params2 ? `?${params2}` : ""}`);
}

// Catalogue des 168 allergènes SmartClinic (filtres q/categorie/groupe).
export async function getCatalogueAllergenes({ q, categorie, groupe } = {}) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (categorie) params.set("categorie", categorie);
  if (groupe) params.set("groupe", groupe);
  const params2 = params.toString();
  return apiFetch(`/api/v1/catalogues/allergenes${params2 ? `?${params2}` : ""}`);
}
