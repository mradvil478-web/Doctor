// Portage adapté de SmartClinic lib/frequent-reasons.ts + frequent-diagnoses.ts
// sur les consultations Doctor ({medecin_id, motif (texte), diagnostic (texte), statut}).
//
// Le Doctor affichait des `nombre_utilisations` fabriqués dans referentiels.js.
// Ici les fréquences sont comptées depuis les vraies consultations du médecin :
// une consultation compte UNE fois par motif/diagnostic, et seules les
// consultations terminées comptent (les brouillons restent hors statistiques).
// Les libellés ne sont jamais rapprochés par synonymes supposés : comparaison
// exacte hors casse/espaces (NFC), comme chez SmartClinic.

export const frequentKey = (value) =>
  String(value ?? "").normalize("NFC").trim().replace(/\s+/g, " ").toLocaleLowerCase("fr");

const isFinished = (consultation) => {
  const statut = String(consultation?.statut ?? "").toLowerCase();
  return ["terminee", "terminé", "verrouilee", "cloturee", "clôturée", "signee", "signée"].includes(statut)
    || /termin|verrouill|clotur|sign/.test(statut);
};

function rank(counts, total, limit) {
  return [...counts.values()]
    .map((row) => ({ ...row, share: total ? row.count / total : 0 }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "fr"))
    .slice(0, limit);
}

// Motifs fréquents d'un médecin depuis ses consultations terminées.
export function frequentReasons(doctorId, consultations = [], limit = 10) {
  if (!doctorId) return [];
  const finished = (consultations ?? []).filter(
    (c) => c.medecin_id === doctorId && isFinished(c) && (c.motif ?? "").trim(),
  );
  const rows = new Map();
  for (const c of finished) {
    const name = String(c.motif).trim().replace(/\s+/g, " ");
    const key = frequentKey(name);
    const row = rows.get(key) ?? { name, count: 0 };
    row.count += 1;
    rows.set(key, row);
  }
  return rank(rows, finished.length, limit);
}

// Diagnostics fréquents d'un médecin (Doctor : champ texte `diagnostic`).
export function frequentDiagnoses(doctorId, consultations = [], limit = 10) {
  if (!doctorId) return [];
  const finished = (consultations ?? []).filter(
    (c) => c.medecin_id === doctorId && isFinished(c) && (c.diagnostic ?? "").trim(),
  );
  const rows = new Map();
  for (const c of finished) {
    const name = String(c.diagnostic).trim().replace(/\s+/g, " ");
    const key = frequentKey(name);
    const row = rows.get(key) ?? { name, count: 0 };
    row.count += 1;
    rows.set(key, row);
  }
  return rank(rows, finished.length, limit);
}
