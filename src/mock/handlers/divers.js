import { mockEcg, mockHolters } from "../../data/mock/appareils.js";
import { mockVersions } from "../../data/mock/audit.js";
import { mockActes } from "../../data/mock/facturation.js";
import {
  mockOrdonnances,
  mockPrescriptions,
} from "../../data/mock/ordonnances.js";
import { mockSpecialites } from "../../data/mock/specialites.js";
import { mockMedecins } from "../../data/mock/utilisateurs.js";
import {
  clone,
  decalerDate,
  decalerDateHeure,
  fail,
  ok,
} from "../core.js";
import { db, utilisateurCourantId } from "../db.js";
import { parPatient, verifierLignesAllergies } from "./antecedents.js";
import {
  getIdentitePatient,
  getNomSpecialite,
  listerMedecins,
} from "../mappers.js";
import {
  formatNumeroOrdonnance,
  getLignesOrdonnance,
  lignesParOrdonnance,
  ordonnances,
  parseNumeroOrdonnance,
  prochainNumeroOrdonnance,
  toLigneOrdonnance,
} from "../ordonnancesDb.js";
import {
  matchesSearchFields,
  normalizeSearchTerm,
} from "../../utils/searchNormalization.js";
import {
  diagnosticsSmartClinicRows,
  motifsSmartClinicRows,
} from "../smartclinicCatalogs.js";
import {
  listerDiagnostics,
  listerMotifs,
  rechercherDiagnostics,
} from "../referentiels.js";
import { del, get, patch, post, put } from "../router.js";

get("/api/v1/motifs/specialite/:id", (req) =>
  ok(listerMotifs(req.params[0] ?? null)),
);

// Sans requête : motifs Doctor historiques (inchangé). Avec ?q= : résultats Doctor
// + catalogue SmartClinic (synonymes inclus), dédoublonnés par libellé normalisé.
get("/api/v1/motifs", (req) => {
  const q = (req.url.searchParams.get("q") ?? "").trim();
  const natifs = listerMotifs();
  if (!q) return ok(natifs);
  const natifsFiltres = natifs.filter((motif) =>
    matchesMotifQuery(motif, q),
  );
  const libellesNatifs = new Set(
    natifs.map((motif) => normalizeSearchTerm(motif.libelle)),
  );
  const extras = motifsSmartClinicRows().filter(
    (motif) =>
      !libellesNatifs.has(normalizeSearchTerm(motif.libelle)) &&
      matchesMotifQuery(motif, q),
  );
  return ok([...natifsFiltres, ...extras]);
});

function matchesMotifQuery(row, q) {
  return matchesSearchFields(q, [
    row.libelle,
    row.groupe,
    ...(row.synonymes ?? []),
    row.nom_specialite,
    row.specialites_indicatives,
  ]);
}

patch("/api/v1/motifs/:id", (req) => {
  const motif = listerMotifs().find(
    (motif) => motif.motif_id === req.params[0],
  );
  return ok(
    motif
      ? {
          ...motif,
          ...(req.body ?? {}),
        }
      : null,
  );
});

del("/api/v1/motifs/:id", () =>
  ok({
    success: true,
  }),
);

get("/api/v1/diagnostics/search", (req) => {
  const params = req.url.searchParams;
  const limitParam = Number(params.get("limit"));
  const offsetParam = Number(params.get("offset"));
  const estMdoParam = params.get("estMdo") ?? params.get("est_mdo");
  const q = (params.get("q") ?? "").trim();
  const estMdo = estMdoParam === null ? null : estMdoParam === "true";
  const specialiteId = params.get("specialite_id") ?? null;
  if (!q && !specialiteId) {
    // Comportement historique inchangé quand il n'y a ni recherche ni filtre spécialité.
    return ok(
      rechercherDiagnostics({
        specialiteId,
        q,
        estMdo,
        limit:
          params.get("limit") !== null && Number.isFinite(limitParam)
            ? limitParam
            : null,
        offset: Number.isFinite(offsetParam) ? offsetParam : 0,
      }),
    );
  }
  // Recherche/filtre : diagnostics Doctor + extras SmartClinic (synonymes inclus),
  // dédoublonnés par libellé normalisé, médecin/spécialité native prioritaire.
  const natifs = listerDiagnostics({ specialiteId, q, estMdo });
  const libellesNatifs = new Set(natifs.map((d) => normalizeSearchTerm(d.libelle)));
  const extras =
    estMdo === true
      ? []
      : diagnosticsSmartClinicRows().filter(
          (d) =>
            !libellesNatifs.has(normalizeSearchTerm(d.libelle)) &&
            matchesSearchFields(q, [
              d.libelle,
              d.groupe,
              ...(d.synonymes ?? []),
              d.specialites_indicatives,
            ]),
        );
  const fusion = [...natifs, ...extras];
  const offset = Number.isFinite(offsetParam) && offsetParam > 0 ? offsetParam : 0;
  const rows =
    params.get("limit") !== null && Number.isFinite(limitParam)
      ? fusion.slice(offset, offset + limitParam)
      : fusion.slice(offset);
  return ok({ total: fusion.length, rows });
});

