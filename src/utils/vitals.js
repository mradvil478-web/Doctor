// Portage adapté de SmartClinic `lib/vitals.ts` sur les noms de champs du Doctor
// (constantes API : temperature_c, fc_bpm, fr_rpm, pas_mmhg/pad_mmhg, spo2_pct,
// glycemie_g_l, poids_kg, taille_cm).
//
// Références ADULTES de démonstration, non validées cliniquement (même avertissement
// que SmartClinic). L'interprétation n'est produite que si l'appelant a vérifié que
// la mesure concerne un adulte ; aucune plage pédiatrique n'est déduite ici.

export const VITAL_LEVELS = ["normal", "warning", "danger", "none"];

// Bandes SmartClinic inchangées (low..high = normal, watchLow..watchHigh = vigilance).
const BANDS = {
  fc_bpm: { low: 60, high: 100, watchLow: 50, watchHigh: 120, range: "60–100 bpm", label: "Pouls" },
  temperature_c: { low: 36, high: 37.5, watchLow: 35, watchHigh: 38.4, range: "36,0–37,5 °C", label: "Température" },
  spo2_pct: { low: 95, high: 100, watchLow: 90, watchHigh: 100, range: "95–100 %", label: "SpO₂" },
  fr_rpm: { low: 12, high: 20, watchLow: 9, watchHigh: 24, range: "12–20 /min", label: "Fréquence respiratoire" },
  glycemie_g_l: { low: 0.7, high: 1.1, watchLow: 0.6, watchHigh: 1.4, range: "0,70–1,10 g/L", label: "Glycémie" },
};

const PRESSURE = {
  pas_mmhg: { low: 90, high: 139, watchLow: 85, watchHigh: 159, range: "90–139", label: "Pression systolique" },
  pad_mmhg: { low: 60, high: 89, watchLow: 55, watchHigh: 99, range: "60–89", label: "Pression diastolique" },
};

export const BMI_BAND = {
  low: 18.5, high: 24.9, watchLow: 17, watchHigh: 29.9,
  range: "18,5–24,9 kg/m²", label: "IMC",
};

export const VITAL_KEYS = [
  "temperature_c", "fc_bpm", "fr_rpm", "pas_mmhg", "pad_mmhg",
  "spo2_pct", "glycemie_g_l", "poids_kg", "taille_cm",
];

// "37,2" est ce que tape un clavier français ; null si absent/non numérique.
export function numberOf(raw) {
  if (raw == null) return null;
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
  const text = String(raw).trim().replace(",", ".");
  if (!text) return null;
  const value = Number(text);
  return Number.isFinite(value) ? value : null;
}

function judge(value, band) {
  if (value < band.watchLow || value > band.watchHigh) {
    return { level: "danger", word: value < band.watchLow ? "faible" : "élevée" };
  }
  if (value < band.low) return { level: "warning", word: "faible" };
  if (value > band.high) return { level: "warning", word: "élevée" };
  return { level: "normal", word: "" };
}

const worse = (a, b) => {
  const rank = { none: 0, normal: 1, warning: 2, danger: 3 };
  return rank[b] > rank[a] ? b : a;
};

// IMC = poids(kg) / taille(m)². null si une mesure manque ou est invalide.
export function computeImc(poidsKg, tailleCm) {
  const p = numberOf(poidsKg);
  const t = numberOf(tailleCm);
  if (p == null || t == null || t <= 0) return null;
  return Math.round((p / (t / 100) ** 2) * 10) / 10;
}

// Interprétation d'un jeu de constantes (forme API Doctor).
// adultReference=false → niveaux "none" (aucune interprétation, ≠ normal).
export function interpretConstantes(constantes = {}, adultReference = false) {
  const readings = {};
  const bandFor = { ...BANDS, ...PRESSURE };
  for (const [key, band] of Object.entries(bandFor)) {
    const value = numberOf(constantes[key]);
    if (value == null || !adultReference) {
      readings[key] = { level: "none", word: "", range: band.range, label: band.label, value };
    } else {
      readings[key] = { ...judge(value, band), range: band.range, label: band.label, value };
    }
  }
  const imc = computeImc(constantes.poids_kg, constantes.taille_cm);
  readings.imc = (imc == null || !adultReference)
    ? { level: "none", word: "", range: BMI_BAND.range, label: "IMC", value: imc }
    : { ...judge(imc, BMI_BAND), range: BMI_BAND.range, label: "IMC", value: imc };

  const out = Object.keys(readings).filter(
    (key) => readings[key].level === "warning" || readings[key].level === "danger",
  );
  return {
    readings,
    out,
    imc,
    referenceAvailable: !!adultReference,
    worst: out.reduce((level, key) => worse(level, readings[key].level), "none"),
  };
}

// Validation de saisie (règles SmartClinic : TA « 120/80 », douleur 0–10, nombres > 0).
// Doctor n'a pas de champ douleur dans les constantes API : pas de règle douleur ici.
export function validateConstantes(constantes = {}) {
  const has = (key) => constantes[key] != null && String(constantes[key]).trim() !== "";
  const pas = numberOf(constantes.pas_mmhg);
  const pad = numberOf(constantes.pad_mmhg);
  if (has("pas_mmhg") && (pas == null || pas <= 0)) {
    return "La pression systolique doit être un nombre positif (mmHg).";
  }
  if (has("pad_mmhg") && (pad == null || pad <= 0)) {
    return "La pression diastolique doit être un nombre positif (mmHg).";
  }
  if (pas != null && pad != null && pad >= pas) {
    return "La pression diastolique doit être inférieure à la systolique.";
  }
  for (const key of ["temperature_c", "fc_bpm", "fr_rpm", "spo2_pct", "glycemie_g_l", "poids_kg", "taille_cm"]) {
    if (has(key) && (numberOf(constantes[key]) == null || numberOf(constantes[key]) <= 0)) {
      return "Les constantes renseignées doivent être des nombres positifs.";
    }
  }
  if (!VITAL_KEYS.some(has)) return "Saisissez au moins une mesure valide.";
  return null;
}
