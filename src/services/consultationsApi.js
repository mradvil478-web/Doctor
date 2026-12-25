import { API_BASE_URL, ApiError, apiFetch } from "./apiClient.js";

class ConsultationLockedError extends Error {
  constructor(valeur) {
    super(`Consultation verrouillée par ${valeur.locked_by.utilisateur_nom}`);
    this.status = 409;
    this.name = "ConsultationLockedError";
    this.payload = valeur;
  }
}

function rethrowLockError(valeur) {
  if (valeur instanceof ApiError && valeur.status === 409) {
    const valeur2 = valeur;
    throw valeur2.data?.error === "CONSULTATION_LOCKED" &&
      valeur2.data?.locked_by
      ? new ConsultationLockedError(valeur2.data)
      : new ConsultationLockedError({
          error: "CONSULTATION_LOCKED",
          code: 409,
          locked_by: {
            utilisateur_nom: valeur.message || "un autre utilisateur",
            depuis: new Date().toISOString(),
            expire_dans_sec: 0,
          },
          peut_forcer: false,
        });
  }
  throw valeur;
}

async function fetchConsultationsPage(valeur) {
  const item =
    sessionStorage.getItem("access_token") ??
    localStorage.getItem("access_token");
  const response = await fetch(`${API_BASE_URL}${valeur}`, {
    headers: {
      "Content-Type": "application/json",
      ...(item
        ? {
            Authorization: `Bearer ${item}`,
          }
        : {}),
    },
  });
  const json = await response.json();
  if (!response.ok || !json.success) {
    throw new ApiError(
      response.status,
      json.error ?? "API_ERROR",
      json.message ?? json.error ?? `HTTP ${response.status}`,
    );
  }
  return {
    rows: Array.isArray(json.data) ? json.data : [],
    total:
      json.meta?.total ?? (Array.isArray(json.data) ? json.data.length : 0),
  };
}

function buildConsultationQuery(valeur) {
  const params = new URLSearchParams();
  if (valeur.page != null) {
    params.set("page", String(valeur.page));
  }
  if (valeur.limit != null) {
    params.set("limit", String(valeur.limit));
  }
  if (valeur.statut != null) {
    params.set("statut", valeur.statut);
  }
  const params2 = params.toString();
  return params2 ? `?${params2}` : "";
}

const CONSULTATIONS_URL = "/api/v1/consultations";

export async function createConsultation(valeur) {
  try {
    return await apiFetch(CONSULTATIONS_URL, {
      method: "POST",
      body: JSON.stringify(valeur),
    });
  } catch (error) {
    rethrowLockError(error);
  }
}

export async function getConsultationsPatient(patientId, valeur) {
  const consultationQuery = buildConsultationQuery(valeur ?? {});
  return fetchConsultationsPage(
    `${CONSULTATIONS_URL}/patient/${patientId}${consultationQuery}`,
  );
}

export async function getConsultation(valeur) {
  try {
    return await apiFetch(`${CONSULTATIONS_URL}/${valeur}`);
  } catch (error) {
    rethrowLockError(error);
  }
}

export async function terminerConsultation(valeur, donnees) {
  return apiFetch(`${CONSULTATIONS_URL}/${valeur}/terminer`, {
    method: "POST",
    body: JSON.stringify(donnees),
  });
}

export async function heartbeatConsultation(valeur) {
  const reponse = await apiFetch(`${CONSULTATIONS_URL}/${valeur}/heartbeat`, {
    method: "POST",
  });
  return {
    renewed: reponse?.renewed === true,
  };
}

export async function unlockConsultation(valeur) {
  const reponse = await apiFetch(`${CONSULTATIONS_URL}/${valeur}/lock`, {
    method: "DELETE",
  });
  return {
    released: reponse?.released === true,
  };
}

export async function updateConsultation(valeur, donnees) {
  return apiFetch(`${CONSULTATIONS_URL}/${valeur}`, {
    method: "PATCH",
    body: JSON.stringify(donnees),
  });
}
