// Tests de la logique/données portées depuis SmartClinic.
// Lancer : npm test   (aucune dépendance : node + le mock handlers du Doctor)
import assert from "node:assert/strict";

import {
  generateAgendaSlots,
  resolveAgendaSlot,
  summariseFreeRuns,
} from "../src/utils/agendaSlots.js";
import {
  equalExpenseShares,
  expenseAmount,
  expenseErrors,
  expenseValid,
} from "../src/utils/expenses.js";
import { frequentReasons } from "../src/utils/frequent.js";
import {
  invoiceDetailStatus,
  owedOf,
  paidOf,
  resumeFinances,
} from "../src/utils/invoicing.js";
import {
  matchesSearchFields,
  medicineSearchScore,
  normalizeSearchTerm,
} from "../src/utils/searchNormalization.js";
import { interpretConstantes, validateConstantes } from "../src/utils/vitals.js";

let n = 0;
const ok = (label) => { n += 1; console.log(`  ok ${String(n).padStart(2, " ")} — ${label}`); };

// --- Recherche (SmartClinic lib/search-normalization.ts) ---
assert.equal(normalizeSearchTerm("Œufs Æther µ"), "oeufsaetheru");
assert.equal(matchesSearchFields("benali karim", ["Benali", "Karim"]), true);
assert.equal(matchesSearchFields("karim sprint", ["Benali", "Karim"]), false);
assert.equal(matchesSearchFields("alikar", ["Ben Ali", "Karim"]), false, "pas de traversée de frontière de champ");
assert.equal(medicineSearchScore("Doliprane", "Doliprane", ["Paracétamol"]), 0);
assert.equal(medicineSearchScore("doli", "Doliprane", ["Paracétamol"]), 1);
assert.equal(medicineSearchScore("prane", "Doliprane", ["Paracétamol"]), 2);
assert.equal(medicineSearchScore("paracetamol", "Doliprane", ["Paracétamol"]), 5);
assert.equal(medicineSearchScore("xyzzy", "Doliprane", ["Paracétamol"]), null);
ok("search-normalization : normalisation, multi-termes multi-champs, score médicament");

// --- Constantes (SmartClinic lib/vitals.ts, bandes adultes) ---
const interp = interpretConstantes(
  { temperature_c: 39, fc_bpm: 72, pas_mmhg: 120, pad_mmhg: 80, poids_kg: 70, taille_cm: 175, spo2_pct: 98 },
  true,
);
assert.equal(interp.readings.temperature_c.level, "danger");
assert.equal(interp.readings.fc_bpm.level, "normal");
assert.equal(interp.readings.pas_mmhg.level, "normal");
assert.equal(interp.imc, 22.9);
assert.equal(interp.readings.imc.level, "normal");
assert.equal(interp.worst, "danger");
const interpNonAdulte = interpretConstantes({ temperature_c: 39 }, false);
assert.equal(interpNonAdulte.readings.temperature_c.level, "none");
assert.equal(interpNonAdulte.referenceAvailable, false);
assert.match(validateConstantes({ pas_mmhg: 80, pad_mmhg: 120 }), /inférieure/);
assert.match(validateConstantes({}), /au moins une mesure/);
assert.equal(validateConstantes({ temperature_c: "37,2" }), null);
ok("vitals : bandes adulte, IMC calculé, pas d'interprétation hors adulte, validation");

// --- Agenda (SmartClinic clinic-hours + agenda-slots + agenda-free-runs) ---
const LUNDI = "2026-12-28"; // lundi
const slotsLundi = generateAgendaSlots(LUNDI, { medecins: [{ medecin_id: "med-001" }], slotMinutes: 20 });
assert.equal(slotsLundi[0].heure_debut, "08:00");
assert.equal(slotsLundi.length, 27); // 08:00–17:00 par pas de 20 min
assert.equal(generateAgendaSlots("2026-12-27", { medecins: [{ medecin_id: "med-001" }] }).length, 0, "dimanche fermé");
const avecConge = generateAgendaSlots(LUNDI, {
  medecins: [{ medecin_id: "med-001" }],
  conges: [{ medecin_id: "med-001", date_debut: LUNDI, date_fin: LUNDI, statut: "confirmé" }],
});
assert.equal(avecConge.length, 0, "congé = indisponible");
assert.deepEqual(resolveAgendaSlot(slotsLundi[0].id)?.heure_debut, "08:00");
const plages = summariseFreeRuns(
  [
    { id: "a", medecin_id: "m1", heure_debut: "08:00", heure_fin: "08:20" },
    { id: "b", medecin_id: "m1", heure_debut: "08:20", heure_fin: "08:40" },
    { id: "c", medecin_id: "m1", heure_debut: "08:40", heure_fin: "09:00" },
    { id: "d", medecin_id: "m1", heure_debut: "09:00", heure_fin: "09:20" },
  ],
  (s) => s.id === "d",
);
assert.equal(plages.length, 1);
assert.equal(plages[0].nb_creneaux, 3);
ok("agenda : génération déterministe, dimanche fermé, congés, plages libres résumées");