get("/api/v1/diagnostics/mdo", () => {
  const rows = listerDiagnostics({ estMdo: true });
  return ok({ total: rows.length, rows });
});

get("/api/v1/diagnostics/:id", (req) => {
  const valeur = listerDiagnostics().find(
    (item) =>
      item.diagnostic_id.toLowerCase() ===
      String(req.params[0]).toLowerCase(),
  );
  return ok(valeur ?? null);
});

get("/api/v1/ordonnances/patient/:id", (req) => {
  const limit = Number(req.url.searchParams.get("limit"));
  const resultat = parPatient(ordonnances, req.params[0])
    .slice()
    .sort((a, b) =>
      String(b.date_creation).localeCompare(String(a.date_creation)),
    );
  return ok(
    clone(
      Number.isFinite(limit) && limit > 0 ? resultat.slice(0, limit) : resultat,
    ),
  );
});

get("/api/v1/ordonnances/:id", (req) => {
  const ordonnance = ordonnances.find(
    (ordonnance) => ordonnance.ordonnance_id === req.params[0],
  );
  return ordonnance
    ? ok({
        ...clone(ordonnance),
        lignes: clone(getLignesOrdonnance(ordonnance)),
      })
    : fail(404, "NOT_FOUND", "Ordonnance introuvable.");
});

put("/api/v1/ordonnances/:id", (req) => {
  const ordonnance = ordonnances.find(
    (ordonnance) => ordonnance.ordonnance_id === req.params[0],
  );
  if (!ordonnance) {
    return fail(404, "NOT_FOUND", "Ordonnance introuvable.");
  }
  if (ordonnance.statut !== "brouillon") {
    return fail(
      400,
      "INVALID_STATUS",
      "Une ordonnance finalisée ne peut plus être modifiée.",
    );
  }
  const body = req.body ?? {};
  if (!Array.isArray(body.lignes) || body.lignes.length === 0) {
    return fail(
      400,
      "VALIDATION_ERROR",
      "Au moins une ligne de prescription est requise.",
    );
  }
  const ligne = body.lignes.find(
    (ligne) =>
      !(Number(ligne?.duree_traitement) > 0) &&
      !(Number(ligne?.quantite_delivree) > 0),
  );
  if (ligne) {
    return fail(
      400,
      "LIGNE_SANS_DUREE_QUANTITE",
      `Chaque médicament doit avoir une durée (Qsp) ou une quantité — ligne « ${ligne.nom_produit ?? "sans nom"} » incomplète.`,
    );
  }
  const lignesMappes = body.lignes.map((ligne, index) =>
    toLigneOrdonnance(ordonnance.ordonnance_id, ligne, index),
  );
  lignesParOrdonnance[ordonnance.ordonnance_id] = lignesMappes;
  ordonnance.contient_psychotrope = lignesMappes.some(
    (ligne) => ligne.classification_ligne === "psychotrope",
  );
  ordonnance.contient_reglemente = lignesMappes.some(
    (ligne) => ligne.classification_ligne === "reglemente",
  );
  ordonnance.classification_maximale = ordonnance.contient_psychotrope
    ? "psychotrope"
    : ordonnance.contient_reglemente
      ? "reglemente"
      : "standard";
  ordonnance.nombre_souches = ordonnance.contient_psychotrope ? 3 : 1;
  const resultat = verifierLignesAllergies(
    ordonnance.patient_id,
    req,
    lignesMappes,
  );
  ordonnance.alertes_allergies = resultat;
  ordonnance.alerte_allergie = resultat.some(
    (item) => item.decision && item.decision !== "aucune",
  );
  delete ordonnance.allergies_acceptees;
  if ("modele_id" in body) {
    ordonnance.modele_id = body.modele_id;
  }
  return ok({
    ...clone(ordonnance),
    lignes: clone(lignesMappes),
  });
});

