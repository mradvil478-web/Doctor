import { mockImageries } from "../../data/mock/examens.js";
import { mockMedecins } from "../../data/mock/utilisateurs.js";
import { consultations, rattacherVisite } from "../consultationsDb.js";
import { decalerDate, fail, ok } from "../core.js";
import { findMedecinByUtilisateur } from "../db.js";
import { del, get, patch, post } from "../router.js";

const TYPES_IMAGERIE_REGEX = [
  [/radiograph/i, "radiographie"],
  [/échograph|echograph/i, "echographie"],
  [/scanner|tdm|tomodens/i, "scanner"],
  [/irm|résonance|resonance/i, "irm"],
  [/mammograph/i, "mammographie"],
  [/scintigraph/i, "scintigraphie"],
  [/pet[- ]?scan|tep/i, "pet_scan"],
];

const detecterTypeImagerie = (valeur) => {
  const valeur2 = String(valeur ?? "");
  for (const [cle, valeur] of TYPES_IMAGERIE_REGEX) {
    if (cle.test(valeur2)) {
      return valeur;
    }
  }
  return "autre";
};

const toLigneImagerie = (imagerieId, ligne, index) => ({
  ligne_id: `lig-${imagerieId}-${index + 1}`,
  imagerie_id: imagerieId,
  type_examen: ligne?.type_examen ?? "autre",
  region_anatomique: String(ligne?.region_anatomique ?? "").trim() || "—",
  lateralite: ligne?.lateralite ?? "non_applicable",
  incidence: ligne?.incidence ?? null,
  avec_contraste: ligne?.avec_contraste === true,
  urgent: ligne?.urgent === true,
  indication: ligne?.indication ?? null,
  ordre: typeof ligne?.ordre == "number" ? ligne.ordre : index + 1,
});

const toImagerieDb = (imagerie) => {
  const typeExamenPrincipal = detecterTypeImagerie(imagerie.type_imagerie);
  const statut =
    imagerie.statut === "prescrit"
      ? "demande"
      : imagerie.statut === "annulé" || imagerie.statut === "annule"
        ? "annule"
        : "realise";
  return {
    imagerie_id: imagerie.imagerie_id,
    numero_imagerie: imagerie.numero_imagerie,
    patient_id: imagerie.patient_id,
    medecin_id: imagerie.medecin_id,
    consultation_id: imagerie.consultation_id ?? null,
    statut,
    type_examen_principal: typeExamenPrincipal,
    realise_par: imagerie.etablissement ?? null,
    date_prescription:
      decalerDate(imagerie.date_prescription) ?? imagerie.date_prescription,
    date_examen: decalerDate(imagerie.date_realisation),
    compte_rendu: imagerie.compte_rendu ?? null,
    commentaire_medecin: imagerie.commentaire_medecin ?? null,
    fichiers: Array.isArray(imagerie.fichiers) ? imagerie.fichiers : [],
    hash_pdf: imagerie.hash_pdf ?? null,
    valide_par_medecin: imagerie.statut === "interprété",
    deleted_at: imagerie.deleted_at ?? null,
    deleted_by: imagerie.deleted_by ?? null,
    lignes: [
      {
        ligne_id: `lig-${imagerie.imagerie_id}-1`,
        imagerie_id: imagerie.imagerie_id,
        type_examen: typeExamenPrincipal,
        region_anatomique: imagerie.type_imagerie,
        lateralite: "non_applicable",
        incidence: null,
        avec_contraste: false,
        urgent: false,
        indication: null,
        ordre: 1,
      },
    ],
  };
};

const imageries = mockImageries.map(toImagerieDb);

const getMedecinImagerie = (medecin) => {
  const medecin2 = mockMedecins.find(
    (medecin2) => medecin2.medecin_id === medecin.medecin_id,
  );
  return {
    medecin_titre: medecin2?.titre ?? null,
    medecin_nom: medecin2?.utilisateur?.nom ?? "",
    medecin_prenom: medecin2?.utilisateur?.prenom ?? "",
  };
};

const findImagerie = (imagerieId) => {
  const imagerie = imageries.find(
    (imagerie) => imagerie.imagerie_id === imagerieId,
  );
  return imagerie && !imagerie.deleted_at ? imagerie : undefined;
};

const imageriesActives = () =>
  imageries.filter((imagerie) => !imagerie.deleted_at);

const toImagerieDetail = (medecin) => ({
  ...medecin,
  ...getMedecinImagerie(medecin),
  lignes: medecin.lignes,
});

