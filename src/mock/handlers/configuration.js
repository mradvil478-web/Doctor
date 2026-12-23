import {
  mockCabinet,
  mockConfiguration,
} from "../../data/mock/configuration.js";
import { clone, fail, ok } from "../core.js";
import { del, get, post, put } from "../router.js";

const TYPES_DOCUMENT_CONFIG = [
  "ordonnance",
  "ordonnance_psychotrope",
  "facture",
  "bilan",
  "imagerie",
  "rapport_ecg",
];

export const configurationDb = {
  cabinet: {
    ...mockCabinet,
    logo_chemin: null,
    entete_html: null,
    pied_html: null,
    header_image_chemin: null,
    footer_image_chemin: null,
    afficher_logo: true,
    afficher_entete: true,
    afficher_pied: true,
    police_defaut: "Arial",
    taille_police_pt: 12,
    date_creation: "2024-01-15T09:00:00+01:00",
    singleton: true,
  },
  configuration: {
    config_id: "cfg-001",
    cabinet_id: mockCabinet.cabinet_id,
    ...mockConfiguration,
    mode_paiement_defaut: "especes",
    modes_paiement_actifs: ["especes"],
  },
  documents: TYPES_DOCUMENT_CONFIG.map((item, index) => ({
    config_doc_id: `cfgdoc-${String(index + 1).padStart(3, "0")}`,
    cabinet_id: mockCabinet.cabinet_id,
    type_document: item,
    imprimante_id: index >= 4 ? "imp-002" : "imp-001",
    format_papier: "A5",
    mode_couleur:
      item === "ordonnance" || item === "ordonnance_psychotrope"
        ? "couleur"
        : index % 2 === 0
          ? "grise"
          : "couleur",
    date_modification: "2025-01-12T10:20:00+01:00",
  })),
  imprimantes: [
    {
      imprimante_id: "imp-001",
      cabinet_id: mockCabinet.cabinet_id,
      nom: "HP LaserJet Pro MFP M428",
      description: "Imprimante du poste accueil",
      os_printer_name: "HP LaserJet Pro MFP M428",
      ip_address: null,
      est_reseau: false,
      est_defaut: true,
      actif: true,
      date_creation: "2024-02-02T09:00:00+01:00",
    },
    {
      imprimante_id: "imp-002",
      cabinet_id: mockCabinet.cabinet_id,
      nom: "Canon imageRUNNER 2630",
      description: "Imprimante réseau de la salle de consultation",
      os_printer_name: null,
      ip_address: "192.168.1.42",
      est_reseau: true,
      est_defaut: false,
      actif: true,
      date_creation: "2024-03-11T14:30:00+01:00",
    },
  ],
  seq: {
    imprimante: 2,
  },
};

const getConfigurationComplete = () => ({
  ...clone(configurationDb.cabinet),
  ...clone(configurationDb.configuration),
});

function creneauxValides(texte, texte2) {
  const enMinutes = (texte) => {
    const [heures, minutes] = texte
      .split(":")
      .map((party) => parseInt(party, 10));
    return (heures || 0) * 60 + (minutes || 0);
  };
  return enMinutes(texte2) <= enMinutes(texte);
}

function garantirImprimanteDefaut(imprimanteId) {
  const imprimantes = configurationDb.imprimantes;
  const imprimantesFiltres = imprimantes.filter(
    (imprimante) => imprimante.est_defaut,
  );
  if (!(imprimantesFiltres.length <= 1 && !imprimanteId)) {
    imprimantes.forEach((imprimante) => {
      imprimante.est_defaut = imprimanteId
        ? imprimante.imprimante_id === imprimanteId
        : imprimante === imprimantesFiltres[0];
    });
  }
}

get("/api/v1/configuration", () => ok(getConfigurationComplete()));

get("/api/v1/configuration/cabinet", () => ok(clone(configurationDb.cabinet)));

