import { API_BASE_URL, apiFetch } from "./apiClient.js";

async function fetchPatientsPage(valeur) {
  const item = sessionStorage.getItem("access_token");
  const response = await fetch(`${API_BASE_URL}/api/v1/patients${valeur}`, {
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
  if (!response.ok) {
    throw new Error(json.message ?? `HTTP ${response.status}`);
  }
  return {
    rows: Array.isArray(json.data) ? json.data : [],
    meta: json.meta ?? {
      page: 1,
      limit: 20,
      total: Array.isArray(json.data) ? json.data.length : 0,
      total_pages: 1,
      has_next: false,
      has_prev: false,
    },
  };
}

export async function searchPatients(valeur = {}) {
  const params = new URLSearchParams();
  if (valeur.q != null) {
    params.set("q", valeur.q);
  }
  if (valeur.telephone != null) {
    params.set("telephone", valeur.telephone);
  }
  if (valeur.nss != null) {
    params.set("nss", valeur.nss);
  }
  if (valeur.chifa != null) {
    params.set("chifa", valeur.chifa);
  }
  if (valeur.statut != null) {
    params.set("statut", valeur.statut);
  }
  if (valeur.sexe != null) {
    params.set("sexe", valeur.sexe);
  }
  if (valeur.page != null) {
    params.set("page", String(valeur.page));
  }
  if (valeur.limit != null) {
    params.set("limit", String(valeur.limit));
  }
  const params2 = params.toString();
  return fetchPatientsPage(params2 ? `?${params2}` : "");
}

/**
 * Patients ayant des tâches en attente (rendez-vous à clôturer, factures à
 * encaisser, coordonnées manquantes) + compteurs par type de tâche.
 */
export async function getTachesPatients() {
  return apiFetch("/api/v1/patients/taches");
}

/**
 * Patients opérés (ou en attente d'intervention) : interventions, chirurgien,
 * établissement et statut de chaque geste.
 */
export async function getChirurgiesPatients() {
  return apiFetch("/api/v1/patients/chirurgies");
}

/**
 * Patients sous traitement psychotrope : molécules, durée, souches de
 * l'ordonnance et échéance de prise en charge.
 */
export async function getPsychotropesPatients() {
  return apiFetch("/api/v1/patients/psychotropes");
}

/**
 * Déclarations de maladies à déclaration obligatoire : échéance légale par
 * maladie, urgence calculée et compteurs par statut.
 */
export async function getDeclarationsMdo() {
  return apiFetch("/api/v1/declarations");
}

/** Déclare une MDO pour un patient (statut initial « à déclarer »). */
export async function createDeclarationMdo(valeur) {
  return apiFetch("/api/v1/declarations", {
    method: "POST",
    body: JSON.stringify(valeur),
  });
}

/** Fait avancer une déclaration : `declaree` puis `transmise`. */
export async function changerStatutDeclarationMdo(declarationId, statut) {
  return apiFetch(`/api/v1/declarations/${declarationId}`, {
    method: "PATCH",
    body: JSON.stringify({ statut }),
  });
}

/** Crée une tâche manuelle rattachée à un patient. */
export async function createTachePatient(valeur) {
  return apiFetch("/api/v1/patients/taches", {
    method: "POST",
    body: JSON.stringify(valeur),
  });
}

/** Clôture une tâche manuelle (« Terminer »). */
export async function terminerTachePatient(tacheId) {
  return apiFetch(`/api/v1/patients/taches/${tacheId}`, {
    method: "PATCH",
    body: JSON.stringify({ statut: "terminee" }),
  });
}

export async function getPatient(valeur) {
  return apiFetch(`/api/v1/patients/${valeur}`);
}

export async function createPatient(valeur) {
  return apiFetch("/api/v1/patients", {
    method: "POST",
    body: JSON.stringify(valeur),
  });
}

export async function updatePatient(valeur, donnees) {
  return apiFetch(`/api/v1/patients/${valeur}`, {
    method: "PATCH",
    body: JSON.stringify(donnees),
  });
}
