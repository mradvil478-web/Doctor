// Endpoints ajoutés depuis la logique/données SmartClinic (voir BACKEND_ANALYSIS.md) :
// - catalogue clinique complet (motifs/diagnostics SmartClinic, synonymes inclus)
// - catalogue des 168 allergènes (+ export CSV, comme SmartClinic)
// - créneaux d'agenda générés (horaires cabinet ∩ médecin − congés) + plages libres
// - file de salle d'attente : changement de statut
// - finances : résumé (revenus individuels + charges par répartition) et création
//   de dépense validée (somme des parts = total, dinars entiers)
// - fréquences motifs/diagnostics d'un médecin, comptées sur ses consultations

import { mockMedecins } from "../../data/mock/utilisateurs.js";
import {
  CLINIC_HOURS,
  DEFAULT_SLOT_MINUTES,
  generateAgendaSlots,
  resolveAgendaSlot,
  summariseFreeRuns,
  weekdayIndex,
} from "../../utils/agendaSlots.js";
import { expenseErrors, expenseValid, normalizeAllocations } from "../../utils/expenses.js";
import { frequentDiagnoses, frequentReasons } from "../../utils/frequent.js";
import { resumeFinances } from "../../utils/invoicing.js";
import { matchesSearchFields } from "../../utils/searchNormalization.js";
import { aujourdhui, decalerDate, fail, jsonResponse, ok } from "../core.js";
import { consultations } from "../consultationsDb.js";
import { db } from "../db.js";
import { facturationDb } from "./facturationDb.js";
import { getIdentitePatient } from "../mappers.js";
import { get, patch, post } from "../router.js";
import {
  CATALOGUE_CLINIQUE,
  CLINICAL_CATALOG_SOURCE,
  allergenCatalogCsv,
  diagnosticsSmartClinicRows,
  filterAllergens,
  motifsSmartClinicRows,
} from "../smartclinicCatalogs.js";

// --- Catalogue clinique -------------------------------------------------------

get("/api/v1/catalogues/clinique", (req) => {
  const type = req.url.searchParams.get("type"); // Motif | Diagnostic
  const q = (req.url.searchParams.get("q") ?? "").trim();
  let rows = CATALOGUE_CLINIQUE;
  if (type === "Motif" || type === "Diagnostic") {
    rows = rows.filter((row) => row.type === type);
  }
  return ok({
    source: CLINICAL_CATALOG_SOURCE,
    total: rows.length,
    rows: q ? filterClinical(rows, q) : rows,
  });
});

// Recherche multi-termes (SmartClinic) sur libellé/groupe/id/spécialités/synonymes :
// chaque terme doit apparaître dans au moins un champ, jamais à cheval entre deux.
function filterClinical(rows, q) {
  return rows.filter((row) =>
    matchesSearchFields(q, [
      row.libelle,
      row.groupe,
      row.id,
      ...(row.synonymes ?? []),
      ...(row.specialites ?? []),
    ]),
  );
}

get("/api/v1/catalogues/motifs", (req) => {
  const q = (req.url.searchParams.get("q") ?? "").trim();
  const rows = motifsSmartClinicRows().filter(
    (row) => !q || filterClinical([row], q).length > 0,
  );
  return ok({ total: rows.length, rows });
});

get("/api/v1/catalogues/diagnostics", (req) => {
  const q = (req.url.searchParams.get("q") ?? "").trim();
  const rows = diagnosticsSmartClinicRows().filter(
    (row) => !q || filterClinical([row], q).length > 0,
  );
  return ok({ total: rows.length, rows });
});

// --- Catalogue des allergènes ---------------------------------------------------

get("/api/v1/catalogues/allergenes", (req) => {
  const q = req.url.searchParams.get("q") ?? "";
  const categorie = req.url.searchParams.get("categorie") ?? "all";
  const groupe = req.url.searchParams.get("groupe") ?? "all";
  if (req.url.searchParams.get("format") === "csv") {
    const csv = allergenCatalogCsv(filterAllergens(q, categorie, groupe));
    return new Response(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="catalogue-allergenes.csv"',
      },
    });
  }
  const rows = filterAllergens(q, categorie, groupe);
  return ok({ total: rows.length, rows });
});

