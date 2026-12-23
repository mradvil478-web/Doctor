import { apiFetch } from "./apiClient.js";

export const LANGUES = [
  {
    value: "fr",
    label: "Français",
  },
];

export const DEVISES = [
  {
    value: "DZD",
    label: "DZD — Dinar algérien",
  },
];

export const FORMATS_DATE = [
  {
    value: "DD/MM/YYYY",
    label: "DD/MM/YYYY — 31/12/2025",
  },
  {
    value: "YYYY-MM-DD",
    label: "YYYY-MM-DD — 2025-12-31",
  },
  {
    value: "DD MMM YYYY",
    label: "DD MMM YYYY — 31 déc. 2025",
  },
];

export const FUSEAUX_HORAIRES = [
  {
    value: "Africa/Algiers",
    label: "Africa/Algiers (UTC+1)",
  },
  {
    value: "Europe/Paris",
    label: "Europe/Paris (UTC+1/+2)",
  },
  {
    value: "UTC",
    label: "UTC",
  },
];

export const LIBELLES_MODES_PAIEMENT = {
  especes: "Espèces",
};

export async function getConfiguration() {
  return apiFetch("/api/v1/configuration");
}

export async function updateCabinet(valeur) {
  return apiFetch("/api/v1/configuration/cabinet", {
    method: "PUT",
    body: JSON.stringify(valeur),
  });
}

export async function updateConfigurationGenerale(valeur) {
  return apiFetch("/api/v1/configuration/general", {
    method: "PUT",
    body: JSON.stringify(valeur),
  });
}

export async function updateConfigurationSecurite(valeur) {
  return apiFetch("/api/v1/configuration/securite", {
    method: "PUT",
    body: JSON.stringify(valeur),
  });
}

export async function updateConfigurationPaiements() {
  return apiFetch("/api/v1/configuration/paiements", {
    method: "PUT",
    body: JSON.stringify({
      modes_paiement_actifs: ["especes"],
      mode_paiement_defaut: "especes",
    }),
  });
}

export async function getConfigurationDocuments() {
  const reponse = await apiFetch("/api/v1/configuration/document");
  return Array.isArray(reponse) ? reponse : [];
}

export async function getConfigurationDocument(documentId) {
  return apiFetch(`/api/v1/configuration/document/${documentId}`);
}

export async function updateConfigurationDocument(documentId, donnees) {
  return apiFetch(`/api/v1/configuration/document/${documentId}`, {
    method: "PUT",
    body: JSON.stringify(donnees),
  });
}

export async function getSpecialites() {
  const reponse = await apiFetch("/api/v1/configuration/specialites");
  return Array.isArray(reponse) ? reponse : [];
}
