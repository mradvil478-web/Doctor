import { getAgeEnAnnees } from "../../utils/age.js";

export function filtrerAutorises(valeur, getCle, autorises) {
  if (autorises.length === 0) {
    return valeur;
  }
  const ensemble = new Set(autorises);
  return valeur.filter((item) => ensemble.has(getCle(item)));
}

export function normaliserLibelle(texte) {
  return texte
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export const CONSTANTES_VIDES = {
  taSystolique: "",
  taDiastolique: "",
  pouls: "",
  frequenceRespiratoire: "",
  temperature: "",
  spo2: "",
  glycemie: "",
  poids: "",
  taille: "",
};

export function evaluerConstantes(valeur, patientId, consultationId) {
  const lireNombre = (texte) => {
    const texte2 = parseFloat(texte.trim());
    return Number.isFinite(texte2) ? texte2 : undefined;
  };
  const consultation = {
    patient_id: patientId,
  };
  if (consultationId) {
    consultation.consultation_id = consultationId;
  }
  const nombre = lireNombre(valeur.taSystolique);
  const nombre2 = lireNombre(valeur.taDiastolique);
  const nombre3 = lireNombre(valeur.pouls);
  const nombre4 = lireNombre(valeur.frequenceRespiratoire);
  const nombre5 = lireNombre(valeur.temperature);
  const nombre6 = lireNombre(valeur.spo2);
  const nombre7 = lireNombre(valeur.glycemie);
  const nombre8 = lireNombre(valeur.poids);
  const nombre9 = lireNombre(valeur.taille);
  if (nombre != null) {
    consultation.pas_mmhg = nombre;
  }
  if (nombre2 != null) {
    consultation.pad_mmhg = nombre2;
  }
  if (nombre3 != null) {
    consultation.fc_bpm = nombre3;
  }
  if (nombre4 != null) {
    consultation.fr_rpm = nombre4;
  }
  if (nombre5 != null) {
    consultation.temperature_c = nombre5;
  }
  if (nombre6 != null) {
    consultation.spo2_pct = nombre6;
  }
  if (nombre7 != null) {
    consultation.glycemie_g_l = nombre7;
  }
  if (nombre8 != null) {
    consultation.poids_kg = nombre8;
  }
  if (nombre9 != null) {
    consultation.taille_cm = nombre9;
  }
  return [
    "pas_mmhg",
    "pad_mmhg",
    "fc_bpm",
    "fr_rpm",
    "temperature_c",
    "spo2_pct",
    "glycemie_g_l",
    "poids_kg",
    "taille_cm",
  ].some((item) => consultation[item] != null)
    ? consultation
    : null;
}

export const UNITES_DUREE = [
  {
    value: "boite",
    label: "BOÎTE",
  },
  {
    value: "jours",
    label: "JOURS",
  },
  {
    value: "mois",
    label: "MOIS",
  },
];

// Repli si aucun motif de spécialité n'est chargé : les motifs communs
// à toutes les spécialités (mêmes libellés que le catalogue mock).
export const MOTIFS_PAR_DEFAUT = [
  "Consultation de routine",
  "Bilan de santé annuel",
  "Renouvellement d'ordonnance",
  "Certificat médical",
  "Vaccination",
  "Demande d'avis médical",
  "Orientation vers un spécialiste",
  "Interprétation de résultats d'analyses",
  "Perte de poids inexpliquée",
  "Sueurs nocturnes",
  "Fatigue persistante",
];

export const TYPES_ORDONNANCE = {
  standard: {
    label: "Ordonnance standard",
    color: "#15803d",
    bg: "#f0fdf4",
    border: "#bbf7d0",
  },
  reglemente: {
    label: "Ordonnance réglementée",
    color: "#b45309",
    bg: "#fffbeb",
    border: "#fde68a",
    hint: "Ordonnance sécurisée obligatoire",
  },
  psychotrope: {
    label: "Ordonnance psychotrope",
    color: "#7c3aed",
    bg: "#f5f3ff",
    border: "#ddd6fe",
    hint: "3 souches recommandées — choix manuel",
  },
};

let catalogueMedicaments = [];

export function setCatalogueMedicaments(valeur) {
  catalogueMedicaments = valeur;
  return valeur;
}

export let indexMedicaments = {};

export function setIndexMedicaments(valeur) {
  indexMedicaments = valeur;
  return valeur;
}

export function getLibelleMedicament(medicament) {
  return (
    [medicament.nom_marque || medicament.dci, medicament.dosage]
      .filter(Boolean)
      .join(" ")
      .trim() || medicament.dci
  );
}

export function getClassification(name) {
  return (
    catalogueMedicaments.find(
      (catalogueMedicament) => catalogueMedicament.name === name,
    )?.classification ?? "standard"
  );
}

export function toUniteDuree(valeur) {
  return valeur === "jours" ||
    valeur === "semaines" ||
    valeur === "mois" ||
    valeur === "annees"
    ? valeur
    : "jours";
}

export function toUniteQuantiteApi(valeur) {
  return (
    {
      boîte: "boite",
      flacon: "flacon",
      tube: "tube",
      sachet: "sachet",
      ampoule: "ampoule",
      patch: "patch",
      spray: "autre",
      stylo: "autre",
    }[valeur] ?? "autre"
  );
}

export function fromUniteQuantiteApi(valeur) {
  return (
    {
      boite: "boîte",
      flacon: "flacon",
      tube: "tube",
      sachet: "sachet",
      ampoule: "ampoule",
      patch: "patch",
    }[valeur] ?? "boîte"
  );
}

export function getTypeOrdonnance(valeur) {
  let valeur2 = "standard";
  for (const item of valeur) {
    const classification = getClassification(item);
    if (classification === "psychotrope") {
      return "psychotrope";
    }
    if (classification === "reglemente") {
      valeur2 = "reglemente";
    }
  }
  return valeur2;
}

export const MODELES_ORDONNANCE = [
  {
    id: "omod-bronchite",
    name: "Bronchite / infection respiratoire",
    createdAt: new Date("2024-01-01"),
    lignes: [
      {
        designation: "Amoxicilline 500 mg — gélule",
        duree: "7",
        uniteDuree: "jours",
        posologie: "1 Gél matin, midi et soir",
        quantite: 1,
        uniteQuantite: "boîte",
      },
      {
        designation: "Paracétamol 1 g — comprimé",
        duree: "",
        uniteDuree: "jours",
        posologie: "1 Cp toutes les 6h si douleur/fièvre",
        quantite: 1,
        uniteQuantite: "boîte",
      },
    ],
  },
  {
    id: "omod-douleur",
    name: "Douleur aiguë (AINS)",
    createdAt: new Date("2024-01-01"),
    lignes: [
      {
        designation: "Ibuprofène 400 mg — comprimé",
        duree: "5",
        uniteDuree: "jours",
        posologie: "1 Cp matin, midi et soir après repas",
        quantite: 1,
        uniteQuantite: "boîte",
      },
      {
        designation: "Oméprazole 20 mg — gélule",
        duree: "5",
        uniteDuree: "jours",
        posologie: "1 Gél le matin à jeun",
        quantite: 1,
        uniteQuantite: "boîte",
      },
    ],
  },
  {
    id: "omod-hta",
    name: "HTA — renouvellement trimestriel",
    createdAt: new Date("2024-01-01"),
    lignes: [
      {
        designation: "Amlodipine 5 mg — comprimé",
        duree: "3",
        uniteDuree: "mois",
        posologie: "1 Cp le matin",
        quantite: 1,
        uniteQuantite: "boîte",
      },
      {
        designation: "Ramipril 5 mg — gélule",
        duree: "3",
        uniteDuree: "mois",
        posologie: "1 Gél le matin",
        quantite: 1,
        uniteQuantite: "boîte",
      },
    ],
  },
  {
    id: "omod-allergie",
    name: "Allergie saisonnière",
    createdAt: new Date("2024-01-01"),
    lignes: [
      {
        designation: "Cétirizine 10 mg — comprimé",
        duree: "",
        uniteDuree: "jours",
        posologie: "1 Cp le soir",
        quantite: 1,
        uniteQuantite: "boîte",
      },
    ],
  },
];

export function estMineur(texte) {
  return getAgeEnAnnees(texte) < 18;
}

export function formatDateCourte(date) {
  return date.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function retirerParentheses(texte) {
  return texte.replace(/\s*\(.*?\)\s*/g, "").trim();
}

function formatNomMedecin(valeur) {
  return (
    `${valeur.medecin_titre ? `${valeur.medecin_titre} ` : ""}${valeur.medecin_prenom} ${valeur.medecin_nom}`.trim() ||
    "Médecin"
  );
}

export function consultationToHistorique(consultation) {
  const items = [
    consultation.motif_libelle ?? "",
    consultation.diagnostic_libelle ?? "",
    consultation.examen_clinique ?? "",
  ];
  return {
    id: consultation.consultation_id,
    date: new Date(consultation.date_consultation),
    items,
    medecinNom: formatNomMedecin(consultation),
    note: consultation.diagnostic_libelle ?? consultation.motif_libelle ?? "",
    motifId: consultation.motif_libelle ? consultation.motif_id : null,
    diagnosticId: consultation.diagnostic_libelle
      ? (consultation.diagnostic_id ?? consultation.cim10_id ?? null)
      : null,
  };
}

export const borderStyle = (valeur) =>
  valeur
    ? {
        border: `1px solid ${valeur}`,
      }
    : {};

export const strongBorderStyle = (valeur) =>
  valeur
    ? {
        border: `2px solid ${valeur}`,
      }
    : {};

export const getInputStyle = (valeur = false) => ({
  width: "100%",
  height: "var(--btn-h-md)",
  padding: "0 var(--spacing-3)",
  borderRadius: "var(--radius-md)",
  border: "1px solid var(--color-border)",
  background: valeur ? "var(--color-surface)" : "var(--color-white)",
  color: "var(--color-text)",
  fontSize: "var(--text-md)",
  fontWeight: 500,
  boxSizing: "border-box",
  fontFamily: "inherit",
  opacity: valeur ? 0.7 : 1,
  cursor: valeur ? "not-allowed" : "text",
  outline: "none",
});

export const getTextareaStyle = (valeur = false) => ({
  width: "100%",
  padding: "var(--spacing-2) var(--spacing-3)",
  borderRadius: "var(--radius-md)",
  border: "1px solid var(--color-border)",
  background: valeur ? "var(--color-surface)" : "var(--color-white)",
  color: "var(--color-text)",
  fontSize: "var(--text-md)",
  lineHeight: "var(--leading-normal, 1.5)",
  boxSizing: "border-box",
  fontFamily: "inherit",
  resize: "vertical",
  opacity: valeur ? 0.7 : 1,
  cursor: valeur ? "not-allowed" : "text",
  outline: "none",
});

export const CONSULTATION_BREAKPOINT = 720;

export const CHAMPS_CONSTANTES = [
  {
    key: "taSystolique",
    label: "TA sys.",
    placeholder: "120",
    type: "number",
  },
  {
    key: "taDiastolique",
    label: "TA dia.",
    placeholder: "80",
    type: "number",
  },
  {
    key: "pouls",
    label: "Pouls",
    placeholder: "72",
    type: "number",
  },
  {
    key: "frequenceRespiratoire",
    label: "FR /min",
    placeholder: "16",
    type: "number",
  },
  {
    key: "temperature",
    label: "Temp.",
    placeholder: "37.0",
    type: "number",
    step: "0.1",
  },
  {
    key: "spo2",
    label: "SpO2",
    placeholder: "98",
    type: "number",
  },
  {
    key: "glycemie",
    label: "Gly g/L",
    placeholder: "1.0",
    type: "number",
    step: "0.01",
  },
  {
    key: "poids",
    label: "Poids",
    placeholder: "kg",
    type: "number",
    step: "0.1",
  },
  {
    key: "taille",
    label: "Taille",
    placeholder: "cm",
    type: "number",
  },
];