// --- Agenda : créneaux générés + plages libres ----------------------------------

get("/api/v1/agenda/creneaux", (req) => {
  const date = req.url.searchParams.get("date") ?? aujourdhui();
  const medecinId = req.url.searchParams.get("medecin_id");
  const slotMinutes = Number(req.url.searchParams.get("slot_minutes")) || DEFAULT_SLOT_MINUTES;

  const medecins = mockMedecins.filter((m) => !medecinId || m.medecin_id === medecinId);
  const conges = db.conges.map((conge) => ({
    ...conge,
    date_debut: decalerDate(conge.date_debut),
    date_fin: decalerDate(conge.date_fin),
  }));

  // RDV du jour (même décalage de dates que /agenda/jour)
  const rdvsDuJour = db.rdvs.filter(
    (rdv) =>
      !rdv.deleted_at &&
      decalerDate(rdv.date_rdv) === date &&
      (!medecinId || rdv.medecin_id === medecinId) &&
      !/annul/i.test(String(rdv.statut ?? "")),
  );
  const parCleRdv = new Map(
    rdvsDuJour.map((rdv) => [`${rdv.medecin_id}~${String(rdv.heure_debut).slice(0, 5)}`, rdv]),
  );

  const generes = generateAgendaSlots(date, {
    hours: CLINIC_HOURS,
    slotMinutes,
    conges,
    medecins,
  });

  const creneaux = generes.map((slot) => {
    const rdv = parCleRdv.get(`${slot.medecin_id}~${slot.heure_debut}`);
    if (!rdv) return { ...slot, statut: "libre" };
    const patient = db.patients.find((p) => p.patient_id === rdv.patient_id);
    return {
      ...slot,
      statut: "reserve",
      rdv_id: rdv.rdv_id,
      patient_id: rdv.patient_id,
      patient_nom: patient?.nom ?? "",
      patient_prenom: patient?.prenom ?? "",
      motif: rdv.motif ?? null,
      statut_rdv: rdv.statut,
    };
  });

  // RDV existants hors grille générée (seed à d'autres horaires/durées) : conservés visibles.
  const heuresReservees = new Set(creneaux.filter((c) => c.statut === "reserve").map((c) => c.rdv_id));
  for (const rdv of rdvsDuJour) {
    if (heuresReservees.has(rdv.rdv_id)) continue;
    const patient = db.patients.find((p) => p.patient_id === rdv.patient_id);
    creneaux.push({
      id: rdv.rdv_id,
      slot_id: resolveAgendaSlot(rdv.rdv_id)?.id ?? rdv.rdv_id,
      date_rdv: date,
      heure_debut: String(rdv.heure_debut).slice(0, 5),
      heure_fin: String(rdv.heure_fin ?? rdv.heure_debut).slice(0, 5),
      medecin_id: rdv.medecin_id,
      statut: "reserve",
      rdv_id: rdv.rdv_id,
      patient_id: rdv.patient_id,
      patient_nom: patient?.nom ?? "",
      patient_prenom: patient?.prenom ?? "",
      motif: rdv.motif ?? null,
      statut_rdv: rdv.statut,
    });
  }
  creneaux.sort((a, b) => `${a.heure_debut} ${a.medecin_id}`.localeCompare(`${b.heure_debut} ${b.medecin_id}`));

  return ok({
    date,
    slot_minutes: slotMinutes,
    horaires: CLINIC_HOURS.days[weekdayIndex(date)],
    creneaux,
    plages_libres: summariseFreeRuns(creneaux, (s) => s.statut === "reserve"),
  });
});

// --- Salle d'attente : changement de statut -------------------------------------

const STATUTS_ATTENTE = ["en_attente", "appele", "en_consultation", "termine", "annule"];

