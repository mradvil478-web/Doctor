export const API_BASE_URL = "http://localhost:3001";

const PUBLIC_ENDPOINTS = [
  "/api/v1/utilisateurs/demo-comptes",
  "/api/v1/auth/login",
  "/api/v1/auth/refresh",
  "/health",
];

function isPublicEndpoint(texte) {
  return PUBLIC_ENDPOINTS.some((item) => texte.startsWith(item));
}

export class ApiError extends Error {
  constructor(valeur, code, message) {
    super(message);
    this.status = valeur;
    this.code = code;
    this.name = "ApiError";
  }
}

const tokens = {
  accessToken: sessionStorage.getItem("access_token"),
  refreshToken:
    localStorage.getItem("refresh_token") ??
    sessionStorage.getItem("refresh_token"),
};

const REFRESH_MARGIN_MS = 60000;

function getTokenExpiry(texte) {
  if (!texte) {
    return null;
  }
  try {
    const parties = texte.split(".");
    if (parties.length !== 3) {
      return null;
    }
    const payload = JSON.parse(atob(parties[1]));
    return typeof payload.exp != "number" ? null : payload.exp * 1000;
  } catch {
    return null;
  }
}

function isTokenExpired(texte) {
  const tokenExpiry = getTokenExpiry(texte);
  return tokenExpiry === null
    ? true
    : Date.now() >= tokenExpiry - REFRESH_MARGIN_MS;
}

let refreshPromise = null;

async function refreshAccessToken() {
  const refreshToken =
    tokens.refreshToken ??
    localStorage.getItem("refresh_token") ??
    sessionStorage.getItem("refresh_token");
  if (!refreshToken) {
    console.warn("[Auth] ⚠️ Aucun refresh token disponible");
    return false;
  }
  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/auth/refresh`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        refresh_token: refreshToken,
      }),
    });
    if (!response.ok) {
      console.warn("[Auth] ❌ Refresh échoué:", response.status);
      clearTokens();
      return false;
    }
    const json = await response.json();
    if (!json.success || !json.data) {
      console.warn("[Auth] ❌ Réponse refresh invalide");
      clearTokens();
      return false;
    }
    const nonNonItem = !!localStorage.getItem("refresh_token");
    storeTokens(json.data.access_token, json.data.refresh_token, nonNonItem);
    console.log("[Auth] ✅ Token rafraîchi avec succès");
    return true;
  } catch (error) {
    console.error("[Auth] ❌ Erreur réseau lors du refresh:", error);
    clearTokens();
    return false;
  }
}

async function ensureFreshToken() {
  const texte = sessionStorage.getItem("access_token") ?? tokens.accessToken;
  if (!isTokenExpired(texte)) {
    return;
  }
  if (!refreshPromise) {
    refreshPromise = refreshAccessToken().finally(() => {
      refreshPromise = null;
    });
  }
  if (!(await refreshPromise)) {
    console.warn(
      "[Auth] ⚠️ Token expiré et refresh échoué — la requête va échouer",
    );
  }
}

export async function apiFetch(texte, req = {}) {
  if (!isPublicEndpoint(texte)) {
    await ensureFreshToken();
  }
  const envoyer = async (valeur) => {
    const headers = new Headers(req.headers ?? {});
    if (!(req.body instanceof FormData)) {
      headers.set("Content-Type", "application/json");
    }
    const item = sessionStorage.getItem("access_token") ?? tokens.accessToken;
    if (item) {
      headers.set("Authorization", `Bearer ${item}`);
    } else {
      if (!isPublicEndpoint(texte)) {
        console.warn(
          "[Auth] ⚠️ Requête sans token sur endpoint protégé:",
          texte,
        );
      }
    }
    const response = await fetch(`${API_BASE_URL}${texte}`, {
      ...req,
      headers,
    });
    return response.status === 401 &&
      !valeur &&
      !isPublicEndpoint(texte) &&
      (refreshPromise ||
        (refreshPromise = refreshAccessToken().finally(() => {
          refreshPromise = null;
        })),
      await refreshPromise)
      ? envoyer(true)
      : response;
  };
  const resultat = await envoyer(false);
  let json;
  try {
    json = await resultat.json();
  } catch {
    throw new ApiError(
      resultat.status,
      "PARSE_ERROR",
      `Réponse non-JSON (${resultat.status})`,
    );
  }
  if (!resultat.ok || !json.success) {
    const erreur = new ApiError(
      resultat.status,
      json.error ?? "API_ERROR",
      json.message ?? json.error ?? `Erreur HTTP ${resultat.status}`,
    );
    // Détail de validation (ex. erreurs de répartition d'une dépense) s'il existe.
    if (json.details) erreur.details = json.details;
    throw erreur;
  }
  return json.data;
}

export function storeTokens(valeur, refreshToken, persistant = true) {
  tokens.accessToken = valeur;
  tokens.refreshToken = refreshToken;
  sessionStorage.setItem("access_token", valeur);
  if (persistant) {
    localStorage.setItem("refresh_token", refreshToken);
  } else {
    sessionStorage.setItem("refresh_token", refreshToken);
  }
}

export function clearTokens() {
  tokens.accessToken = null;
  tokens.refreshToken = null;
  sessionStorage.removeItem("access_token");
  sessionStorage.removeItem("refresh_token");
  localStorage.removeItem("refresh_token");
  console.log("[Auth] 🧹 Session effacée");
}

function getAccessToken() {
  return tokens.accessToken ?? sessionStorage.getItem("access_token");
}

export function hasStoredSession() {
  const refreshToken =
    tokens.refreshToken ||
    localStorage.getItem("refresh_token") ||
    sessionStorage.getItem("refresh_token");
  const accessToken =
    tokens.accessToken || sessionStorage.getItem("access_token");
  return !!(refreshToken && accessToken);
}