post("/api/v1/ordonnances/:id/finaliser", (req) => {
  const ordonnance = ordonnances.find(
    (ordonnance) => ordonnance.ordonnance_id === req.params[0],
  );
  if (!ordonnance) {
    return fail(404, "NOT_FOUND", "Ordonnance introuvable.");
  }
  if (ordonnance.statut !== "brouillon") {
    return fail(400, "INVALID_STATUS", "Cette ordonnance est déjà finalisée.");
  }
  const resultat = verifierLignesAllergies(
    ordonnance.patient_id,
    req,
    getLignesOrdonnance(ordonnance),
  );
  ordonnance.alertes_allergies = resultat;
  ordonnance.alerte_allergie = resultat.some(
    (item) => item.decision && item.decision !== "aucune",
  );
  const resultatFiltres = resultat.filter(
    (item) => item.decision === "bloquant",
  );
  if (resultatFiltres.length) {
    const texte = resultatFiltres
      .flatMap((item) =>
        item.correspondances.map(
          (correspondance) =>
            correspondance.substance ?? correspondance.classe ?? "substance",
        ),
      )
      .join(", ");
    return fail(
      409,
      "ALLERGIE_BLOQUANTE",
      `Prescription bloquée par une allergie grave documentée (${texte}). Choisissez une alternative thérapeutique.`,
    );
  }
  const resultatFiltres2 = resultat.filter(
    (item) => item.decision === "confirmation_requise",
  );
  const body = req.body ?? {};
  if (
    resultatFiltres2.length &&
    !(
      body.accepter_allergies === true &&
      String(body.motif_acceptation_allergies ?? "").trim()
    )
  ) {
    return fail(
      409,
      "ALLERGIE_CONFIRMATION_REQUISE",
      "Une correspondance allergie exige la confirmation explicite du prescripteur et un motif d’acceptation tracé.",
    );
  }
  if (resultatFiltres2.length) {
    ordonnance.allergies_acceptees = {
      utilisateur_id: req.authUserId ?? utilisateurCourantId,
      date_acceptation: new Date().toISOString(),
      motif: String(body.motif_acceptation_allergies).trim(),
      allergie_ids: resultatFiltres2.flatMap((item) =>
        item.correspondances.map(
          (correspondance) => correspondance.allergie_id,
        ),
      ),
    };
  }
  if (!parseNumeroOrdonnance(ordonnance.numero_ordonnance)) {
    ordonnance.numero_ordonnance = formatNumeroOrdonnance(
      prochainNumeroOrdonnance(),
    );
  }
  ordonnance.statut = "finalisee";
  ordonnance.date_impression = new Date().toISOString();
  ordonnance.imprime_par = req.authUserId ?? "usr-001";
  ordonnance.nombre_impressions = (ordonnance.nombre_impressions ?? 0) + 1;
  return ok({
    ordonnance: {
      ...clone(ordonnance),
      lignes: clone(getLignesOrdonnance(ordonnance)),
    },
    numero: ordonnance.numero_ordonnance,
    alertes: {
      allergie: resultat.some((item) => item.decision !== "aucune"),
      interaction: false,
      bloquante: false,
    },
  });
});

post("/api/v1/ordonnances/:id/annuler", (req) => {
  const ordonnance = ordonnances.find(
    (ordonnance) => ordonnance.ordonnance_id === req.params[0],
  );
  if (ordonnance) {
    if (ordonnance.statut !== "finalisee") {
      return fail(
        400,
        "INVALID_STATUS",
        "Seule une ordonnance finalisée peut être annulée.",
      );
    }
    ordonnance.statut = "annulee";
    ordonnance.motif_annulation =
      String(req.body?.motif ?? "").trim() || "Non précisé";
    ordonnance.annulee_par = req.authUserId ?? "usr-001";
    ordonnance.date_annulation = new Date().toISOString();
    return ok(clone(ordonnance));
  }
  return fail(404, "NOT_FOUND", "Ordonnance introuvable.");
});

del("/api/v1/ordonnances/:id", (req) => {
  const index = ordonnances.findIndex(
    (ordonnance) => ordonnance.ordonnance_id === req.params[0],
  );
  if (index < 0) {
    return fail(404, "NOT_FOUND", "Ordonnance introuvable.");
  }
  if (ordonnances[index].statut !== "brouillon") {
    return fail(400, "INVALID_STATUS", "Seul un brouillon peut être supprimé.");
  }
  const [ordonnanceSupprimee] = ordonnances.splice(index, 1);
  delete lignesParOrdonnance[ordonnanceSupprimee.ordonnance_id];
  return ok({
    success: true,
    ordonnance_id: ordonnanceSupprimee.ordonnance_id,
  });
});

const ORDONNANCES_CHRONIQUES_IDS = new Set(["ord-001", "ord-002", "ord-005"]);

