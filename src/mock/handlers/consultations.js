import { mockMedecins } from "../../data/mock/utilisateurs.js";
import {
  assurerVisite,
  consultations,
  creerVisite,
  prochainNumeroConsultation,
  rattacherVisite,
  visites,
} from "../consultationsDb.js";
import { clone, fail, jsonResponse, ok } from "../core.js";
import { db, findMedecinByUtilisateur, utilisateurCourantId } from "../db.js";
import { parPatient } from "./antecedents.js";
import {
  getIdentitePatient,
  getNomSpecialite,
  normaliserStatutRdv,
} from "../mappers.js";
import { ordonnances } from "../ordonnancesDb.js";
import { listerMotifs } from "../referentiels.js";
import { del, get, patch, post } from "../router.js";

post("/api/v1/visites", (req) => {
  const body = req.body ?? {};
  if (!body.patient_id) {
    return fail(400, "VALIDATION_ERROR", "Le patient est requis.");
  }
  const medecinByUtilisateur = findMedecinByUtilisateur(req.authUserId ?? "");
  const visite = creerVisite({
    consultation_id: null,
    patient_id: body.patient_id,
    medecin_id:
      body.medecin_id ?? medecinByUtilisateur?.medecin_id ?? "med-001",
    rdv_id: body.rdv_id ?? null,
    date_consultation: new Date().toISOString(),
  });
  return ok(clone(toVisiteApi(visite)), {}, 201);
});

function toVisiteApi(consultation) {
  const ordonnancesFiltres = ordonnances.filter(
    (ordonnance) => ordonnance.visite_id === consultation.visite_id,
  );
  return {
    ...consultation,
    a_consultation: !!consultation.consultation_id,
    a_ordonnance: ordonnancesFiltres.length > 0,
    ordonnances: ordonnancesFiltres.map((ordonnance) => ({
      ordonnance_id: ordonnance.ordonnance_id,
      numero_ordonnance: ordonnance.numero_ordonnance ?? null,
      statut: ordonnance.statut ?? null,
    })),
  };
}

get("/api/v1/visites/patient/:id", (req) =>
  ok(
    clone(
      visites
        .filter((visite) => visite.patient_id === req.params[0])
        .map(toVisiteApi),
    ),
  ),
);

get("/api/v1/visites/:id", (req) => {
  const visite = visites.find((visite) => visite.visite_id === req.params[0]);
  return visite
    ? ok(clone(toVisiteApi(visite)))
    : fail(404, "NOT_FOUND", "Visite introuvable.");
});

get("/api/v1/consultations", (req) => {
  const patientId = req.url.searchParams.get("patient_id");
  let consultations2 = consultations.slice();
  if (patientId) {
    consultations2 = parPatient(consultations2, patientId);
  }
  consultations2 = consultations2.map(toConsultationApi);
  return jsonResponse({
    success: true,
    data: consultations2,
    meta: {
      total: consultations2.length,
      page: 1,
      limit: consultations2.length || 1,
    },
  });
});

function toConsultationApi(medecin) {
  const identitePatient = getIdentitePatient(medecin.patient_id);
  const medecin2 = mockMedecins.find(
    (medecin2) => medecin2.medecin_id === medecin.medecin_id,
  );
  const resultat = assurerVisite(medecin);
  return {
    ...medecin,
    visite_id: resultat.visite_id,
    numero_visite: resultat.numero_visite,
    verrou_actif: false,
    patient_nom: identitePatient.nom,
    patient_prenom: identitePatient.prenom,
    nom_specialite: getNomSpecialite(medecin2?.specialite_id),
    medecin_nom: medecin2?.utilisateur?.nom ?? "",
    medecin_prenom: medecin2?.utilisateur?.prenom ?? "",
    motif_libelle:
      medecin.motif ??
      listerMotifs().find((motif) => motif.motif_id === medecin.motif_id)
        ?.libelle ??
      null,
    diagnostic_id: medecin.diagnostic_id ?? medecin.cim10_id ?? null,
    diagnostic_libelle:
      medecin.diagnostic_libelle ?? medecin.diagnostic ?? null,
    est_mdo: medecin.est_mdo ?? null,
    modules_actifs: medecin.modules_actifs ?? [],
  };
}

function repondreConsultations(valeur) {
  return jsonResponse({
    success: true,
    data: valeur.map(toConsultationApi),
    meta: {
      total: valeur.length,
      page: 1,
      limit: valeur.length || 1,
    },
  });
}

get("/api/v1/consultations/patient/:id", (req) =>
  repondreConsultations(parPatient(consultations, req.params[0])),
);

