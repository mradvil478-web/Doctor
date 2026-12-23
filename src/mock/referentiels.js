import { mockSpecialites } from "../data/mock/specialites.js";

const LIBELLES_MOTIFS = [
  "Douleur abdominale",
  "Fièvre",
  "Toux persistante",
  "Céphalées",
  "Contrôle tension artérielle",
  "Renouvellement d'ordonnance",
  "Douleur thoracique",
  "Essoufflement",
  "Fatigue générale",
  "Vertiges",
  "Douleur lombaire",
  "Éruption cutanée",
  "Mal de gorge",
  "Suivi diabète",
  "Consultation de routine",
  "Douleur articulaire",
  "Nausées / vomissements",
  "Certificat médical",
  "Vaccination",
  "Perte de poids inexpliquée",
];

export const listerMotifs = () =>
  LIBELLES_MOTIFS.map((item, index) => {
    return {
      motif_id: `mot-${String(index + 1).padStart(3, "0")}`,
      libelle: item,
      specialite_id: mockSpecialites[0]?.specialite_id ?? "spec-001",
      section_specialite: null,
      medecin_id: null,
      est_systeme: true,
      actif: true,
      ordre_affichage: index + 1,
      nombre_utilisations: 5 + ((index * 7) % 40),
      date_creation: "2024-09-01T08:00:00+01:00",
      deleted_at: null,
    };
  });

export const DIAGNOSTICS_CIM10 = [
  {
    code_cim10: "I10",
    libelle_court: "Hypertension essentielle (primitive)",
    est_mdo: false,
    chapitre_code: "IX",
  },
  {
    code_cim10: "E11",
    libelle_court: "Diabète sucré de type 2",
    est_mdo: false,
    chapitre_code: "IV",
  },
  {
    code_cim10: "J06.9",
    libelle_court: "Infection aiguë des voies respiratoires",
    est_mdo: false,
    chapitre_code: "X",
  },
  {
    code_cim10: "J20.9",
    libelle_court: "Bronchite aiguë, sans précision",
    est_mdo: false,
    chapitre_code: "X",
  },
  {
    code_cim10: "J45.9",
    libelle_court: "Asthme, sans précision",
    est_mdo: false,
    chapitre_code: "X",
  },
  {
    code_cim10: "K29",
    libelle_court: "Gastrite et duodénite",
    est_mdo: false,
    chapitre_code: "XI",
  },
  {
    code_cim10: "K21",
    libelle_court: "Reflux gastro-œsophagien",
    est_mdo: false,
    chapitre_code: "XI",
  },
  {
    code_cim10: "K80",
    libelle_court: "Lithiase biliaire",
    est_mdo: false,
    chapitre_code: "XI",
  },
  {
    code_cim10: "M54.5",
    libelle_court: "Lombalgie basse",
    est_mdo: false,
    chapitre_code: "XIII",
  },
  {
    code_cim10: "M54.4",
    libelle_court: "Lombo-sciatique",
    est_mdo: false,
    chapitre_code: "XIII",
  },
  {
    code_cim10: "R51",
    libelle_court: "Céphalée",
    est_mdo: false,
    chapitre_code: "XVIII",
  },
  {
    code_cim10: "R10",
    libelle_court: "Douleur abdominale et pelvienne",
    est_mdo: false,
    chapitre_code: "XVIII",
  },
  {
    code_cim10: "R05",
    libelle_court: "Toux",
    est_mdo: false,
    chapitre_code: "XVIII",
  },
  {
    code_cim10: "J02",
    libelle_court: "Pharyngite aiguë",
    est_mdo: false,
    chapitre_code: "X",
  },
  {
    code_cim10: "A09",
    libelle_court: "Gastro-entérite et colite d’origine infectieuse",
    est_mdo: false,
    chapitre_code: "I",
  },
  {
    code_cim10: "A01",
    libelle_court: "Fièvres typhoïdes et paratyphoïdes",
    est_mdo: true,
    chapitre_code: "I",
  },
  {
    code_cim10: "A00",
    libelle_court: "Choléra",
    est_mdo: true,
    chapitre_code: "I",
  },
  {
    code_cim10: "A37",
    libelle_court: "Coqueluche",
    est_mdo: true,
    chapitre_code: "I",
  },
  {
    code_cim10: "A80",
    libelle_court: "Polomyélite aiguë",
    est_mdo: true,
    chapitre_code: "I",
  },
  {
    code_cim10: "B54",
    libelle_court: "Paludisme, sans précision",
    est_mdo: true,
    chapitre_code: "I",
  },
];

export const toDiagnosticsApi = (valeur = DIAGNOSTICS_CIM10) =>
  valeur.map((item, index) => ({
    cim10_id: `cim-${String(index + 1).padStart(3, "0")}`,
    ...item,
  }));
