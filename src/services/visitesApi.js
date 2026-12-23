import { apiFetch } from "./apiClient.js";

const VISITES_URL = "/api/v1/visites";

export async function createVisite(valeur) {
  return apiFetch(VISITES_URL, {
    method: "POST",
    body: JSON.stringify(valeur),
  });
}
