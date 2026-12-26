import { mockMedecins } from "../../data/mock/utilisateurs.js";
import { fail, jsonResponse, normaliser, ok } from "../core.js";
import { db, utilisateurCourantId } from "../db.js";
import { getStatsPatient, toPatientResume } from "../mappers.js";
import { del, get, patch, post, put } from "../router.js";
import { listerPatientsChirurgies } from "../chirurgiesPatients.js";
import { listerPatientsPsychotropes } from "../psychotropesPatients.js";
import {
  creerTacheManuelle,
  listerPatientsAvecTaches,
  terminerTacheManuelle,
} from "../tachesPatients.js";

function paginer(page, limit, total) {
  return {
    page,
    limit,
    total,
    total_pages: Math.max(1, Math.ceil(total / limit)),
    has_next: page * limit < total,
    has_prev: page > 1,
  };
}

get("/api/v1/patients", (req) => {
  const terme = (req.url.searchParams.get("q") ?? "").trim().toLowerCase();
  const telephone = (req.url.searchParams.get("telephone") ?? "").trim();
  const statut = req.url.searchParams.get("statut");
  const sexe = req.url.searchParams.get("sexe");
  const page = Math.max(
    1,
    parseInt(req.url.searchParams.get("page") ?? "1", 10) || 1,
  );
  const limit = Math.max(
    1,
    parseInt(req.url.searchParams.get("limit") ?? "20", 10) || 20,
  );
  let patientsFiltres = db.patients.filter((patient) => !patient.deleted_at);
  if (terme) {
    patientsFiltres = patientsFiltres.filter((patient) =>
      [
        patient.nom,
        patient.prenom,
        patient.numero_dossier,
        `${patient.nom} ${patient.prenom}`,
        `${patient.prenom} ${patient.nom}`,
      ]
        .filter(Boolean)
        .some((element) => normaliser(element).includes(normaliser(terme))),
    );
  }
  if (telephone) {
    patientsFiltres = patientsFiltres.filter((patient) =>
      String(patient.telephone ?? "").includes(telephone),
    );
  }
  if (statut) {
    patientsFiltres = patientsFiltres.filter(
      (patient) => (patient.statut ?? "actif") === statut,
    );
  }
  if (sexe) {
    patientsFiltres = patientsFiltres.filter(
      (patient) => patient.sexe === sexe,
    );
  }
  const nbPatientsFiltres = patientsFiltres.length;
  const patientsFiltresMappes = patientsFiltres
    .slice((page - 1) * limit, page * limit)
    .map(toPatientResume);
  return jsonResponse({
    success: true,
    data: patientsFiltresMappes,
    meta: paginer(page, limit, nbPatientsFiltres),
  });
});

post("/api/v1/patients", async (req) => {
  const body = req.body ?? {};
  const calcul = db.patients.length + 1;
  const valeur = {
    patient_id: `pat-${Date.now()}`,
    numero_dossier: `DOS-${new Date().getFullYear()}-${String(calcul).padStart(5, "0")}`,
    statut: "actif",
    date_creation: new Date().toISOString(),
    organisme_assurance: "non_assure",
    deleted_at: null,
    deleted_by: null,
    ...body,
  };
  db.patients.unshift(valeur);
  return ok(valeur);
});

get("/api/v1/patients/psychotropes", () => {
  const resultat = listerPatientsPsychotropes();
  return jsonResponse({
    success: true,
    data: resultat,
    meta: { total: resultat.patients.length },
  });
});

get("/api/v1/patients/chirurgies", () => {
  const resultat = listerPatientsChirurgies();
  return jsonResponse({
    success: true,
    data: resultat,
    meta: { total: resultat.patients.length },
  });
});

get("/api/v1/patients/taches", () => {
  const resultat = listerPatientsAvecTaches();
  return jsonResponse({
    success: true,
    data: resultat,
    meta: { total: resultat.patients.length },
  });
});

post("/api/v1/patients/taches", (req) => {
  const body = req.body ?? {};
  const titre = String(body.titre ?? "").trim();
  if (!titre) {
    return fail(422, "VALIDATION", "Le libellé de la tâche est obligatoire.");
  }
  const patient = db.patients.find(
    (item) => item.patient_id === body.patient_id && !item.deleted_at,
  );
  if (!patient) {
    return fail(422, "VALIDATION", "Choisissez le patient concerné.");
  }
  const tache = creerTacheManuelle({
    ...body,
    titre,
    cree_par: utilisateurCourantId,
  });
  return jsonResponse({ success: true, data: tache }, 201);
});

patch("/api/v1/patients/taches/:id", (req) => {
  const tache = terminerTacheManuelle(req.params[0]);
  if (!tache) {
    return fail(404, "NOT_FOUND", "Tâche introuvable.");
  }
  return ok(tache);
});

get("/api/v1/patients/:id", (req) => {
  const patient = db.patients.find(
    (patient) => patient.patient_id === req.params[0],
  );
  if (!patient) {
    return fail(404, "NOT_FOUND", "Patient introuvable.");
  }
  const medecin = mockMedecins.find(
    (medecin) => medecin.medecin_id === patient.medecin_traitant_id,
  );
  return ok({
    ...patient,
    medecin_traitant_nom: medecin?.utilisateur?.nom ?? null,
    medecin_traitant_prenom: medecin?.utilisateur?.prenom ?? null,
    stats: getStatsPatient(patient.patient_id),
  });
});

put("/api/v1/patients/:id", async (req) => {
  const index = db.patients.findIndex(
    (patient) => patient.patient_id === req.params[0],
  );
  if (index < 0) {
    return fail(404, "NOT_FOUND", "Patient introuvable.");
  }
  db.patients[index] = {
    ...db.patients[index],
    ...(req.body ?? {}),
  };
  return ok(db.patients[index]);
});

patch("/api/v1/patients/:id", async (req) => {
  const index = db.patients.findIndex(
    (patient) => patient.patient_id === req.params[0],
  );
  if (index < 0) {
    return fail(404, "NOT_FOUND", "Patient introuvable.");
  }
  db.patients[index] = {
    ...db.patients[index],
    ...(req.body ?? {}),
  };
  return ok(db.patients[index]);
});

del("/api/v1/patients/:id", (req) => {
  const index = db.patients.findIndex(
    (patient) => patient.patient_id === req.params[0],
  );
  if (index >= 0) {
    db.patients[index] = {
      ...db.patients[index],
      statut: "archive",
      deleted_at: new Date().toISOString(),
    };
  }
  return ok(null);
});