const ordonnancesChroniques = () =>
  mockOrdonnances.filter((ordonnance) =>
    ORDONNANCES_CHRONIQUES_IDS.has(ordonnance.ordonnance_id),
  );

function toOrdonnanceChronique(ordonnance) {
  const identitePatient = getIdentitePatient(ordonnance.patient_id);
  const medecin = mockMedecins.find(
    (medecin) => medecin.medecin_id === ordonnance.medecin_id,
  );
  const prescription = mockPrescriptions.find(
    (prescription) =>
      prescription.prescription_id === ordonnance.prescription_id,
  );
  const lignesPrescriptionMappes = (
    prescription?.lignes_prescription ?? []
  ).map((item, index) => {
    const arret = lignesArretees.get(
      `${ordonnance.ordonnance_id}:${item.ligne_id}`,
    );
    return {
      ligne_id: item.ligne_id,
      nom_produit: [item.nom_produit, item.dosage].filter(Boolean).join(" "),
      dci: item.nom_produit ?? null,
      dosage: item.dosage ?? null,
      forme: item.forme ?? null,
      posologie: item.posologie,
      date_debut_chronique: decalerDate(prescription.date_prescription),
      sans_limite: true,
      duree_chronique: null,
      unite_duree_chronique: null,
      quantite_delivree: 1,
      unite_quantite: "boite",
      date_arret: arret?.date_arret ?? null,
      motif_arret: arret?.motif_arret ?? null,
      ordre: index + 1,
      actif: !arret,
    };
  });
  return {
    ...ordonnance,
    est_ordonnance_chronique: true,
    derniere_modification_chronique: decalerDateHeure(
      ordonnance.date_impression,
    ),
    date_creation: decalerDateHeure(ordonnance.date_impression),
    deleted_at: null,
    patient_nom: identitePatient.nom,
    patient_prenom: identitePatient.prenom,
    medecin_nom: medecin?.utilisateur?.nom ?? "",
    medecin_prenom: medecin?.utilisateur?.prenom ?? "",
    nom_specialite: getNomSpecialite(medecin?.specialite_id),
    lignes: lignesPrescriptionMappes,
  };
}

const lignesArretees = new Map();

get("/api/v1/ordonnances-chroniques/patient/:id", (req) =>
  ok(
    ordonnancesChroniques()
      .filter((patient) => patient.patient_id === req.params[0])
      .map(toOrdonnanceChronique),
  ),
);

get("/api/v1/ordonnances-chroniques", () =>
  ok(ordonnancesChroniques().map(toOrdonnanceChronique)),
);

post("/api/v1/ordonnances-chroniques/:id/lignes/:ligneId/arreter", (req) => {
  const item = ordonnancesChroniques().find(
    (ordonnance) => ordonnance.ordonnance_id === req.params[0],
  );
  if (!item) {
    return fail(404, "NOT_FOUND", "Ordonnance chronique introuvable.");
  }
  const texte = `${item.ordonnance_id}:${req.params[1]}`;
  if (lignesArretees.has(texte)) {
    return fail(400, "ALREADY_STOPPED", "Cette ligne est déjà arrêtée.");
  }
  const motifArret = String(req.body?.motif_arret ?? "").trim();
  if (!motifArret) {
    return fail(422, "VALIDATION", "Le motif d'arrêt est obligatoire.");
  }
  const objet = {
    motif_arret: motifArret,
    date_arret: String(req.body?.date_arret ?? new Date().toISOString()),
    arrete_par: req.authUserId ?? "usr-001",
  };
  lignesArretees.set(texte, objet);
  return ok({
    ligne_id: req.params[1],
    actif: false,
    ...objet,
  });
});

const listerEcg = () =>
  (mockEcg ?? []).map((item) => ({
    ...item,
  }));

const listerHolters = () =>
  (mockHolters ?? []).map((holter) => ({
    ...holter,
  }));

get("/api/v1/ecg-orders/pending", () => ok([]));

get("/api/v1/ecg-orders/unassigned", () => ok(listerHolters()));

get("/api/v1/ecg/patient/:id", (req) =>
  ok(listerEcg().filter((patient) => patient.patient_id === req.params[0])),
);

get("/api/v1/ecg/consultation/:id", (req) =>
  ok(
    listerEcg().filter(
      (consultation) => consultation.consultation_id === req.params[0],
    ),
  ),
);

get("/api/v1/ecg/:id", (req) => {
  const valeur = listerEcg().find(
    (item) =>
      item.ecg_id === req.params[0] ||
      item.resultat_id === req.params[0] ||
      item.id === req.params[0],
  );
  return ok(valeur ?? null);
});