get("/api/v1/consultations/medecin/:id", (req) =>
  repondreConsultations(
    consultations.filter(
      (consultation) => consultation.medecin_id === req.params[0],
    ),
  ),
);

get("/api/v1/consultations/:id", (req) => {
  const consultation = consultations.find(
    (consultation) => consultation.consultation_id === req.params[0],
  );
  return consultation
    ? ok(toConsultationApi(consultation))
    : fail(404, "NOT_FOUND", "Consultation introuvable.");
});

post("/api/v1/consultations", (req) => {
  const body = req.body ?? {};
  if (!body.patient_id) {
    return fail(400, "VALIDATION_ERROR", "Le patient est requis.");
  }
  if (!body.motif_id) {
    return fail(
      400,
      "VALIDATION_ERROR",
      "Le motif de consultation est requis.",
    );
  }
  let patient = null;
  if (body.rdv_id) {
    patient =
      db.rdvs.find((rdv) => rdv.rdv_id === body.rdv_id && !rdv.deleted_at) ??
      null;
    if (!patient) {
      return fail(404, "NOT_FOUND", "Rendez-vous introuvable.");
    }
    if (patient.patient_id !== body.patient_id) {
      return fail(
        400,
        "VALIDATION_ERROR",
        "Le patient ne correspond pas à celui du rendez-vous.",
      );
    }
    const resultat = normaliserStatutRdv(patient.statut);
    if (
      resultat === "annule" ||
      resultat === "absent" ||
      resultat === "termine"
    ) {
      return fail(
        409,
        "INVALID_STATUS",
        "Ce rendez-vous ne peut plus donner lieu à une consultation.",
      );
    }
    const consultation = consultations.find(
      (consultation) =>
        consultation.rdv_id === body.rdv_id &&
        (consultation.statut === "brouillon" ||
          consultation.statut === "en_cours"),
    );
    if (consultation) {
      return ok(toConsultationApi(consultation));
    }
  }
  const medecinByUtilisateur = findMedecinByUtilisateur(req.authUserId ?? "");
  const valeur = {
    consultation_id: `cons-${Date.now().toString(36)}`,
    numero_consultation: prochainNumeroConsultation(),
    patient_id: body.patient_id,
    medecin_id: medecinByUtilisateur?.medecin_id ?? "med-001",
    motif_id: body.motif_id,
    diagnostic_id: body.diagnostic_id ?? body.cim10_id ?? null,
    examen_clinique: body.examen_clinique ?? null,
    date_consultation: new Date().toISOString(),
    date_creation: new Date().toISOString(),
    statut: "en_cours",
    rdv_id: body.rdv_id ?? null,
    motif_annulation: null,
    verrou_session_id: `sess-${req.authUserId ?? "usr-001"}`,
    date_verrouillage: new Date().toISOString(),
    cree_par: req.authUserId ?? utilisateurCourantId,
    deleted_at: null,
    deleted_by: null,
  };
  consultations.unshift(valeur);
  const visite = body.visite_id
    ? visites.find(
        (visite) =>
          visite.visite_id === body.visite_id && !visite.consultation_id,
      )
    : null;
  if (visite) {
    visite.consultation_id = valeur.consultation_id;
  }
  rattacherVisite(valeur, valeur.consultation_id);
  if (patient) {
    patient.statut = "en_cours";
    if (!patient.heure_arrivee) {
      patient.heure_arrivee = new Date().toTimeString().slice(0, 5);
    }
  }
  return ok(toConsultationApi(valeur), {}, 201);
});

post("/api/v1/consultations/:id/terminer", (req) => {
  const consultation = consultations.find(
    (consultation) => consultation.consultation_id === req.params[0],
  );
  if (!consultation) {
    return fail(404, "NOT_FOUND", "Consultation introuvable.");
  }
  if (
    consultation.statut !== "brouillon" &&
    consultation.statut !== "en_cours"
  ) {
    return fail(400, "INVALID_STATUS", "Cette consultation est déjà clôturée.");
  }
  const body = req.body ?? {};
  if (body.motif_id) {
    consultation.motif_id = body.motif_id;
  }
  const diagnosticId = body.diagnostic_id ?? body.cim10_id;
  if (diagnosticId) {
    consultation.diagnostic_id = diagnosticId;
  }
  if (body.examen_clinique !== undefined) {
    consultation.examen_clinique = body.examen_clinique;
  }
  consultation.statut = "terminee";
  consultation.verrou_session_id = null;
  consultation.date_verrouillage = null;
  if (consultation.rdv_id) {
    const rdv = db.rdvs.find((rdv) => rdv.rdv_id === consultation.rdv_id);
    if (rdv && normaliserStatutRdv(rdv.statut) === "en_cours") {
      rdv.statut = "termine";
    }
  }
  return ok(toConsultationApi(consultation));
});

