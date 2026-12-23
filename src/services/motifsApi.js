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
