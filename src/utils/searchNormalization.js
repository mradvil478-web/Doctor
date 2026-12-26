// Portage JS de SmartClinic `lib/search-normalization.ts` (même règles, sans les types).
// Recherche uniquement : les identifiants persistants et valeurs stockées ne changent pas.
// Différence avec l'ancien `normaliser()` de src/mock/core.js : œ→oe, æ→ae, µ→u,
// ponctuation/espaces supprimés, et recherche multi-termes champ par champ
// (un terme ne peut pas « traverser » la frontière entre deux champs).

export function normalizeSearchTerm(value) {
  return String(value ?? "")
    .toLocaleLowerCase("fr")
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[µμ]/g, "u")
    .replace(/[\s\p{P}\p{S}]+/gu, "");
}

// Tous les termes de la requête doivent apparaître, chacun dans au moins un champ.
export function matchesSearchFields(query, fields) {
  const terms = String(query ?? "")
    .trim()
    .split(/\s+/)
    .map(normalizeSearchTerm)
    .filter(Boolean);
  if (!terms.length) return true;
  const values = (fields ?? []).filter((v) => !!v).map(normalizeSearchTerm);
  return terms.every((term) => values.some((value) => value.includes(term)));
}

// Classement des médicaments : marque exacte d'abord, préfixe, inclusion, puis le reste.
// Retourne null si aucun champ ne correspond (même règle multi-champs que ci-dessus).
export function medicineSearchScore(query, brand, fields) {
  if (!matchesSearchFields(query, [brand, ...(fields ?? [])])) return null;
  const q = normalizeSearchTerm(String(query ?? "").trim());
  const b = normalizeSearchTerm(brand);
  if (!q) return 0;
  if (b === q) return 0;
  if (b.startsWith(q)) return 1;
  if (b.includes(q)) return 2;
  const first = String(query ?? "").trim().split(/\s+/)[0];
  const term = normalizeSearchTerm(first);
  if (term && b === term) return 3;
  if (term && b.startsWith(term)) return 4;
  return 5;
}
