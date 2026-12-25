import { mockVacations } from "../../data/mock/configuration.js";
import { consultations } from "../consultationsDb.js";
import { aujourdhui, decalerDate, fail, ok } from "../core.js";
import { db, utilisateurCourantId } from "../db.js";
import {
  getIdentitePatient,
  normaliserStatutRdv,
  toRdvApi,
  toRdvStatut,
} from "../mappers.js";
import { get, patch, post, put } from "../router.js";

get("/api/v1/agenda/jour", (req) => {
  const date = req.url.searchParams.get("date") ?? aujourdhui();
  const medecinId = req.url.searchParams.get("medecin_id");
  let rdvsFiltres = db.rdvs.filter(
    (rdv) => !rdv.deleted_at && decalerDate(rdv.date_rdv) === date,
  );
  if (medecinId) {
    rdvsFiltres = rdvsFiltres.filter((rdv) => rdv.medecin_id === medecinId);
  }
  rdvsFiltres.sort((a, b) =>
    String(a.heure_debut).localeCompare(String(b.heure_debut)),
  );
  return ok(rdvsFiltres.map(toRdvApi));
});

get("/api/v1/agenda/rdv/patient/:id", (req) => {
  const rdvsFiltres = db.rdvs
    .filter((rdv) => rdv.patient_id === req.params[0] && !rdv.deleted_at)
    .sort((a, b) =>
      decalerDate(b.date_rdv).localeCompare(decalerDate(a.date_rdv)),
    );
  return ok(rdvsFiltres.map(toRdvStatut));
});

get("/api/v1/agenda/rdv/medecin", (req) => {
  const medecinId = req.url.searchParams.get("medecin_id");
  const dateDebut = req.url.searchParams.get("date_debut");
  const dateFin = req.url.searchParams.get("date_fin");
  let rdvsFiltres = db.rdvs.filter((rdv) => !rdv.deleted_at);
  if (medecinId) {
    rdvsFiltres = rdvsFiltres.filter((rdv) => rdv.medecin_id === medecinId);
  }
  if (dateDebut) {
    rdvsFiltres = rdvsFiltres.filter(
      (rdv) => decalerDate(rdv.date_rdv) >= dateDebut,
    );
  }
  if (dateFin) {
    rdvsFiltres = rdvsFiltres.filter(
      (rdv) => decalerDate(rdv.date_rdv) <= dateFin,
    );
  }
  return ok(rdvsFiltres.map(toRdvStatut));
});

post("/api/v1/agenda/rdv", async (req) => {
  const calcul = db.rdvs.length + 1;
  const rdv = {
    rdv_id: `rdv-${Date.now()}`,
    numero_rdv: `RDV-${new Date().getFullYear()}-${String(calcul).padStart(5, "0")}`,
    type_rdv: "standard",
    statut: "planifie",
    rappel_envoye: false,
    source_rdv: "cabinet",
    cree_par: utilisateurCourantId,
    deleted_at: null,
    ...(req.body ?? {}),
  };
  db.rdvs.push(rdv);
  return ok(toRdvStatut(rdv));
});

put("/api/v1/agenda/rdv/:id", async (req) => {
  const index = db.rdvs.findIndex((rdv) => rdv.rdv_id === req.params[0]);
  if (index < 0) {
    return ok(null);
  }
  const body = req.body ?? {};
  db.rdvs[index] = {
    ...db.rdvs[index],
    ...body,
    statut:
      body.statut !== undefined
        ? normaliserStatutRdv(body.statut)
        : db.rdvs[index].statut,
  };
  return ok(toRdvStatut(db.rdvs[index]));
});

patch("/api/v1/agenda/rdv/:id", async (req) => {
  const index = db.rdvs.findIndex((rdv) => rdv.rdv_id === req.params[0]);
  if (index < 0) {
    return ok(null);
  }
  const body = req.body ?? {};
  db.rdvs[index] = {
    ...db.rdvs[index],
    ...body,
    statut:
      body.statut !== undefined
        ? normaliserStatutRdv(body.statut)
        : db.rdvs[index].statut,
  };
  return ok(toRdvStatut(db.rdvs[index]));
});

const TRANSITIONS_RDV = {
  arrivee: ["planifie", "en_salle"],
  annuler: ["planifie", "en_salle"],
  absent: ["planifie", "en_salle"],
  termine: ["en_cours"],
};

