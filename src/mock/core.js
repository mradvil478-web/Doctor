export const clone = (valeur) => JSON.parse(JSON.stringify(valeur));

export const jsonResponse = (valeur, status = 200) =>
  new Response(JSON.stringify(normaliserReponse(valeur)), {
    status,
    headers: {
      "Content-Type": "application/json",
    },
  });

export const ok = (valeur, extra = {}, status = 200) =>
  jsonResponse(
    {
      success: status < 400,
      data: valeur,
      ...extra,
    },
    status,
  );

export const fail = (valeur, code, message) =>
  jsonResponse(
    {
      success: false,
      error: code,
      message,
    },
    valeur,
  );

export const normaliser = (texte) =>
  texte
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

export const retirerAccents = (texte) =>
  texte.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const CHAMPS_ENUM_REGEX =
  /^(statut|severite|niveau_gravite|type_rdv|source_rdv|canal|canal_rappel|canal_notification|type_reaction|confirmation|confirmee_par|mode_paiement|priorite|criticite|origine_demande|type_conge|type_notification|entite_liee_type|classification|role|type_antecedent|type_rappel|type_document|type_template|type_appareil|type_import|type_facture|type_acte|statut_rendu|statut_conge|statut_facture|statut_bilan|statut_rdv|statut_session|statut_liste_attente|statut_import|statut_appareil|statut_maintenance|niveau_integration)$/;

const ALIAS_ENUM = {
  source_rdv: {
    web: "internet",
    téléphone: "telephone",
    "in-app": "in_app",
  },
  canal: {
    "in-app": "in_app",
  },
  canal_rappel: {
    "in-app": "in_app",
  },
};

export const ALIAS_STATUT_BILAN = {
  prescrit: "demande",
  en_attente: "demande",
  reçu: "rendu",
  recu: "rendu",
  validé: "rendu",
  valide: "rendu",
  annulée: "annule",
  annulee: "annule",
  annule: "annule",
};

function normaliserEnum(valeur, texte) {
  const item = ALIAS_ENUM[valeur]?.[texte];
  return item || retirerAccents(texte);
}

function normaliserReponse(valeur) {
  if (Array.isArray(valeur)) {
    return valeur.map(normaliserReponse);
  }
  if (valeur && typeof valeur == "object") {
    const objet = {};
    for (const [cle, valeur2] of Object.entries(valeur)) {
      if (typeof valeur2 == "string" && CHAMPS_ENUM_REGEX.test(cle)) {
        objet[cle] = normaliserEnum(cle, valeur2);
      } else {
        objet[cle] = normaliserReponse(valeur2);
      }
    }
    return objet;
  }
  return valeur;
}

export async function parseBody(req) {
  const body = req?.body;
  if (typeof body == "string") {
    try {
      return JSON.parse(body);
    } catch {
      return {};
    }
  }
  return {};
}

export const MS_PAR_JOUR = 86400000;

const DATE_REFERENCE = "2025-01-21";

export function dateToMs(valeur) {
  return new Date(`${valeur.slice(0, 10)}T00:00:00`).getTime();
}

export function aujourdhui() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export const DECALAGE_JOURS = Math.round(
  (dateToMs(aujourdhui()) - dateToMs(DATE_REFERENCE)) / MS_PAR_JOUR,
);

export function decalerDate(valeur) {
  if (!valeur || typeof valeur != "string") {
    return valeur ?? null;
  }
  const resultat = dateToMs(valeur);
  return Number.isNaN(resultat)
    ? valeur
    : new Date(resultat + DECALAGE_JOURS * MS_PAR_JOUR)
        .toISOString()
        .slice(0, 10);
}

export function decalerDateHeure(valeur) {
  if (!valeur || typeof valeur != "string") {
    return valeur ?? null;
  }
  if (valeur.length <= 10) {
    return decalerDate(valeur);
  }
  const resultat = decalerDate(valeur);
  return resultat ? `${resultat}${valeur.slice(10)}` : valeur;
}

export function creerTokenMock(sub) {
  const valeur = {
    sub,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 43200,
  };
  const encoder = (valeur) => btoa(JSON.stringify(valeur)).replace(/=+$/, "");
  return `${encoder({
    alg: "none",
    typ: "JWT",
  })}.${encoder(valeur)}.mock-signature`;
}

export function lireTokenMock(texte) {
  if (!texte) {
    return null;
  }
  try {
    const parties = texte.split(".");
    if (parties.length !== 3) {
      return null;
    }
    const payload = JSON.parse(atob(parties[1]));
    return typeof payload.sub == "string" ? payload.sub : null;
  } catch {
    return null;
  }
}