get("/api/v1/historique/versions", (req) => {
  let mockVersions2 = mockVersions;
  const entite =
    req.url.searchParams.get("entite") ?? req.url.searchParams.get("table");
  if (entite) {
    mockVersions2 = mockVersions2.filter(
      (version) => (version.entite ?? version.table ?? "") === entite,
    );
  }
  return ok({
    rows: mockVersions2,
    total: mockVersions2.length,
    meta: {
      total: mockVersions2.length,
      page: 1,
      limit: mockVersions2.length || 1,
    },
  });
});

get("/api/v1/historique/versions/:id", (req) => {
  const version = mockVersions.find(
    (version) =>
      version.version_id === req.params[0] || version.id === req.params[0],
  );
  return ok(version ?? null);
});

get("/api/v1/licence/status", () =>
  ok({
    status: "activated",
    canOperate: true,
    licenseType: "Cabinet unique — professionnelle",
    customerName: "Cabinet Dr Karim Benali",
    activatedAt: "2024-09-01T08:00:00+01:00",
    expiresAt: "2027-12-31T23:59:59+01:00",
    daysLeft: 800,
  }),
);

get("/api/v1/licence/machine-id", () =>
  ok({
    machineId: "mock-machine-0001",
    machineIdShort: "MOCK-0001",
    installCode: "SC-MOCK-2026",
    componentCount: 8,
    isFallback: false,
    platform: "browser",
  }),
);

post("/api/v1/licence/activate", () =>
  ok({
    success: true,
    message: "Licence activée (mock).",
    licence: {
      status: "activated",
      canOperate: true,
    },
  }),
);

post("/api/v1/licence/deactivate", () =>
  ok({
    success: true,
    message: "Licence désactivée (mock).",
  }),
);

get("/api/v1/configuration/specialites", () => ok(mockSpecialites));

get("/api/v1/medecins", () => ok(listerMedecins()));

const listesParMedecin = {};

get("/api/v1/medecins/:id/listes-consultation", (req) => {
  const id = req.params[0];
  const item = listesParMedecin[id];
  return ok({
    medecin_id: id,
    motif_ids: item?.motif_ids ?? [],
    diagnostic_ids: item?.diagnostic_ids ?? [],
    date_maj: item?.date_maj ?? null,
  });
});

put("/api/v1/medecins/:id/listes-consultation", (req) => {
  const id = req.params[0];
  if (!mockMedecins.some((medecin) => medecin.medecin_id === id)) {
    return fail(404, "NOT_FOUND", "Médecin introuvable.");
  }
  const body = req.body ?? {};
  const motifIds = (valeur) =>
    Array.isArray(valeur)
      ? [...new Set(valeur.map((item) => String(item)).filter(Boolean))]
      : [];
  listesParMedecin[id] = {
    motif_ids: motifIds(body.motif_ids),
    // diagnostic_ids remplace l'ancien cim10_codes (codes CIM-10) ;
    // les deux noms sont acceptés en entrée par compatibilité.
    diagnostic_ids: motifIds(body.diagnostic_ids ?? body.cim10_codes),
    date_maj: new Date().toISOString(),
  };
  return ok({
    medecin_id: id,
    ...listesParMedecin[id],
  });
});

get("/api/v1/consultation-actes", () => ok(mockActes));

get("/api/v1/rappels/stats", () =>
  ok({
    total: db.rappels.length,
    en_attente: db.rappels.filter(
      (rappel) =>
        (rappel.statut ?? "") === "planifié" ||
        (rappel.statut ?? "") === "en_attente",
    ).length,
    envoyes: db.rappels.filter((rappel) => (rappel.statut ?? "") === "envoyé")
      .length,
    annules: db.rappels.filter((rappel) => (rappel.statut ?? "") === "annulé")
      .length,
  }),
);

get("/api/v1/rappels/types", () => {
  const liste = [
    ...new Set(
      db.rappels.map((rappel) => String(rappel.type_rappel ?? "autre")),
    ),
  ];
  return ok(
    liste.map((texte, index) => ({
      type_rappel_id: `tr-${String(index + 1).padStart(3, "0")}`,
      code: texte,
      libelle: texte
        .replace(/[_-]/g, " ")
        .replace(/^\w/, (texte) => texte.toUpperCase()),
      actif: true,
      ordre_affichage: index + 1,
    })),
  );
});

get("/api/v1/rappels", () => {
  const rappelsMappes = db.rappels.map((rappel) => ({
    ...rappel,
    date_rappel_prevue: decalerDateHeure(rappel.date_rappel_prevue),
    ...getIdentitePatient(rappel.patient_id),
  }));
  return ok({
    rows: rappelsMappes,
    total: rappelsMappes.length,
  });
});