const changerStatutRdv = (rdvId, action) => {
  const index = db.rdvs.findIndex((rdv) => rdv.rdv_id === rdvId);
  if (index < 0) {
    return fail(404, "NOT_FOUND", "RDV introuvable.");
  }
  const resultat = normaliserStatutRdv(db.rdvs[index].statut);
  if (!TRANSITIONS_RDV[action].includes(resultat)) {
    return fail(
      409,
      "INVALID_STATUS",
      `Transition « ${action} » impossible depuis le statut « ${resultat} ».`,
    );
  }
  const statut = {
    arrivee: "en_salle",
    annuler: "annule",
    absent: "absent",
    termine: "termine",
  }[action];
  db.rdvs[index] = {
    ...db.rdvs[index],
    statut,
    ...(action === "arrivee" && !db.rdvs[index].heure_arrivee
      ? {
          heure_arrivee: new Date().toTimeString().slice(0, 5),
        }
      : {}),
  };
  if (action === "termine") {
    const consultation = consultations.find(
      (consultation) =>
        consultation.rdv_id === rdvId &&
        (consultation.statut === "brouillon" ||
          consultation.statut === "en_cours"),
    );
    if (consultation) {
      consultation.statut = "terminee";
      consultation.verrou_session_id = null;
      consultation.date_verrouillage = null;
    }
  }
  return ok(toRdvStatut(db.rdvs[index]));
};

post("/api/v1/agenda/rdv/:id/arrivee", (req) =>
  changerStatutRdv(req.params[0], "arrivee"),
);

post("/api/v1/agenda/rdv/:id/annuler", (req) =>
  changerStatutRdv(req.params[0], "annuler"),
);

post("/api/v1/agenda/rdv/:id/absent", (req) =>
  changerStatutRdv(req.params[0], "absent"),
);

post("/api/v1/agenda/rdv/:id/termine", (req) =>
  changerStatutRdv(req.params[0], "termine"),
);

get("/api/v1/agenda/disponibilite", (req) => {
  const date = req.url.searchParams.get("date");
  const heureDebut = req.url.searchParams.get("heure_debut");
  const heureFin = req.url.searchParams.get("heure_fin");
  const medecinId = req.url.searchParams.get("medecin_id");
  const rdvsFiltres = db.rdvs.filter(
    (rdv) =>
      !rdv.deleted_at &&
      normaliserStatutRdv(rdv.statut) !== "annule" &&
      (!date || decalerDate(rdv.date_rdv) === date) &&
      (!medecinId || rdv.medecin_id === medecinId) &&
      (!heureDebut ||
        !heureFin ||
        (rdv.heure_debut < heureFin && rdv.heure_fin > heureDebut)),
  );
  return ok({
    disponible: rdvsFiltres.length === 0,
    conflits: rdvsFiltres.map(toRdvStatut),
  });
});

get("/api/v1/agenda/conges", (req) => {
  const medecinId = req.url.searchParams.get("medecin_id");
  let conges = db.conges;
  if (medecinId) {
    conges = conges.filter((conge) => conge.medecin_id === medecinId);
  }
  return ok(
    conges.map((conge) => ({
      ...conge,
      date_debut: decalerDate(conge.date_debut),
      date_fin: decalerDate(conge.date_fin),
    })),
  );
});

post("/api/v1/agenda/conges", async (req) => {
  const valeur = {
    conge_id: `conge-${Date.now()}`,
    statut: "planifié",
    ...(req.body ?? {}),
  };
  db.conges.push(valeur);
  return ok(valeur);
});

post("/api/v1/agenda/conges/:id/confirmer", (req) => {
  const index = db.conges.findIndex(
    (conge) => conge.conge_id === req.params[0],
  );
  if (index >= 0) {
    db.conges[index] = {
      ...db.conges[index],
      statut: "confirmé",
    };
  }
  return ok({
    conge: index >= 0 ? db.conges[index] : null,
    rdv_annules: 0,
  });
});

post("/api/v1/agenda/conges/:id/annuler", (req) => {
  const index = db.conges.findIndex(
    (conge) => conge.conge_id === req.params[0],
  );
  if (index >= 0) {
    db.conges[index] = {
      ...db.conges[index],
      statut: "annulé",
    };
  }
  return ok(index >= 0 ? db.conges[index] : null);
});

get("/api/v1/agenda/vacations", () => ok(mockVacations));

get("/api/v1/attente", () => {
  const attenteMappes = db.attente.map((patient) => {
    const identitePatient = getIdentitePatient(patient.patient_id);
    return {
      ...patient,
      patient_nom: identitePatient.nom,
      patient_prenom: identitePatient.prenom,
      patient_telephone: identitePatient.telephone,
    };
  });
  return ok({
    rows: attenteMappes,
    total: attenteMappes.length,
  });
});

post("/api/v1/attente", async (req) => {
  const valeur = {
    attente_id: `att-${Date.now()}`,
    statut: "en_attente",
    heure_arrivee: new Date().toTimeString().slice(0, 5),
    ...(req.body ?? {}),
  };
  db.attente.push(valeur);
  return ok(valeur);
});