post("/api/v1/consultations/:id/annuler", (req) => {
  const consultation = consultations.find(
    (consultation) => consultation.consultation_id === req.params[0],
  );
  if (!consultation) {
    return fail(404, "NOT_FOUND", "Consultation introuvable.");
  }
  if (
    consultation.statut !== "brouillon" &&
    consultation.statut !== "en_cours"
  ) {
    return fail(
      400,
      "INVALID_STATUS",
      "Seule une consultation ouverte peut être annulée.",
    );
  }
  consultation.statut = "annulee";
  consultation.motif_annulation =
    String(req.body?.motif_annulation ?? "").trim() || null;
  if (consultation.rdv_id) {
    const rdv = db.rdvs.find((rdv) => rdv.rdv_id === consultation.rdv_id);
    if (rdv && normaliserStatutRdv(rdv.statut) === "en_cours") {
      rdv.statut = "en_salle";
    }
  }
  return ok(toConsultationApi(consultation));
});

post("/api/v1/consultations/:id/heartbeat", (req) => {
  const consultation = consultations.find(
    (consultation) => consultation.consultation_id === req.params[0],
  );
  if (
    !consultation ||
    consultation.statut === "terminee" ||
    consultation.statut === "annulee"
  ) {
    return ok({
      renewed: false,
      verrou_actif: false,
      expire: true,
    });
  }
  consultation.date_verrouillage = new Date().toISOString();
  return ok({
    renewed: true,
    verrou_actif: true,
    expire: false,
  });
});

del("/api/v1/consultations/:id/lock", (req) => {
  const consultation = consultations.find(
    (consultation) => consultation.consultation_id === req.params[0],
  );
  if (consultation) {
    consultation.verrou_session_id = null;
    consultation.date_verrouillage = null;
  }
  return ok({
    released: true,
  });
});

post("/api/v1/consultations/:id/force-unlock", (req) => {
  const consultation = consultations.find(
    (consultation) => consultation.consultation_id === req.params[0],
  );
  if (consultation) {
    consultation.verrou_session_id = null;
    consultation.date_verrouillage = null;
  }
  return ok({
    success: true,
    message: "Verrou libéré.",
  });
});

post("/api/v1/consultations/:id/addendum", (req) => {
  const consultation = consultations.find(
    (consultation) => consultation.consultation_id === req.params[0],
  );
  if (consultation) {
    if (
      consultation.statut !== "terminee" &&
      consultation.statut !== "verrouilee"
    ) {
      return fail(
        400,
        "INVALID_STATUS",
        "Un addendum ne s'ajoute qu'à une consultation clôturée.",
      );
    }
    consultation.addendums = [
      ...(consultation.addendums ?? []),
      {
        addendum_id: `add-${Date.now().toString(36)}`,
        consultation_id: consultation.consultation_id,
        contenu: String(req.body?.contenu ?? "").trim(),
        cree_par: req.authUserId ?? utilisateurCourantId,
        date_creation: new Date().toISOString(),
      },
    ];
    return ok({
      success: true,
      message: "Addendum enregistré.",
    });
  }
  return fail(404, "NOT_FOUND", "Consultation introuvable.");
});

patch("/api/v1/consultations/:id", (req) => {
  const consultation = consultations.find(
    (consultation) => consultation.consultation_id === req.params[0],
  );
  if (!consultation) {
    return fail(404, "NOT_FOUND", "Consultation introuvable.");
  }
  if (consultation.statut === "terminee" || consultation.statut === "annulee") {
    return fail(
      400,
      "INVALID_STATUS",
      "Une consultation clôturée ne peut plus être modifiée.",
    );
  }
  const body = req.body ?? {};
  if (body.motif_id) {
    consultation.motif_id = body.motif_id;
  }
  const diagnosticId2 = body.diagnostic_id ?? body.cim10_id;
  if (diagnosticId2 !== undefined) {
    consultation.diagnostic_id = diagnosticId2;
  }
  if (body.examen_clinique !== undefined) {
    consultation.examen_clinique = body.examen_clinique;
  }
  return ok(toConsultationApi(consultation));
});

get("/api/v1/consultations/:id/modules", () => ok([]));

post("/api/v1/consultations/:id/modules", (req) =>
  ok({
    module_actif_id: `mod-${Date.now()}`,
    date_activation: new Date().toISOString(),
    ...(req.body ?? {}),
  }),
);