// --- Facturation (SmartClinic lib/invoicing.ts) ---
assert.equal(paidOf({ montant_total: 1000, montant_paye: 1500 }), 1000, "payé borné au total");
assert.equal(owedOf({ montant_total: 1000, montant_paye: 250 }), 750);
assert.equal(invoiceDetailStatus({ montant_total: 100, montant_paye: 0, date_facture: "2020-01-01" }, "2026-01-01"), "en_attente", "sans échéance : pas de retard automatique");
assert.equal(invoiceDetailStatus({ montant_total: 100, montant_paye: 0, date_facture: "2020-01-01", date_echeance: "2020-02-01" }, "2026-01-01"), "en_retard");
const resume = resumeFinances([
  { medecin_id: "med-001", montant_total: 2000, montant_paye: 2000, statut: "payée" },
  { medecin_id: "med-001", montant_total: 3000, montant_paye: 1000, statut: "partielle" },
  { medecin_id: "med-002", montant_total: 5000, montant_paye: 5000, statut: "payée", consultation_id: undefined },
], [{ montant: 6000, allocations: [{ medecin_id: "med-001", montant: 2000 }] }]);
const m1 = resume.par_medecin.find((r) => r.medecin_id === "med-001");
assert.equal(m1.total_encaisse, 3000);
assert.equal(m1.total_reste, 2000);
assert.equal(m1.charges_depense, 2000);
ok("invoicing : bornes payé/reste, en retard seulement sur échéance, revenu individuel par médecin");

// --- Dépenses (SmartClinic lib/expenses.ts) ---
assert.equal(expenseAmount("12 000"), 12000);
assert.equal(expenseAmount("12.5"), null);
assert.deepEqual(equalExpenseShares(6000, 3), [2000, 2000, 2000]);
assert.deepEqual(equalExpenseShares(100, 3), [34, 33, 33], "dinars restants aux premières lignes");
const auj = new Date().toISOString().slice(0, 10);
const errSomme = expenseErrors(
  { libelle: "Loyer", date_depense: auj, montant: 1000, allocations: [{ medecin_id: "med-001", montant: 400 }] },
  ["med-001", "med-002"],
);
assert.match(errSomme.allocations, /reste 600 DA/);
assert.equal(expenseValid(errSomme), false);
const errFutur = expenseErrors(
  { libelle: "Loyer", date_depense: "2999-01-01", montant: 100, allocations: [{ medecin_id: "med-001", montant: 100 }] },
  ["med-001"],
);
assert.match(errFutur.date, /futur/);
const errOk = expenseErrors(
  { libelle: "Loyer", date_depense: auj, montant: 100, allocations: [{ medecin_id: "med-001", montant: 100 }] },
  ["med-001"],
);
assert.equal(expenseValid(errOk), true);
ok("expenses : dinars entiers, somme des parts = total, répartition égale, date non future");

// --- Fréquences (SmartClinic frequent-reasons) ---
const consults = [
  { medecin_id: "med-001", motif: "Fièvre", statut: "terminee" },
  { medecin_id: "med-001", motif: " fièvre ", statut: "verrouilee" },
  { medecin_id: "med-001", motif: "Fièvre", statut: "brouillon" },
  { medecin_id: "med-002", motif: "Fièvre", statut: "terminee" },
];
const freq = frequentReasons("med-001", consults);
assert.equal(freq.length, 1);
assert.equal(freq[0].count, 2, "brouillon exclu, casse/espaces ignorés");
assert.equal(freq[0].share, 1);
ok("frequent : comptage par médecin sur consultations terminées uniquement");

// --- Catalogues importés + dispatch des handlers mock ---
const { routes } = await import("../src/mock/router.js");
await import("../src/mock/handlers/smartclinic.js");
await import("../src/mock/handlers/patients.js");
await import("../src/mock/handlers/bilans.js");
const {
  ALLERGEN_CATALOG,
  allergenNamesMatch,
  catalogueAnalysesExtras,
  motifsSmartClinicRows,
} = await import("../src/mock/smartclinicCatalogs.js");

assert.equal(ALLERGEN_CATALOG.length, 168);
assert.equal(allergenNamesMatch("Pénicillines", "Pénicilline"), true, "synonyme connu");
assert.equal(allergenNamesMatch("Pénicilline", "Amoxicilline"), false, "molécules distinctes : jamais croisées");
assert.equal(motifsSmartClinicRows().length, 1062);
assert.ok(catalogueAnalysesExtras().length > 200, `extras labo: ${catalogueAnalysesExtras().length}`);
ok("catalogues : 168 allergènes, 1062 motifs SmartClinic, extras labo, match allergène strict");

