// Portage adapté de SmartClinic `lib/expenses.ts` sur la dépense Doctor.
// Le Doctor avait des dépenses seed en lecture seule (LISTES_GENERIQUES) sans
// aucune validation d'écriture. Règles SmartClinic reprises telles quelles :
// dinars ENTIERS (1 → 100 000 000), libellé ≤120, note ≤500, date valide et
// jamais dans le futur, répartition sur des médecins actifs et DISTINCTS dont
// la somme ÉGALE exactement le total, parts égales avec les dinars restants
// affectés aux premières lignes (jamais perdus).

export const EXPENSE_AMOUNT_MAX = 100_000_000;
export const EXPENSE_TITLE_MAX = 120;
export const EXPENSE_NOTE_MAX = 500;

// "12 000" / "12000" -> 12000 ; null si non entier / non sûr.
export function expenseAmount(value) {
  if (typeof value === "number") return Number.isSafeInteger(value) ? value : null;
  const text = String(value ?? "").trim();
  if (!/^(?:\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)$/.test(text)) return null;
  const amount = Number(text.replace(/[ \u00a0\u202f]/g, ""));
  return Number.isSafeInteger(amount) ? amount : null;
}

export function expenseDateValid(date) {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date.startsWith("0000-")) return false;
  const parsed = new Date(`${date}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

export const cleanExpenseTitle = (title) => String(title ?? "").trim().replace(/\s+/g, " ");

const validAmount = (amount) =>
  typeof amount === "number" && Number.isSafeInteger(amount) && amount > 0 && amount <= EXPENSE_AMOUNT_MAX;

// medecinIds: liste des médecins actifs autorisés dans la répartition.
// input: { libelle|title, date_depense|date, montant|amount, note, allocations:[{medecin_id|doctorId, montant|amount}] }
export function expenseErrors(input, medecinIds = [], today = new Date().toISOString().slice(0, 10)) {
  const errors = { rows: {} };
  if (!input || typeof input !== "object") {
    return { ...errors, allocations: "Renseignez une dépense et au moins un médecin." };
  }
  const title = input.libelle ?? input.title;
  const date = input.date_depense ?? input.date;
  const amount = typeof input.montant === "number" ? input.montant : expenseAmount(input.montant ?? input.amount);
  if (typeof title !== "string" || !cleanExpenseTitle(title)) {
    errors.title = "Saisissez le libellé de la dépense.";
  } else if (cleanExpenseTitle(title).length > EXPENSE_TITLE_MAX) {
    errors.title = `Le libellé ne doit pas dépasser ${EXPENSE_TITLE_MAX} caractères.`;
  }
  if (!expenseDateValid(date)) errors.date = "Saisissez une date valide.";
  else if (date > today) errors.date = "La date de la dépense ne peut pas être dans le futur.";
  if (!validAmount(amount)) {
    errors.amount = `Saisissez un montant entier de 1 à ${EXPENSE_AMOUNT_MAX.toLocaleString("fr-FR")} DA.`;
  }
  if (input.note !== undefined && input.note !== null
    && (typeof input.note !== "string" || input.note.trim().length > EXPENSE_NOTE_MAX)) {
    errors.note = `La note ne doit pas dépasser ${EXPENSE_NOTE_MAX} caractères.`;
  }
  const allocations = input.allocations;
  if (!Array.isArray(allocations) || allocations.length === 0) {
    errors.allocations = "Ajoutez au moins un médecin à la répartition.";
    return errors;
  }
  const active = new Set(medecinIds);
  const seen = new Set();
  let sum = 0;
  let validRows = true;
  allocations.forEach((row, index) => {
    const rowErrors = {};
    const medecinId = row?.medecin_id ?? row?.doctorId;
    const rowAmount = typeof (row?.montant ?? row?.amount) === "number"
      ? (row.montant ?? row.amount) : expenseAmount(row?.montant ?? row?.amount);
    if (!row || typeof row !== "object") {
      errors.rows[index] = { doctorId: "Sélectionnez un médecin actif du cabinet.", amount: "Saisissez un montant entier supérieur à zéro." };
      validRows = false;
      return;
    }
    if (!medecinId) rowErrors.doctorId = "Sélectionnez un médecin.";
    else if (active.size && !active.has(medecinId)) rowErrors.doctorId = "Sélectionnez un médecin actif du cabinet.";
    else if (seen.has(medecinId)) rowErrors.doctorId = "Ce médecin est déjà sélectionné.";
    if (medecinId) seen.add(medecinId);
    if (!validAmount(rowAmount)) rowErrors.amount = "Saisissez un montant entier supérieur à zéro, dans la limite de 100 000 000 DA.";
    if (Object.keys(rowErrors).length) { errors.rows[index] = rowErrors; validRows = false; }
    if (validAmount(rowAmount)) sum += rowAmount;
  });
  if (validRows && validAmount(amount)) {
    if (sum < amount) errors.allocations = `Il reste ${amount - sum} DA à répartir.`;
    if (sum > amount) errors.allocations = `La répartition dépasse le total de ${sum - amount} DA.`;
  }
  return errors;
}

export function expenseValid(errors) {
  return !errors.title && !errors.date && !errors.amount && !errors.note
    && !errors.allocations && Object.keys(errors.rows ?? {}).length === 0;
}

// Parts égales en dinars entiers ; les dinars restants vont aux premières lignes.
export function equalExpenseShares(total, count) {
  const amount = typeof total === "number" ? total : expenseAmount(total);
  if (!validAmount(amount) || !Number.isInteger(count) || count <= 0 || count > amount) return null;
  const base = Math.floor(amount / count);
  const remainder = amount - base * count;
  return Array.from({ length: count }, (_, i) => base + (i < remainder ? 1 : 0));
}

// Normalise une répartition validée vers le format API Doctor.
export function normalizeAllocations(input) {
  return (input?.allocations ?? []).map((row) => ({
    medecin_id: row.medecin_id ?? row.doctorId,
    montant: typeof (row.montant ?? row.amount) === "number"
      ? (row.montant ?? row.amount) : expenseAmount(row.montant ?? row.amount),
  }));
}