const toImagerieResume = (imagerie) => ({
  imagerie_id: imagerie.imagerie_id,
  consultation_id: imagerie.consultation_id ?? null,
  numero_imagerie: imagerie.numero_imagerie,
  statut: imagerie.statut,
  type_examen_principal: imagerie.type_examen_principal,
  date_prescription: imagerie.date_prescription,
  date_examen: imagerie.date_examen,
  valide_par_medecin: imagerie.valide_par_medecin,
  ...getMedecinImagerie(imagerie),
});

const prochainNumeroImagerie = () => {
  const fullYear = new Date().getFullYear();
  const total = imageries.reduce(
    (acc, item) =>
      Math.max(acc, Number(String(item.numero_imagerie).split("-").pop()) || 0),
    0,
  );
  return `IMG-${fullYear}-${String(total + 1).padStart(5, "0")}`;
};

const estDateIsoOuVide = (valeur) =>
  valeur == null || /^\d{4}-\d{2}-\d{2}$/.test(String(valeur));

const validerDemandeImagerie = (consultation) => {
  if (!consultation?.consultation_id) {
    return "Une consultation est requise pour créer une demande d’imagerie.";
  }
  const consultation2 = consultations.find(
    (consultation2) =>
      consultation2.consultation_id === consultation.consultation_id,
  );
  return consultation2
    ? consultation.patient_id &&
      consultation2.patient_id !== consultation.patient_id
      ? "Le patient de la demande ne correspond pas à celui de la consultation."
      : null
    : "Consultation introuvable.";
};

get("/api/v1/imageries", () => ok(imageriesActives().map(toImagerieResume)));

get("/api/v1/imageries/demande", () =>
  ok(
    imageriesActives()
      .filter((item) => item.statut === "demande")
      .map(toImagerieResume),
  ),
);

get("/api/v1/imageries/patient/:id", (req) =>
  ok(
    imageriesActives()
      .filter((patient) => patient.patient_id === req.params[0])
      .map(toImagerieResume),
  ),
);

get("/api/v1/imageries/consultation/:id", (req) =>
  ok(
    imageriesActives()
      .filter((consultation) => consultation.consultation_id === req.params[0])
      .map(toImagerieResume),
  ),
);

get("/api/v1/imageries/:id", (req) => {
  const imagerie = findImagerie(req.params[0]);
  return imagerie
    ? ok(toImagerieDetail(imagerie))
    : fail(404, "NOT_FOUND", "Demande d'imagerie introuvable.");
});

post("/api/v1/imageries", (req) => {
  const body = req.body ?? {};
  if (!body.patient_id) {
    return fail(400, "VALIDATION_ERROR", "Le patient est requis.");
  }
  if (!Array.isArray(body.lignes) || body.lignes.length === 0) {
    return fail(400, "VALIDATION_ERROR", "Au moins un examen est requis.");
  }
  if (!estDateIsoOuVide(body.date_prescription)) {
    return fail(
      400,
      "VALIDATION_ERROR",
      "La date de prescription doit être au format AAAA-MM-JJ.",
    );
  }
  const resultat = validerDemandeImagerie(body);
  if (resultat) {
    return fail(400, "VALIDATION_ERROR", resultat);
  }
  const imagerieId = `img-${Date.now().toString(36)}`;
  const medecinByUtilisateur = findMedecinByUtilisateur(req.authUserId ?? "");
  const valeur = {
    imagerie_id: imagerieId,
    numero_imagerie: prochainNumeroImagerie(),
    patient_id: body.patient_id,
    medecin_id:
      body.medecin_id ?? medecinByUtilisateur?.medecin_id ?? "med-001",
    consultation_id: body.consultation_id,
    statut: "demande",
    type_examen_principal:
      body.type_examen_principal ?? body.lignes[0]?.type_examen ?? "autre",
    realise_par: body.realise_par ?? null,
    date_prescription:
      body.date_prescription ?? new Date().toISOString().slice(0, 10),
    date_examen: null,
    compte_rendu: null,
    commentaire_medecin: null,
    fichiers: [],
    hash_pdf: null,
    valide_par_medecin: false,
    deleted_at: null,
    deleted_by: null,
    lignes: body.lignes.map((ligne, index) =>
      toLigneImagerie(imagerieId, ligne, index),
    ),
  };
  rattacherVisite(valeur, body.consultation_id);
  imageries.unshift(valeur);
  return ok(toImagerieDetail(valeur), {}, 201);
});