put("/api/v1/configuration/cabinet", (req) => {
  const body = req.body ?? {};
  const nomCabinet =
    typeof body.nom_cabinet == "string" ? body.nom_cabinet.trim() : "";
  if ("nom_cabinet" in body && !nomCabinet) {
    return fail(400, "VALIDATION_ERROR", "Le nom du cabinet est obligatoire.");
  }
  const taillePolicePt = body.taille_police_pt;
  if (
    typeof taillePolicePt == "number" &&
    (taillePolicePt < 8 || taillePolicePt > 18)
  ) {
    return fail(
      400,
      "VALIDATION_ERROR",
      "La taille de police doit être comprise entre 8 et 18 pt.",
    );
  }
  configurationDb.cabinet = {
    ...configurationDb.cabinet,
    ...body,
  };
  return ok(clone(configurationDb.cabinet));
});

put("/api/v1/configuration/general", (req) => {
  const body = req.body ?? {};
  const heureOuverture =
    body.heure_ouverture ?? configurationDb.configuration.heure_ouverture;
  const heureFermeture =
    body.heure_fermeture ?? configurationDb.configuration.heure_fermeture;
  if (
    typeof heureOuverture == "string" &&
    typeof heureFermeture == "string" &&
    creneauxValides(heureOuverture, heureFermeture)
  ) {
    return fail(
      400,
      "VALIDATION_ERROR",
      "L'heure de fermeture doit être postérieure à l'heure d'ouverture.",
    );
  }
  if (body.ordonnance_numero_debut !== undefined) {
    const ordonnanceNumeroDebut = body.ordonnance_numero_debut;
    if (
      typeof ordonnanceNumeroDebut != "number" ||
      !Number.isInteger(ordonnanceNumeroDebut) ||
      ordonnanceNumeroDebut < 1 ||
      ordonnanceNumeroDebut > 999999
    ) {
      return fail(
        400,
        "VALIDATION_ERROR",
        "Le numéro de départ doit être un entier entre 1 et 999 999.",
      );
    }
  }
  configurationDb.configuration = {
    ...configurationDb.configuration,
    ...body,
  };
  return ok(clone(configurationDb.configuration));
});

put("/api/v1/configuration/securite", (req) => {
  const body = req.body ?? {};
  configurationDb.configuration = {
    ...configurationDb.configuration,
    ...body,
  };
  return ok(clone(configurationDb.configuration));
});

get("/api/v1/configuration/paiements", () =>
  ok(clone(configurationDb.configuration)),
);

put("/api/v1/configuration/paiements", () => {
  configurationDb.configuration = {
    ...configurationDb.configuration,
    modes_paiement_actifs: ["especes"],
    mode_paiement_defaut: "especes",
  };
  return ok(clone(configurationDb.configuration));
});

get("/api/v1/configuration/document", () =>
  ok(clone(configurationDb.documents)),
);

get("/api/v1/configuration/document/:type", (req) => {
  const document2 = configurationDb.documents.find(
    (document2) => document2.type_document === req.params[0],
  );
  return document2
    ? ok(clone(document2))
    : fail(404, "NOT_FOUND", "Type de document inconnu.");
});

put("/api/v1/configuration/document/:type", (req) => {
  const index = configurationDb.documents.findIndex(
    (document2) => document2.type_document === req.params[0],
  );
  if (index < 0) {
    return fail(404, "NOT_FOUND", "Type de document inconnu.");
  }
  const body = req.body ?? {};
  const document2 = configurationDb.documents[index];
  const valeur = {
    ...document2,
    ...body,
    mode_couleur:
      document2.type_document === "ordonnance_psychotrope"
        ? "couleur"
        : (body.mode_couleur ?? document2.mode_couleur),
    date_modification: new Date().toISOString(),
  };
  if (valeur.imprimante_id) {
    const imprimante = configurationDb.imprimantes.find(
      (imprimante) => imprimante.imprimante_id === valeur.imprimante_id,
    );
    valeur.imprimante_nom = imprimante?.nom;
  }
  configurationDb.documents[index] = valeur;
  return ok(clone(valeur));
});

get("/api/v1/configuration/imprimantes/systeme", () =>
  ok([
    {
      os_printer_name: "HP LaserJet Pro MFP M428",
      is_default: true,
      status: "idle",
      location: "Accueil",
    },
    {
      os_printer_name: "Brother MFC-L2750DW",
      is_default: false,
      status: "idle",
      location: "Salle 2",
    },
    {
      os_printer_name: "Microsoft Print to PDF",
      is_default: false,
      status: "idle",
    },
  ]),
);

