import { apiFetch } from "./apiClient.js";

export const authApi = {
  getMe: async () => (await apiFetch("/api/v1/auth/me")).utilisateur,
  getDemoComptes: () => apiFetch("/api/v1/utilisateurs/demo-comptes"),
};
