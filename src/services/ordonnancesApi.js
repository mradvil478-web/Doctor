import { ApiError, apiFetch } from "./apiClient.js";

export class InteractionError extends Error {
  constructor(valeur) {
    super(
      `Interaction niveau ${valeur.niveau_max} détectée — confirmation requise`,
    );
    this.name = "OrdonnanceInteractionError";
    this.payload = valeur;
  }
}

function toInteractionError(valeur) {
  if (valeur instanceof ApiError && valeur.status === 400) {
    const data = valeur.data;
    if (data?.error === "INTERACTION_CONFIRMATION_REQUISE") {
      throw new InteractionError(data);
    }
  }
  throw valeur;
}

export async function createOrdonnance(valeur) {
  return apiFetch("/api/v1/ordonnances", {
    method: "POST",
    body: JSON.stringify(valeur),
  });
}

export async function updateOrdonnance(itemId, donnees) {
  return apiFetch(`/api/v1/ordonnances/${itemId}`, {
    method: "PUT",
    body: JSON.stringify(donnees),
  });
}

export async function deleteOrdonnance(itemId) {
  return apiFetch(`/api/v1/ordonnances/${itemId}`, {
    method: "DELETE",
  });
}

export async function getOrdonnancesPatient(patientId, options) {
  const params = new URLSearchParams();
  if (options?.limit != null) {
    params.set("limit", String(options.limit));
  }
  if (options?.offset != null) {
    params.set("offset", String(options.offset));
  }
  const params2 = params.toString();
  const reponse = await apiFetch(
    `/api/v1/ordonnances/patient/${patientId}${params2 ? `?${params2}` : ""}`,
  );
  return Array.isArray(reponse) ? reponse : [];
}

export async function getOrdonnance(itemId) {
  return apiFetch(`/api/v1/ordonnances/${itemId}`);
}

export async function finaliserOrdonnance(itemId, options) {
  try {
    return await apiFetch(`/api/v1/ordonnances/${itemId}/finaliser`, {
      method: "POST",
      body: JSON.stringify({
        force_interaction: options?.force_interaction ?? false,
        accepter_allergies: options?.accepter_allergies ?? false,
        motif_acceptation_allergies: options?.motif_acceptation_allergies,
      }),
    });
  } catch (error) {
    toInteractionError(error);
  }
}

export function getNomPrescripteur(valeur) {
  return !valeur.medecin_nom && !valeur.medecin_prenom
    ? null
    : `${valeur.medecin_titre ? `${valeur.medecin_titre} ` : ""}${valeur.medecin_prenom ?? ""} ${valeur.medecin_nom ?? ""}`.trim() ||
        null;
}
