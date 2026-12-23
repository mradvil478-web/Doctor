import {
  mockCertificats,
  mockPrescriptions,
} from "../../data/mock/ordonnances.js";
import { mockMedecins } from "../../data/mock/utilisateurs.js";
import {
  assurerVisite,
  consultations,
  estVisiteValide,
  visites,
} from "../consultationsDb.js";
import { clone, decalerDate, fail, ok } from "../core.js";
import { findMedecinByUtilisateur } from "../db.js";
import { parPatient, verifierLignesAllergies } from "./antecedents.js";
import {
  formatNumeroOrdonnance,
  lignesParOrdonnance,
  ordonnances,
  prochainNumeroOrdonnance,
  toLigneOrdonnance,
  toOrdonnanceDb,
} from "../ordonnancesDb.js";
import { get, post } from "../router.js";

get("/api/v1/ordonnances", (req) => {
  const patientId = req.url.searchParams.get("patient_id");
  const valeur = patientId ? parPatient(ordonnances, patientId) : ordonnances;
  return ok(clone(valeur));
});

post("/api/v1/ordonnances", (req) => {
  const body = req.body ?? {};
  if (!body.patient_id) {
    return fail(400, "VALIDATION_ERROR", "Le patient est requis.");
  }
  if (!body.visite_id && !body.consultation_id) {
    return fail(
      400,
      "VALIDATION_ERROR",
      "Une visite est requise pour créer une ordonnance.",
    );
  }
  const consultation = body.consultation_id
    ? consultations.find(
        (consultation) => consultation.consultation_id === body.consultation_id,
      )
    : null;
  if (body.consultation_id && !consultation) {
    return fail(404, "NOT_FOUND", "Consultation introuvable.");
  }
  if (consultation && consultation.patient_id !== body.patient_id) {
    return fail(
      400,
      "VALIDATION_ERROR",
      "La consultation appartient à un autre patient.",
    );
  }
  const visite = body.visite_id
    ? visites.find((visite) => visite.visite_id === body.visite_id)
    : consultation
      ? assurerVisite(consultation)
      : null;
  if (!visite) {
    return fail(404, "NOT_FOUND", "Visite introuvable.");
  }
  if (visite.patient_id !== body.patient_id) {
    return fail(
      400,
      "VALIDATION_ERROR",
      "La visite appartient à un autre patient.",
    );
  }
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
  const medecinByUtilisateur =
    findMedecinByUtilisateur(req.authUserId ?? "") ??
    mockMedecins.find((medecin) => medecin.medecin_id === "med-001");
  const ordonnanceId = `ord-${Date.now().toString(36)}`;
  const lignesMappes = body.lignes.map((ligne, index) =>
    toLigneOrdonnance(ordonnanceId, ligne, index),
  );
  const contientPsychotrope = lignesMappes.some(
    (ligne) => ligne.classification_ligne === "psychotrope",
  );
  const contientReglemente = lignesMappes.some(
    (ligne) => ligne.classification_ligne === "reglemente",
  );
  const ordonnanceDb = toOrdonnanceDb({
    ordonnance_id: ordonnanceId,
    patient_id: body.patient_id,
    consultation_id: null,
    visite_id: visite.visite_id,
    medecin_id: medecinByUtilisateur?.medecin_id ?? "med-001",
    modele_id: body.modele_id ?? null,
    contient_psychotrope: contientPsychotrope,
    contient_reglemente: contientReglemente,
    nombre_souches: contientPsychotrope ? 3 : 1,
    statut: "brouillon",
    date_creation: new Date().toISOString(),
    cree_par: req.authUserId ?? "usr-001",
    _live: true,
  });
  ordonnanceDb.numero_ordonnance = formatNumeroOrdonnance(
    prochainNumeroOrdonnance(),
  );
  estVisiteValide(ordonnanceDb, visite.visite_id);
  const resultat = verifierLignesAllergies(body.patient_id, req, lignesMappes);
  ordonnanceDb.alertes_allergies = resultat;
  ordonnanceDb.alerte_allergie = resultat.some(
    (item) => item.decision && item.decision !== "aucune",
  );
  ordonnances.push(ordonnanceDb);
  lignesParOrdonnance[ordonnanceId] = lignesMappes;
  return ok(
    {
      ...clone(ordonnanceDb),
      lignes: clone(lignesMappes),
    },
    {},
    201,
  );
});

get("/api/v1/prescriptions", () =>
  ok(
    mockPrescriptions.map((prescription) => ({
      ...prescription,
      date_debut: decalerDate(prescription.date_debut),
    })),
  ),
);

get("/api/v1/certificats", () => ok(mockCertificats));

get("/api/v1/documents-rediges", () => ok(mockCertificats));