const toAttenteApi = (item) => {
  const identite = getIdentitePatient(item.patient_id);
  const medecin = mockMedecins.find((m) => m.medecin_id === item.medecin_id);
  return {
    ...item,
    patient_nom: identite.nom,
    patient_prenom: identite.prenom,
    patient_telephone: identite.telephone,
    medecin_nom: medecin ? `${medecin.titre ?? "Dr"} ${medecin.utilisateur?.prenom ?? ""} ${medecin.utilisateur?.nom ?? ""}`.trim() : "",
  };
};

patch("/api/v1/attente/:id", (req) => {
  const index = db.attente.findIndex((a) => a.attente_id === req.params[0]);
  if (index < 0) return fail(404, "NOT_FOUND", "Entrée de salle d'attente introuvable.");
  const statut = String(req.body?.statut ?? "");
  if (!STATUTS_ATTENTE.includes(statut)) {
    return fail(400, "VALIDATION_ERROR", `Statut invalide. Valeurs : ${STATUTS_ATTENTE.join(", ")}.`);
  }
  db.attente[index] = { ...db.attente[index], statut };
  return ok(toAttenteApi(db.attente[index]));
});

// --- Finances : résumé + dépenses validées ---------------------------------------

const nomMedecin = (medecinId) => {
  const m = mockMedecins.find((med) => med.medecin_id === medecinId);
  return m ? `${m.titre ?? "Dr"} ${m.utilisateur?.prenom ?? ""} ${m.utilisateur?.nom ?? ""}`.trim() : medecinId;
};

get("/api/v1/facturation/resume", () => {
  const resume = resumeFinances(facturationDb.factures, facturationDb.depenses);
  return ok({
    ...resume,
    par_medecin: resume.par_medecin.map((row) => ({ ...row, medecin_nom: nomMedecin(row.medecin_id) })),
  });
});

get("/api/v1/facturation/depenses", () => {
  const rows = [...facturationDb.depenses]
    .sort((a, b) => String(b.date_depense).localeCompare(String(a.date_depense)))
    .map((depense) => ({
      ...depense,
      allocations: (depense.allocations ?? []).map((a) => ({
        ...a,
        medecin_nom: nomMedecin(a.medecin_id),
      })),
    }));
  return ok({ total: rows.length, rows });
});

post("/api/v1/facturation/depenses", (req) => {
  const body = req.body ?? {};
  const medecinIds = mockMedecins.map((m) => m.medecin_id);
  const errors = expenseErrors(body, medecinIds, aujourdhui());
  if (!expenseValid(errors)) {
    return jsonResponse(
      {
        success: false,
        error: "VALIDATION_ERROR",
        message: "Dépense invalide : vérifiez la répartition (la somme des parts doit égaler le total).",
        details: errors,
      },
      400,
    );
  }
  const annee = new Date().getFullYear();
  const depense = {
    depense_id: `dep-${Date.now()}`,
    numero_depense: `DEP-${annee}-${String(facturationDb.depenses.length + 1).padStart(5, "0")}`,
    session_caisse_id: null,
    categorie: body.categorie ?? "autre",
    libelle: String(body.libelle ?? body.title).trim().replace(/\s+/g, " "),
    montant: typeof body.montant === "number" ? body.montant : Number(body.montant ?? body.amount),
    date_depense: body.date_depense ?? body.date,
    note: body.note ?? null,
    allocations: normalizeAllocations(body),
    saisie_par: req.authUserId ?? "usr-001",
    deleted_at: null,
    deleted_by: null,
  };
  facturationDb.depenses.unshift(depense);
  return ok(depense, {}, 201);
});

// --- Fréquences par médecin -------------------------------------------------------

get("/api/v1/medecins/:id/frequences", (req) => {
  const medecinId = req.params[0];
  return ok({
    medecin_id: medecinId,
    medecin_nom: nomMedecin(medecinId),
    motifs: frequentReasons(medecinId, consultations),
    diagnostics: frequentDiagnoses(medecinId, consultations),
  });
});