get("/api/v1/configuration/imprimantes", () =>
  ok(clone(configurationDb.imprimantes)),
);

get("/api/v1/configuration/imprimantes/:id", (req) => {
  const imprimante = configurationDb.imprimantes.find(
    (imprimante) => imprimante.imprimante_id === req.params[0],
  );
  return imprimante
    ? ok(clone(imprimante))
    : fail(404, "NOT_FOUND", "Imprimante introuvable.");
});

post("/api/v1/configuration/imprimantes", (req) => {
  const body = req.body ?? {};
  if (!body.nom || !String(body.nom).trim()) {
    return fail(
      400,
      "VALIDATION_ERROR",
      "Le nom de l'imprimante est obligatoire.",
    );
  }
  if (body.est_reseau && !String(body.ip_address ?? "").trim()) {
    return fail(
      400,
      "VALIDATION_ERROR",
      "Une imprimante réseau requiert une adresse IP.",
    );
  }
  if (!body.est_reseau && !String(body.os_printer_name ?? "").trim()) {
    return fail(
      400,
      "VALIDATION_ERROR",
      "Une imprimante locale requiert un nom système.",
    );
  }
  configurationDb.seq.imprimante += 1;
  const valeur = {
    imprimante_id: `imp-${String(configurationDb.seq.imprimante).padStart(3, "0")}`,
    cabinet_id: configurationDb.cabinet.cabinet_id,
    nom: String(body.nom).trim(),
    description: body.description ?? null,
    os_printer_name: body.est_reseau
      ? null
      : String(body.os_printer_name).trim(),
    ip_address: body.est_reseau ? String(body.ip_address).trim() : null,
    est_reseau: !!body.est_reseau,
    est_defaut: !!body.est_defaut,
    actif: true,
    date_creation: new Date().toISOString(),
  };
  configurationDb.imprimantes.push(valeur);
  if (valeur.est_defaut) {
    garantirImprimanteDefaut(valeur.imprimante_id);
  }
  return ok(clone(valeur), {}, 201);
});

put("/api/v1/configuration/imprimantes/:id", (req) => {
  const index = configurationDb.imprimantes.findIndex(
    (imprimante) => imprimante.imprimante_id === req.params[0],
  );
  if (index < 0) {
    return fail(404, "NOT_FOUND", "Imprimante introuvable.");
  }
  const body = req.body ?? {};
  const valeur = {
    ...configurationDb.imprimantes[index],
    ...body,
  };
  if (valeur.est_reseau && !String(valeur.ip_address ?? "").trim()) {
    return fail(
      400,
      "VALIDATION_ERROR",
      "Une imprimante réseau requiert une adresse IP.",
    );
  }
  if (!valeur.est_reseau && !String(valeur.os_printer_name ?? "").trim()) {
    return fail(
      400,
      "VALIDATION_ERROR",
      "Une imprimante locale requiert un nom système.",
    );
  }
  configurationDb.imprimantes[index] = valeur;
  if (valeur.est_defaut) {
    garantirImprimanteDefaut(valeur.imprimante_id);
  }
  return ok(clone(valeur));
});

del("/api/v1/configuration/imprimantes/:id", (req) => {
  const id = req.params[0];
  const index = configurationDb.imprimantes.findIndex(
    (imprimante) => imprimante.imprimante_id === id,
  );
  if (index < 0) {
    return fail(404, "NOT_FOUND", "Imprimante introuvable.");
  }
  const estDefaut = configurationDb.imprimantes[index].est_defaut;
  configurationDb.imprimantes.splice(index, 1);
  configurationDb.documents.forEach((document2) => {
    if (document2.imprimante_id === id) {
      document2.imprimante_id = null;
    }
  });
  if (estDefaut && configurationDb.imprimantes.length) {
    configurationDb.imprimantes[0].est_defaut = true;
  }
  return ok({
    success: true,
    imprimante_id: id,
  });
});
