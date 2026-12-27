import { aujourdhui, fail, ok } from "../core.js";
import {
  aPermission,
  db,
  findMedecinByUtilisateur,
  refuserPermission,
  utilisateurCourantId,
} from "../db.js";
import {
  ajouterDeclarationMdo,
  changerStatutMdo,
  declarationEnCours,
  listerDeclarationsMdo,
  trouverMaladieMdo,
} from "../declarationsMdo.js";
import { get, patch, post } from "../router.js";

const STATUTS = ["a_declarer", "declaree", "transmise"];

const estDateValide = (valeur) =>
  /^\d{4}-\d{2}-\d{2}$/.test(String(valeur ?? "")) &&
  !Number.isNaN(Date.parse(`${String(valeur).slice(0, 10)}T00:00:00`));

const medecinCourant = (req) =>
  findMedecinByUtilisateur(req.authUserId ?? utilisateurCourantId)
    ?.medecin_id ?? "med-001";

get("/api/v1/declarations", (req) => {
  if (!aPermission(req, "declarations.voir")) {
    return refuserPermission("declarations.voir");
  }
  const resultat = listerDeclarationsMdo();
  return ok(resultat, { meta: { total: resultat.declarations.length } });
});

post("/api/v1/declarations", (req) => {
  if (!aPermission(req, "declarations.creer")) {
    return refuserPermission("declarations.creer");
  }
  const body = req.body ?? {};
  const patient = db.patients.find(
    (item) => item.patient_id === body.patient_id && !item.deleted_at,
  );
  if (!patient) {
    return fail(404, "NOT_FOUND", "Patient introuvable.");
  }
  const maladie = trouverMaladieMdo(body.maladie_code);
  if (!maladie) {
    return fail(
      400,
      "VALIDATION_ERROR",
      "Choisissez une maladie de la liste des maladies à déclaration obligatoire.",
    );
  }
  if (!estDateValide(body.date_diagnostic)) {
    return fail(400, "VALIDATION_ERROR", "La date du diagnostic est invalide.");
  }
  if (String(body.date_diagnostic).slice(0, 10) > aujourdhui()) {
    return fail(
      400,
      "VALIDATION_ERROR",
      "La date du diagnostic ne peut pas être dans le futur.",
    );
  }
  const existante = declarationEnCours(body.patient_id, maladie.code);
  if (existante) {
    return fail(
      409,
      "DECLARATION_DOUBLON",
      `Une déclaration de ${maladie.maladie} est déjà en cours pour ce patient (${existante.declaration_id}). Terminez-la avant d'en créer une nouvelle.`,
    );
  }
  const valeur = {
    declaration_id: `dcl-${Date.now().toString(36)}`,
    patient_id: body.patient_id,
    medecin_id: medecinCourant(req),
    maladie_code: maladie.code,
    date_diagnostic: String(body.date_diagnostic).slice(0, 10),
    date_declaration: null,
    date_transmission: null,
    statut: "a_declarer",
    destinataire:
      String(body.destinataire ?? "").trim() || maladie.destinataire,
    numero_formulaire: null,
    source: body.source ? String(body.source) : "consultation",
    observations: body.observations ? String(body.observations).trim() : null,
    cree_par_utilisateur_id: req.authUserId ?? utilisateurCourantId,
    date_creation: new Date().toISOString(),
    deleted_at: null,
  };
  ajouterDeclarationMdo(valeur);
  return ok(valeur, {}, 201);
});

patch("/api/v1/declarations/:id", (req) => {
  const id = req.params[0];
  const declaration = db.declarations.find(
    (item) => item.declaration_id === id && !item.deleted_at,
  );
  if (!declaration) {
    return fail(404, "NOT_FOUND", "Déclaration introuvable.");
  }
  const statut = String(req.body?.statut ?? "");
  if (!STATUTS.includes(statut)) {
    return fail(400, "VALIDATION_ERROR", "Statut de déclaration invalide.");
  }
  const permission =
    statut === "transmise" ? "declarations.soumettre" : "declarations.creer";
  if (!aPermission(req, permission)) {
    return refuserPermission(permission);
  }
  const transitions = {
    a_declarer: ["declaree"],
    declaree: ["transmise"],
    transmise: [],
  };
  if (!transitions[declaration.statut]?.includes(statut)) {
    return fail(
      409,
      "TRANSITION_INVALIDE",
      declaration.statut === "transmise"
        ? "Cette déclaration a déjà été transmise : elle ne peut plus changer de statut."
        : `Transition impossible de « ${declaration.statut} » vers « ${statut} ».`,
    );
  }
  const valeur = changerStatutMdo(
    id,
    statut,
    req.authUserId ?? utilisateurCourantId,
  );
  return ok(valeur);
});