async function call(method, pathAndQuery, body = {}) {
  const url = new URL(pathAndQuery, "http://localhost");
  const pathname = url.pathname.replace(/\/+$/, "") || "/";
  const route = routes.find((r) => r.method === method && pathname.match(r.pattern));
  assert.ok(route, `route introuvable ${method} ${pathname}`);
  const req = {
    method, path: pathname, url, body,
    params: pathname.match(route.pattern).slice(1).map(decodeURIComponent),
    authUserId: "usr-001",
  };
  const res = await route.handler(req);
  const text = await res.text();
  try { return { status: res.status, json: JSON.parse(text), text }; }
  catch { return { status: res.status, json: null, text }; }
}

const clin = await call("GET", "/api/v1/catalogues/clinique?type=Diagnostic&q=HTA");
assert.ok(clin.json.data.rows.length >= 1, JSON.stringify(clin.json).slice(0, 200));
assert.ok(clin.json.data.rows.some((r) => (r.synonymes ?? []).join(" ").toLowerCase().includes("hta")));
ok("API catalogue clinique : recherche par synonyme (HTA)");

const csv = await call("GET", "/api/v1/catalogues/allergenes?format=csv");
assert.equal(csv.status, 200);
// (Le BOM \uFEFF est généré par allergenCatalogCsv ; res.text() le retire à la lecture.)
assert.ok(csv.text.includes("Identifiant interne"));
assert.ok(csv.text.includes("ALG-0001"));
ok("API catalogue allergènes : export CSV filtré");

const aujourd = new Date().toISOString().slice(0, 10);
const cr = await call("GET", `/api/v1/agenda/creneaux?date=${aujourd}`);
assert.equal(cr.json.data.slot_minutes, 20);
assert.ok(Array.isArray(cr.json.data.creneaux));
assert.ok(Array.isArray(cr.json.data.plages_libres));
ok("API agenda/creneaux : créneaux générés + plages libres");

const depInvalide = await call("POST", "/api/v1/facturation/depenses", {
  libelle: "Test invalide", montant: 1000, date_depense: aujourd,
  allocations: [{ medecin_id: "med-001", montant: 400 }],
});
assert.equal(depInvalide.status, 400);
assert.match(depInvalide.json.details.allocations, /reste 600 DA/);
const depValide = await call("POST", "/api/v1/facturation/depenses", {
  libelle: "Test répartition", montant: 6000, date_depense: aujourd,
  allocations: [
    { medecin_id: "med-001", montant: 2000 },
    { medecin_id: "med-002", montant: 4000 },
  ],
});
assert.equal(depValide.status, 201, JSON.stringify(depValide.json).slice(0, 300));
const resumeApi = await call("GET", "/api/v1/facturation/resume");
const chargesM1 = resumeApi.json.data.par_medecin.find((r) => r.medecin_id === "med-001")?.charges_depense ?? 0;
assert.ok(chargesM1 >= 2000, `charges med-001 observées: ${chargesM1}`);
ok("API finances : dépense invalide rejetée (400+détail), dépense valide ventilée au résumé");

const freqApi = await call("GET", "/api/v1/medecins/med-001/frequences");
assert.ok(Array.isArray(freqApi.json.data.motifs));
assert.ok(Array.isArray(freqApi.json.data.diagnostics));
ok("API fréquences médecin");

// Recherche patients multi-termes : « prénom nom » (ordre inverse des champs séparés)
const { mockPatients } = await import("../src/data/mock/patients.js");
const cible = mockPatients.find((p) => !p.deleted_at && p.nom && p.prenom);
const rech = await call("GET", `/api/v1/patients?q=${encodeURIComponent(`${cible.prenom} ${cible.nom}`)}`);
assert.ok(
  (rech.json.data ?? []).some((p) => p.patient_id === cible.patient_id),
  `patient ${cible.prenom} ${cible.nom} introuvable via recherche inversée`,
);
ok("API patients : recherche multi-termes multi-champs");

// Catalogue d'analyses fusionné Doctor + SmartClinic
const cat = await call("GET", "/api/v1/bilans/catalogue-analyses");
assert.ok(cat.json.data.length > 400, `catalogue fusionné: ${cat.json.data.length} analyses`);
assert.ok(cat.json.data.some((a) => a.origine === "smartclinic"));
ok("API bilans : catalogue fusionné (Doctor prioritaire + extras SmartClinic)");

console.log(`\nRésultat : ${n} groupes de tests — tout passe.`);