patch("/api/v1/imageries/:id", (req) => {
  const imagerie = findImagerie(req.params[0]);
  if (!imagerie) {
    return fail(404, "NOT_FOUND", "Demande d'imagerie introuvable.");
  }
  const body = req.body ?? {};
  if (imagerie.statut !== "demande") {
    if (!(
      body.compte_rendu !== undefined &&
      body.date_examen === undefined &&
      body.commentaire_medecin === undefined &&
      body.realise_par === undefined &&
      body.type_examen_principal === undefined &&
      !Array.isArray(body.lignes)
    )) {
      return fail(
        400,
        "INVALID_STATUS",
        "Seule une demande non réalisée peut être modifiée.",
      );
    }
  } else if (!estDateIsoOuVide(body.date_examen))
    return fail(
      400,
      "VALIDATION_ERROR",
      "La date d'examen doit être au format AAAA-MM-JJ.",
    );
  if (body.date_examen !== undefined) {
    imagerie.date_examen = body.date_examen;
  }
  if (body.compte_rendu !== undefined) {
    imagerie.compte_rendu = body.compte_rendu;
  }
  if (body.commentaire_medecin !== undefined) {
    imagerie.commentaire_medecin = body.commentaire_medecin;
  }
  if (body.realise_par !== undefined) {
    imagerie.realise_par = body.realise_par;
  }
  if (body.type_examen_principal) {
    imagerie.type_examen_principal = body.type_examen_principal;
  }
  if (Array.isArray(body.lignes)) {
    if (body.lignes.length === 0) {
      return fail(400, "VALIDATION_ERROR", "Au moins un examen est requis.");
    }
    imagerie.lignes = body.lignes.map((ligne, index) =>
      toLigneImagerie(imagerie.imagerie_id, ligne, index),
    );
  }
  return ok(toImagerieDetail(imagerie));
});

post("/api/v1/imageries/:id/realiser", (req) => {
  const imagerie = findImagerie(req.params[0]);
  if (!imagerie) {
    return fail(404, "NOT_FOUND", "Demande d'imagerie introuvable.");
  }
  if (imagerie.statut !== "demande") {
    return fail(
      400,
      "INVALID_STATUS",
      "Cet examen a déjà été réalisé ou annulé.",
    );
  }
  const body = req.body ?? {};
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(body.date_examen ?? ""))) {
    imagerie.statut = "realise";
    imagerie.date_examen = body.date_examen;
    if (body.compte_rendu !== undefined) {
      imagerie.compte_rendu = body.compte_rendu;
    }
    if (body.commentaire_medecin !== undefined) {
      imagerie.commentaire_medecin = body.commentaire_medecin;
    }
    if (body.realise_par !== undefined) {
      imagerie.realise_par = body.realise_par;
    }
    return ok(toImagerieDetail(imagerie));
  }
  return fail(
    400,
    "VALIDATION_ERROR",
    "La date d'examen (AAAA-MM-JJ) est requise.",
  );
});

post("/api/v1/imageries/:id/valider", (req) => {
  const imagerie = findImagerie(req.params[0]);
  if (imagerie) {
    if (imagerie.statut !== "realise") {
      return fail(
        400,
        "INVALID_STATUS",
        "L'examen doit être réalisé avant d'être validé.",
      );
    }
    imagerie.valide_par_medecin = true;
    return ok(toImagerieDetail(imagerie));
  }
  return fail(404, "NOT_FOUND", "Demande d'imagerie introuvable.");
});

post("/api/v1/imageries/:id/annuler", (req) => {
  const imagerie = findImagerie(req.params[0]);
  if (imagerie) {
    if (imagerie.valide_par_medecin) {
      return fail(
        400,
        "INVALID_STATUS",
        "Un examen validé ne peut pas être annulé.",
      );
    }
    imagerie.statut = "annule";
    return ok(toImagerieDetail(imagerie));
  }
  return fail(404, "NOT_FOUND", "Demande d'imagerie introuvable.");
});

del("/api/v1/imageries/:id", (req) => {
  const imagerie = findImagerie(req.params[0]);
  if (imagerie) {
    if (imagerie.valide_par_medecin) {
      return fail(
        400,
        "INVALID_STATUS",
        "Un examen validé ne peut pas être supprimé.",
      );
    }
    imagerie.deleted_at = new Date().toISOString();
    imagerie.deleted_by = req.authUserId ?? "usr-001";
    return ok({
      success: true,
    });
  }
  return fail(404, "NOT_FOUND", "Demande d'imagerie introuvable.");
});
