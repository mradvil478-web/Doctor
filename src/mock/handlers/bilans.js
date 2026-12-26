import { mockBilans } from "../../data/mock/examens.js";
import { catalogueAnalyses } from "../../data/mock/specialites.js";
import { mockMedecins } from "../../data/mock/utilisateurs.js";
import { consultations, rattacherVisite } from "../consultationsDb.js";
import {
  ALIAS_STATUT_BILAN,
  clone,
  decalerDateHeure,
  fail,
  ok,
} from "../core.js";
import { catalogueAnalysesExtras } from "../smartclinicCatalogs.js";
import { db, findMedecinByUtilisateur, utilisateurCourantId } from "../db.js";
import { del, get, patch, post } from "../router.js";

const ANALYSES_QUALITATIVES = [
  {
    code_analyse: "BHCG_U",
    nom_analyse: "Test de grossesse urinaire (β-HCG qualitatif)",
  },
  {
    code_analyse: "VIH",
    nom_analyse: "Sérologie VIH (dépistage)",
  },
  {
    code_analyse: "AG_HBS",
    nom_analyse: "Antigène HBs (hépatite B)",
  },
  {
    code_analyse: "ANTI_VHC",
    nom_analyse: "Anticorps anti-VHC (hépatite C)",
  },
  {
    code_analyse: "VDRL",
    nom_analyse: "VDRL (syphilis)",
  },
  {
    code_analyse: "TPHA",
    nom_analyse: "TPHA (syphilis)",
  },
  {
    code_analyse: "TDR_PALU",
    nom_analyse: "TDR Paludisme",
  },
  {
    code_analyse: "HPYLORI_AG",
    nom_analyse: "Antigène Helicobacter pylori (selles)",
  },
  {
    code_analyse: "STREP_A",
    nom_analyse: "TDR Streptocoque A (angine)",
  },
];

const codesQualitatifs = new Set(
  ANALYSES_QUALITATIVES.map((item) => item.code_analyse),
);

const catalogueParCode = new Map(
  catalogueAnalyses.map((catalogueAnalyse) => [
    catalogueAnalyse.code_analyse,
    catalogueAnalyse,
  ]),
);

const estQualitative = (valeur) => {
  const valeur2 = String(valeur ?? "").toUpperCase();
  return (
    codesQualitatifs.has(valeur2) ||
    catalogueParCode.get(valeur2)?.type_resultat === "qualitatif"
  );
};

const PLAGES_REFERENCE = [
  {
    code_analyse: "CREAT",
    nom_analyse: "Créatinine",
    unite: "mg/L",
    valeur_min: 3,
    valeur_max: 7,
    sexe: "tous",
    age_min: 0,
    age_max: 11,
  },
  {
    code_analyse: "CREAT",
    nom_analyse: "Créatinine",
    unite: "mg/L",
    valeur_min: 5,
    valeur_max: 10,
    sexe: "tous",
    age_min: 12,
    age_max: 17,
  },
  {
    code_analyse: "CREAT",
    nom_analyse: "Créatinine",
    unite: "mg/L",
    valeur_min: 7,
    valeur_max: 13,
    sexe: "M",
    age_min: 18,
    age_max: 64,
  },
  {
    code_analyse: "CREAT",
    nom_analyse: "Créatinine",
    unite: "mg/L",
    valeur_min: 6,
    valeur_max: 11,
    sexe: "F",
    age_min: 18,
    age_max: 64,
  },
  {
    code_analyse: "CREAT",
    nom_analyse: "Créatinine",
    unite: "mg/L",
    valeur_min: 7,
    valeur_max: 12,
    sexe: "M",
    age_min: 65,
    age_max: 120,
  },
  {
    code_analyse: "CREAT",
    nom_analyse: "Créatinine",
    unite: "mg/L",
    valeur_min: 6,
    valeur_max: 10,
    sexe: "F",
    age_min: 65,
    age_max: 120,
  },
  {
    code_analyse: "UREE",
    nom_analyse: "Urée",
    unite: "g/L",
    valeur_min: 0.1,
    valeur_max: 0.4,
    sexe: "tous",
    age_min: 0,
    age_max: 17,
  },
  {
    code_analyse: "UREE",
    nom_analyse: "Urée",
    unite: "g/L",
    valeur_min: 0.15,
    valeur_max: 0.45,
    sexe: "tous",
    age_min: 18,
    age_max: 120,
  },
  {
    code_analyse: "GLYC",
    nom_analyse: "Glycémie à jeun",
    unite: "g/L",
    valeur_min: 0.6,
    valeur_max: 1,
    sexe: "tous",
    age_min: 0,
    age_max: 17,
  },
  {
    code_analyse: "GLYC",
    nom_analyse: "Glycémie à jeun",
    unite: "g/L",
    valeur_min: 0.7,
    valeur_max: 1.1,
    sexe: "tous",
    age_min: 18,
    age_max: 120,
  },
  {
    code_analyse: "GLYCE",
    nom_analyse: "Glycémie à jeun",
    unite: "g/L",
    valeur_min: 0.7,
    valeur_max: 1.1,
    sexe: "tous",
    age_min: 0,
    age_max: 120,
  },
  {
    code_analyse: "HBA1C",
    nom_analyse: "Hémoglobine glyquée (HbA1c)",
    unite: "%",
    valeur_min: 4,
    valeur_max: 5.6,
    sexe: "tous",
    age_min: 0,
    age_max: 120,
  },
  {
    code_analyse: "CHOL",
    nom_analyse: "Cholestérol total",
    unite: "g/L",
    valeur_min: null,
    valeur_max: 1.7,
    sexe: "tous",
    age_min: 0,
    age_max: 17,
  },
  {
    code_analyse: "CHOL",
    nom_analyse: "Cholestérol total",
    unite: "g/L",
    valeur_min: null,
    valeur_max: 2,
    sexe: "tous",
    age_min: 18,
    age_max: 120,
  },
  {
    code_analyse: "TRIG",
    nom_analyse: "Triglycérides",
    unite: "g/L",
    valeur_min: null,
    valeur_max: 1,
    sexe: "tous",
    age_min: 0,
    age_max: 17,
  },
  {
    code_analyse: "TRIG",
    nom_analyse: "Triglycérides",
    unite: "g/L",
    valeur_min: null,
    valeur_max: 1.5,
    sexe: "tous",
    age_min: 18,
    age_max: 120,
  },
  {
    code_analyse: "LDL",
    nom_analyse: "Cholestérol LDL",
    unite: "g/L",
    valeur_min: null,
    valeur_max: 1.6,
    sexe: "tous",
    age_min: 0,
    age_max: 120,
  },
  {
    code_analyse: "HDL",
    nom_analyse: "Cholestérol HDL",
    unite: "g/L",
    valeur_min: 0.4,
    valeur_max: null,
    sexe: "M",
    age_min: 0,
    age_max: 120,
  },
  {
    code_analyse: "HDL",
    nom_analyse: "Cholestérol HDL",
    unite: "g/L",
    valeur_min: 0.5,
    valeur_max: null,
    sexe: "F",
    age_min: 0,
    age_max: 120,
  },
  {
    code_analyse: "CRP",
    nom_analyse: "CRP (Protéine C-réactive)",
    unite: "mg/L",
    valeur_min: null,
    valeur_max: 5,
    sexe: "tous",
    age_min: 0,
    age_max: 120,
  },
  {
    code_analyse: "TSH",
    nom_analyse: "TSH",
    unite: "mUI/L",
    valeur_min: 0.7,
    valeur_max: 5.3,
    sexe: "tous",
    age_min: 0,
    age_max: 17,
  },
  {
    code_analyse: "TSH",
    nom_analyse: "TSH",
    unite: "mUI/L",
    valeur_min: 0.4,
    valeur_max: 4.2,
    sexe: "tous",
    age_min: 18,
    age_max: 64,
  },
  {
    code_analyse: "TSH",
    nom_analyse: "TSH",
    unite: "mUI/L",
    valeur_min: 0.4,
    valeur_max: 5,
    sexe: "tous",
    age_min: 65,
    age_max: 120,
  },
  {
    code_analyse: "FERRITINE",
    nom_analyse: "Ferritine",
    unite: "µg/L",
    valeur_min: 7,
    valeur_max: 140,
    sexe: "tous",
    age_min: 0,
    age_max: 17,
  },
  {
    code_analyse: "FERRITINE",
    nom_analyse: "Ferritine",
    unite: "µg/L",
    valeur_min: 30,
    valeur_max: 300,
    sexe: "M",
    age_min: 18,
    age_max: 120,
  },
  {
    code_analyse: "FERRITINE",
    nom_analyse: "Ferritine",
    unite: "µg/L",
    valeur_min: 15,
    valeur_max: 150,
    sexe: "F",
    age_min: 18,
    age_max: 120,
  },
  {
    code_analyse: "VIT_D",
    nom_analyse: "Vitamine D (25-OH)",
    unite: "ng/mL",
    valeur_min: 30,
    valeur_max: 100,
    sexe: "tous",
    age_min: 0,
    age_max: 120,
  },
  {
    code_analyse: "BILI_T",
    nom_analyse: "Bilirubine totale",
    unite: "mg/L",
    valeur_min: 2,
    valeur_max: 10,
    sexe: "tous",
    age_min: 0,
    age_max: 120,
  },
  {
    code_analyse: "EOS",
    nom_analyse: "Éosinophiles",
    unite: "G/L",
    valeur_min: 0.02,
    valeur_max: 0.5,
    sexe: "tous",
    age_min: 0,
    age_max: 120,
  },
  {
    code_analyse: "ASAT",
    nom_analyse: "ASAT (TGO)",
    unite: "UI/L",
    valeur_min: null,
    valeur_max: 40,
    sexe: "M",
    age_min: 0,
    age_max: 120,
  },
  {
    code_analyse: "ASAT",
    nom_analyse: "ASAT (TGO)",
    unite: "UI/L",
    valeur_min: null,
    valeur_max: 35,
    sexe: "F",
    age_min: 0,
    age_max: 120,
  },
  {
    code_analyse: "ALAT",
    nom_analyse: "ALAT (TGP)",
    unite: "UI/L",
    valeur_min: null,
    valeur_max: 41,
    sexe: "M",
    age_min: 0,
    age_max: 120,
  },
  {
    code_analyse: "ALAT",
    nom_analyse: "ALAT (TGP)",
    unite: "UI/L",
    valeur_min: null,
    valeur_max: 33,
    sexe: "F",
    age_min: 0,
    age_max: 120,
  },
];

const plagesObservees = (() => {
  const parCle = new Map();
  for (const bilan of mockBilans) {
    for (const analyse of bilan.analyses ?? []) {
      if (!(
        !analyse.code_analyse ||
        parCle.has(analyse.code_analyse) ||
        (analyse.valeur_min_normale == null &&
          analyse.valeur_max_normale == null)
      )) {
        parCle.set(analyse.code_analyse, {
          code_analyse: analyse.code_analyse,
          nom_analyse: analyse.nom_analyse,
          unite: analyse.unite ?? "",
          valeur_min: analyse.valeur_min_normale ?? null,
          valeur_max: analyse.valeur_max_normale ?? null,
          interpretation_bas: "Valeur inférieure à la norme",
          interpretation_haut: "Valeur supérieure à la norme",
          criticite_bas: "attention",
          criticite_haut: "attention",
          sexe: "tous",
          age_min: 0,
          age_max: 120,
        });
      }
    }
  }
  for (const item of PLAGES_REFERENCE) {
    parCle.set(`${item.code_analyse}`, {
      code_analyse: item.code_analyse,
      nom_analyse: item.nom_analyse,
      unite: item.unite,
      valeur_min: item.valeur_min,
      valeur_max: item.valeur_max,
      interpretation_bas: "Valeur inférieure à la norme",
      interpretation_haut: "Valeur supérieure à la norme",
      criticite_bas: "attention",
      criticite_haut: "attention",
      sexe: item.sexe,
      age_min: item.age_min,
      age_max: item.age_max,
    });
  }
  return [...parCle.values()].sort((a, b) =>
    a.nom_analyse.localeCompare(b.nom_analyse),
  );
})();

const getPlages = (codeAnalyse) => {
  const PLAGES_REFERENCEFiltres = PLAGES_REFERENCE.filter(
    (item) => item.code_analyse === codeAnalyse,
  );
  if (PLAGES_REFERENCEFiltres.length) {
    return PLAGES_REFERENCEFiltres.map((item) => ({
      code_analyse: item.code_analyse,
      nom_analyse: item.nom_analyse,
      unite: item.unite,
      valeur_min: item.valeur_min,
      valeur_max: item.valeur_max,
      interpretation_bas: "Valeur inférieure à la norme",
      interpretation_haut: "Valeur supérieure à la norme",
      criticite_bas: "attention",
      criticite_haut: "attention",
      sexe: item.sexe,
      age_min: item.age_min,
      age_max: item.age_max,
    }));
  }
  const plagesObservee = plagesObservees.find(
    (plagesObservee) => plagesObservee.code_analyse === codeAnalyse,
  );
  return plagesObservee ? [plagesObservee] : [];
};

const choisirPlage = (codeAnalyse, profil = {}) => {
  const plages = getPlages(codeAnalyse);
  if (!plages.length) {
    return;
  }
  const sexe = profil.sexe === "F" ? "F" : profil.sexe === "M" ? "M" : null;
  const ageAns =
    typeof profil.ageAns == "number" && profil.ageAns >= 0
      ? profil.ageAns
      : null;
  const getScore = (valeur) => {
    let compteur = 0;
    if (sexe && valeur.sexe === sexe) {
      compteur += 4;
    } else {
      if (valeur.sexe === "tous") {
        compteur += 2;
      } else {
        if (sexe) {
          compteur -= 4;
        }
      }
    }
    if (ageAns != null) {
      if (
        ageAns >= (valeur.age_min ?? 0) &&
        ageAns <= (valeur.age_max ?? 120)
      ) {
        compteur += 4;
      } else {
        compteur -=
          Math.min(
            Math.abs(
              ageAns -
                (ageAns < (valeur.age_min ?? 0)
                  ? (valeur.age_min ?? 0)
                  : (valeur.age_max ?? 120)),
            ),
            8,
          ) / 4;
      }
    }
    return compteur;
  };
  return plages.slice().sort((a, b) => getScore(b) - getScore(a))[0];
};

const getProfilPatient = (patientId) => {
  const patient = db.patients.find(
    (patient) => patient.patient_id === patientId,
  );
  if (!patient) {
    return {};
  }
  let ageAns = null;
  if (patient.date_naissance) {
    const date = new Date(patient.date_naissance);
    if (!Number.isNaN(date.getTime())) {
      const date2 = new Date();
      ageAns = date2.getFullYear() - date.getFullYear();
      const calcul = date2.getMonth() - date.getMonth();
      if (calcul < 0 || (calcul === 0 && date2.getDate() < date.getDate())) {
        ageAns -= 1;
      }
      if (ageAns < 0) {
        ageAns = null;
      }
    }
  }
  return {
    sexe: patient.sexe ?? null,
    ageAns,
  };
};

const getPlageReference = (codeAnalyse, profil = {}) =>
  choisirPlage(codeAnalyse, profil);

function evaluerResultat(valeur, min, max) {
  return valeur == null
    ? "NORMAL"
    : max != null && valeur > max
      ? "ELEVE"
      : min != null && valeur < min
        ? "BAS"
        : "NORMAL";
}

function evaluerCriticite(valeur, mesure, min, max) {
  if (valeur === "NORMAL" || mesure == null || mesure <= 0) {
    return "normal";
  }
  const max2 = valeur === "ELEVE" ? max : min;
  return max2 == null || max2 <= 0
    ? "attention"
    : (valeur === "ELEVE" ? mesure / max2 : max2 / mesure) >= 1.5
      ? "critique"
      : "attention";
}

function toAnalyseApi(valeur, bilanId, index) {
  const valeur2 =
    typeof valeur.valeur == "number"
      ? valeur.valeur
      : typeof valeur.valeur_numerique == "number"
        ? valeur.valeur_numerique
        : null;
  const valeurMinNormale =
    valeur.valeur_min_normale ?? valeur.valeur_normale_min ?? null;
  const valeurMaxNormale =
    valeur.valeur_max_normale ?? valeur.valeur_normale_max ?? null;
  const valeurTexte = valeur.valeur_texte ?? null;
  const statutResultat =
    valeur2 == null && !valeurTexte
      ? null
      : evaluerResultat(valeur2, valeurMinNormale, valeurMaxNormale);
  return {
    analyse_id: valeur.analyse_id ?? `ana-${bilanId}-${index + 1}`,
    bilan_id: bilanId,
    plage_id: null,
    code_analyse: valeur.code_analyse ?? "",
    nom_analyse: valeur.nom_analyse ?? valeur.nom ?? valeur.libelle ?? "",
    valeur_numerique: valeur2,
    valeur_texte: valeurTexte,
    unite: valeur.unite ?? null,
    valeur_normale_min: valeurMinNormale,
    valeur_normale_max: valeurMaxNormale,
    valeurs_normales_texte:
      valeur.valeurs_normales_texte ??
      (estQualitative(valeur.code_analyse) ? "Négatif" : null),
    type_resultat:
      valeur.type_resultat ??
      (estQualitative(valeur.code_analyse) ? "qualitatif" : undefined),
    statut_resultat: statutResultat,
    criticite: statutResultat
      ? evaluerCriticite(
          statutResultat,
          valeur2,
          valeurMinNormale,
          valeurMaxNormale,
        )
      : "normal",
    commentaire_medecin: valeur.commentaire_medecin ?? null,
    ordre: index + 1,
  };
}

function toBilanDb(bilan) {
  const statut = ALIAS_STATUT_BILAN[String(bilan.statut ?? "")] ?? "demande";
  const valideParMedecin =
    statut === "rendu" && ["validé", "valide"].includes(String(bilan.statut));
  const analysesMappes = (bilan.analyses ?? []).map((analyse, index) =>
    toAnalyseApi(analyse, bilan.bilan_id, index),
  );
  return {
    bilan_id: bilan.bilan_id,
    numero_bilan: bilan.numero_bilan ?? bilan.bilan_id,
    patient_id: bilan.patient_id,
    medecin_id: bilan.medecin_id,
    consultation_id: bilan.consultation_id ?? null,
    modele_id: null,
    statut,
    origine_demande: "consultation",
    date_prescription:
      decalerDateHeure(bilan.date_prescription) ?? bilan.date_prescription,
    date_rendu:
      statut === "rendu" && bilan.date_resultat
        ? decalerDateHeure(bilan.date_resultat)
        : null,
    rendu_par: statut === "rendu" ? "usr-001" : null,
    valide_par_medecin: valideParMedecin,
    valide_par_medecin_id: valideParMedecin ? bilan.medecin_id : null,
    date_validation_medecin:
      valideParMedecin && bilan.date_resultat
        ? decalerDateHeure(bilan.date_resultat)
        : null,
    commentaire_medecin: null,
    analyses_demandees: analysesMappes.map((analyse) => ({
      code_analyse: analyse.code_analyse,
      nom_analyse: analyse.nom_analyse,
      unite: analyse.unite,
      valeur_normale_min: analyse.valeur_normale_min,
      valeur_normale_max: analyse.valeur_normale_max,
      ordre: analyse.ordre,
    })),
    qr_code_upload: bilan.qr_code_upload ?? null,
    hash_pdf: null,
    deleted_at: null,
    deleted_by: null,
    analyses: statut === "demande" ? [] : analysesMappes,
  };
}

const bilans = mockBilans.map(toBilanDb);

const getMedecinBilan = (medecin) => {
  const medecin2 = mockMedecins.find(
    (medecin2) => medecin2.medecin_id === medecin.medecin_id,
  );
  return {
    medecin_titre: medecin2?.titre ?? null,
    medecin_nom: medecin2?.utilisateur?.nom ?? "",
    medecin_prenom: medecin2?.utilisateur?.prenom ?? "",
  };
};

const getPatientBilan = (patient) => {
  const patient2 = db.patients.find(
    (patient2) => patient2.patient_id === patient.patient_id,
  );
  return {
    patient_nom: patient2?.nom ?? "",
    patient_prenom: patient2?.prenom ?? "",
  };
};

const RANG_CRITICITE = {
  normal: 0,
  attention: 1,
  critique: 2,
};

const getCriticiteMax = (valeur) => {
  const analyses = Array.isArray(valeur.analyses) ? valeur.analyses : [];
  let criticiteMax = null;
  for (const analyse of analyses) {
    const criticite = String(analyse.criticite ?? "normal");
    if (
      criticiteMax === null ||
      (RANG_CRITICITE[criticite] ?? 0) > (RANG_CRITICITE[criticiteMax] ?? 0)
    ) {
      criticiteMax = criticite;
    }
  }
  return {
    nb_anormales: analyses.filter(
      (analyse) =>
        analyse.statut_resultat === "ELEVE" ||
        analyse.statut_resultat === "BAS",
    ).length,
    criticite_max: criticiteMax,
  };
};

const findBilan = (bilanId) => {
  const bilan = bilans.find((bilan) => bilan.bilan_id === bilanId);
  return bilan && !bilan.deleted_at ? bilan : undefined;
};

const bilansActifs = () => bilans.filter((bilan) => !bilan.deleted_at);

const toBilanDetail = (medecin) => ({
  ...medecin,
  ...getMedecinBilan(medecin),
  analyses_demandees: medecin.analyses_demandees,
  analyses: medecin.analyses,
});

const toBilanResume = (bilan) => ({
  bilan_id: bilan.bilan_id,
  numero_bilan: bilan.numero_bilan,
  patient_id: bilan.patient_id,
  consultation_id: bilan.consultation_id,
  date_prescription: bilan.date_prescription,
  statut: bilan.statut,
  statut_rendu: bilan.statut,
  origine_demande: bilan.origine_demande,
  valide_par_medecin: bilan.valide_par_medecin,
  date_rendu: bilan.date_rendu,
  analyses_demandees: bilan.analyses_demandees,
  ...getPatientBilan(bilan),
  ...getMedecinBilan(bilan),
  ...getCriticiteMax(bilan),
});

get("/api/v1/bilans/catalogue-analyses", () => {
  const parCle = new Map();
  for (const bilan of bilans) {
    for (const analysesDemandee of bilan.analyses_demandees) {
      if (!(
        !analysesDemandee.code_analyse ||
        parCle.has(analysesDemandee.code_analyse)
      )) {
        parCle.set(analysesDemandee.code_analyse, {
          code_analyse: analysesDemandee.code_analyse,
          nom_analyse: analysesDemandee.nom_analyse,
          unite: estQualitative(analysesDemandee.code_analyse)
            ? ""
            : (analysesDemandee.unite ?? ""),
          type_resultat: estQualitative(analysesDemandee.code_analyse)
            ? "qualitatif"
            : "numerique",
        });
      }
    }
  }
  for (const item of ANALYSES_QUALITATIVES) {
    if (!parCle.has(item.code_analyse)) {
      parCle.set(item.code_analyse, {
        code_analyse: item.code_analyse,
        nom_analyse: item.nom_analyse,
        unite: "",
        type_resultat: "qualitatif",
      });
    }
  }
  for (const catalogueAnalyse of catalogueAnalyses) {
    if (!parCle.has(catalogueAnalyse.code_analyse)) {
      parCle.set(catalogueAnalyse.code_analyse, {
        ...catalogueAnalyse,
      });
    }
  }
  // Extras du catalogue SmartClinic (398 analyses → celles absentes du catalogue
  // Doctor, dédoublonnées par libellé normalisé ; champs categorie/jeune ajoutés).
  for (const extra of catalogueAnalysesExtras()) {
    if (!parCle.has(extra.code_analyse)) {
      parCle.set(extra.code_analyse, { ...extra });
    }
  }
  return ok(
    [...parCle.values()].sort((a, b) =>
      a.nom_analyse.localeCompare(b.nom_analyse),
    ),
  );
});

get("/api/v1/bilans/plages-reference", (req) => {
  const codes = req.url.searchParams.get("codes");
  const partiesMappesFiltres = codes
    ? codes
        .split(",")
        .map((party) => party.trim())
        .filter(Boolean)
    : null;
  const sexe = req.url.searchParams.get("sexe");
  const ageAns = req.url.searchParams.get("age_ans");
  const ageAns2 = ageAns != null && ageAns !== "" ? Number(ageAns) : null;
  const partiesMappesFiltresMappesFiltres = (
    partiesMappesFiltres ?? [
      ...new Set(
        plagesObservees.map((plagesObservee) => plagesObservee.code_analyse),
      ),
    ]
  )
    .map((party) =>
      choisirPlage(party, {
        sexe,
        ageAns: ageAns2,
      }),
    )
    .filter(Boolean);
  return ok(clone(partiesMappesFiltresMappesFiltres));
});

get("/api/v1/bilans/modeles", () => ok([]));

get("/api/v1/bilans/modeles/mes-modeles", () => ok([]));

get("/api/v1/bilans/en-attente", () => {
  const resultatFiltresMappes = bilansActifs()
    .filter((item) => item.statut === "demande")
    .map(toBilanResume);
  return ok({
    rows: resultatFiltresMappes,
    total: resultatFiltresMappes.length,
  });
});

get("/api/v1/bilans/a-valider", () => {
  const resultatFiltresMappes = bilansActifs()
    .filter((item) => item.statut === "rendu" && !item.valide_par_medecin)
    .map(toBilanResume)
    .sort((a, b) => {
      const calcul =
        (RANG_CRITICITE[String(b.criticite_max ?? "normal")] ?? 0) -
        (RANG_CRITICITE[String(a.criticite_max ?? "normal")] ?? 0);
      return calcul !== 0
        ? calcul
        : String(a.date_rendu ?? a.date_prescription).localeCompare(
            String(b.date_rendu ?? b.date_prescription),
          );
    });
  return ok({
    rows: resultatFiltresMappes,
    total: resultatFiltresMappes.length,
  });
});

get("/api/v1/bilans/patient/:id", (req) => {
  const resultatFiltresMappes = bilansActifs()
    .filter((patient) => patient.patient_id === req.params[0])
    .map(toBilanResume);
  return ok({
    rows: resultatFiltresMappes,
    total: resultatFiltresMappes.length,
  });
});

get("/api/v1/bilans/medecin/:id", (req) => {
  const resultatFiltresMappes = bilansActifs()
    .filter((medecin) => medecin.medecin_id === req.params[0])
    .map(toBilanResume);
  return ok({
    rows: resultatFiltresMappes,
    total: resultatFiltresMappes.length,
  });
});

get("/api/v1/bilans", (req) => {
  const patientId = req.url.searchParams.get("patient_id");
  const resultatFiltresMappes = bilansActifs()
    .filter((patient) => !patientId || patient.patient_id === patientId)
    .map(toBilanResume);
  return ok({
    rows: resultatFiltresMappes,
    total: resultatFiltresMappes.length,
  });
});

post("/api/v1/bilans", (req) => {
  const body = req.body ?? {};
  if (!body.patient_id) {
    return fail(400, "VALIDATION_ERROR", "Le patient est requis.");
  }
  if (!body.consultation_id) {
    return fail(
      400,
      "VALIDATION_ERROR",
      "Une consultation est requise pour créer un bilan.",
    );
  }
  const consultation = consultations.find(
    (consultation) => consultation.consultation_id === body.consultation_id,
  );
  if (!consultation) {
    return fail(404, "NOT_FOUND", "Consultation introuvable.");
  }
  if (consultation.patient_id !== body.patient_id) {
    return fail(
      400,
      "VALIDATION_ERROR",
      "La consultation appartient à un autre patient.",
    );
  }
  if (!Array.isArray(body.analyses) || body.analyses.length === 0) {
    return fail(400, "VALIDATION_ERROR", "Au moins une analyse est requise.");
  }
  const fullYear = new Date().getFullYear();
  const calcul =
    bilans.reduce(
      (acc, item) =>
        Math.max(acc, Number(String(item.numero_bilan).split("-").pop()) || 0),
      0,
    ) + 1;
  const valeur = {
    bilan_id: `bio-${Date.now().toString(36)}`,
    numero_bilan: `BIO-${fullYear}-${String(calcul).padStart(5, "0")}`,
    patient_id: body.patient_id,
    medecin_id:
      findMedecinByUtilisateur(req.authUserId ?? "")?.medecin_id ?? "med-001",
    consultation_id: body.consultation_id,
    modele_id: body.modele_id ?? null,
    statut: "demande",
    origine_demande: "consultation",
    date_prescription: new Date().toISOString(),
    date_rendu: null,
    rendu_par: null,
    valide_par_medecin: false,
    valide_par_medecin_id: null,
    date_validation_medecin: null,
    commentaire_medecin: null,
    analyses_demandees: body.analyses.map((analyse, index) => {
      const plageReference = getPlageReference(
        analyse.code_analyse,
        getProfilPatient(body.patient_id),
      );
      return {
        code_analyse: analyse.code_analyse ?? "",
        nom_analyse: analyse.nom_analyse ?? "",
        type_resultat:
          analyse.type_resultat === "qualitatif" ||
          estQualitative(analyse.code_analyse)
            ? "qualitatif"
            : undefined,
        unite: estQualitative(analyse.code_analyse)
          ? ""
          : (analyse.unite ?? plageReference?.unite ?? undefined),
        valeur_normale_min:
          analyse.valeur_normale_min ?? plageReference?.valeur_min ?? null,
        valeur_normale_max:
          analyse.valeur_normale_max ?? plageReference?.valeur_max ?? null,
        ordre: analyse.ordre ?? index + 1,
      };
    }),
    qr_code_upload: null,
    hash_pdf: null,
    deleted_at: null,
    deleted_by: null,
    analyses: [],
  };
  rattacherVisite(valeur, body.consultation_id);
  bilans.unshift(valeur);
  return ok(toBilanDetail(valeur), {}, 201);
});

get("/api/v1/bilans/:id", (req) => {
  const bilan = findBilan(req.params[0]);
  return bilan && !bilan.deleted_at
    ? ok(toBilanDetail(bilan))
    : fail(404, "NOT_FOUND", "Bilan introuvable.");
});

patch("/api/v1/bilans/:id", (req) => {
  const bilan = findBilan(req.params[0]);
  if (!bilan) {
    return fail(404, "NOT_FOUND", "Bilan introuvable.");
  }
  if (bilan.valide_par_medecin) {
    return fail(
      400,
      "INVALID_STATUS",
      "Un bilan validé ne peut plus être modifié.",
    );
  }
  const body = req.body ?? {};
  if ("analyses" in body) {
    if (bilan.statut !== "demande") {
      return fail(
        400,
        "INVALID_STATUS",
        "Les analyses ne sont modifiables qu’avant la saisie des résultats.",
      );
    }
    if (!Array.isArray(body.analyses) || !body.analyses.length) {
      return fail(400, "VALIDATION_ERROR", "Au moins une analyse est requise.");
    }
    bilan.analyses_demandees = body.analyses.map((analyse, index) => {
      const plageReference = getPlageReference(
        analyse.code_analyse,
        getProfilPatient(bilan.patient_id),
      );
      return {
        code_analyse: analyse.code_analyse ?? "",
        nom_analyse: analyse.nom_analyse ?? "",
        type_resultat:
          analyse.type_resultat === "qualitatif" ||
          estQualitative(analyse.code_analyse)
            ? "qualitatif"
            : undefined,
        unite: estQualitative(analyse.code_analyse)
          ? ""
          : (analyse.unite ?? plageReference?.unite ?? undefined),
        valeur_normale_min:
          analyse.valeur_normale_min ?? plageReference?.valeur_min ?? null,
        valeur_normale_max:
          analyse.valeur_normale_max ?? plageReference?.valeur_max ?? null,
        ordre: analyse.ordre ?? index + 1,
      };
    });
  }
  if ("commentaire_medecin" in body) {
    bilan.commentaire_medecin = body.commentaire_medecin ?? null;
  }
  return ok(toBilanDetail(bilan));
});

post("/api/v1/bilans/:id/resultats", (req) => {
  const bilan = findBilan(req.params[0]);
  if (!bilan) {
    return fail(404, "NOT_FOUND", "Bilan introuvable.");
  }
  if (bilan.valide_par_medecin) {
    return fail(
      400,
      "INVALID_STATUS",
      "Un bilan validé ne peut plus être modifié.",
    );
  }
  if (bilan.statut !== "demande") {
    return fail(
      400,
      "INVALID_STATUS",
      "Les résultats de ce bilan ont déjà été saisis.",
    );
  }
  const body = req.body ?? {};
  const dateRendu = String(body.date_rendu ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateRendu)) {
    return fail(
      400,
      "VALIDATION_ERROR",
      "La date de rendu est invalide (AAAA-MM-JJ attendu).",
    );
  }
  const analyses = Array.isArray(body.analyses) ? body.analyses : [];
  const analysesDemandeesFiltres = bilan.analyses_demandees.filter(
    (analysesDemandee) => {
      const analyse = analyses.find(
        (analyse) => Number(analyse.ordre) === Number(analysesDemandee.ordre),
      );
      return (
        !analyse ||
        (analyse.valeur_numerique == null &&
          !String(analyse.valeur_texte ?? "").trim())
      );
    },
  );
  if (analysesDemandeesFiltres.length) {
    return fail(
      400,
      "VALIDATION_ERROR",
      `Résultats incomplets : ${analysesDemandeesFiltres.length} analyse(s) sans valeur.`,
    );
  }
  const profilPatient = getProfilPatient(bilan.patient_id);
  bilan.analyses = bilan.analyses_demandees.map((analysesDemandee, index) => {
    const analyse =
      analyses.find(
        (analyse) => Number(analyse.ordre) === Number(analysesDemandee.ordre),
      ) ?? {};
    const plageReference = getPlageReference(
      analysesDemandee.code_analyse,
      profilPatient,
    );
    return toAnalyseApi(
      {
        ...analysesDemandee,
        valeur_normale_min:
          plageReference?.valeur_min ??
          analysesDemandee.valeur_normale_min ??
          null,
        valeur_normale_max:
          plageReference?.valeur_max ??
          analysesDemandee.valeur_normale_max ??
          null,
        unite: analysesDemandee.unite ?? plageReference?.unite ?? null,
        valeur: analyse.valeur_numerique ?? null,
        valeur_texte:
          analyse.valeur_numerique == null
            ? (analyse.valeur_texte ?? null)
            : null,
        commentaire_medecin: analyse.commentaire_medecin ?? null,
      },
      bilan.bilan_id,
      index,
    );
  });
  bilan.statut = "rendu";
  bilan.date_rendu = dateRendu;
  bilan.rendu_par = req.authUserId ?? "usr-001";
  return ok(toBilanDetail(bilan));
});

post("/api/v1/bilans/:id/valider", (req) => {
  const bilan = findBilan(req.params[0]);
  if (!bilan) {
    return fail(404, "NOT_FOUND", "Bilan introuvable.");
  }
  const medecinByUtilisateur = findMedecinByUtilisateur(
    req.authUserId ?? utilisateurCourantId,
  );
  if (!medecinByUtilisateur) {
    return fail(403, "FORBIDDEN", "Seul un médecin peut valider un bilan.");
  }
  if (medecinByUtilisateur.medecin_id !== bilan.medecin_id) {
    return fail(
      403,
      "FORBIDDEN",
      "Seul le médecin prescripteur peut valider ce bilan.",
    );
  }
  if (bilan.statut !== "rendu") {
    return fail(
      400,
      "INVALID_STATUS",
      "Saisissez d’abord les résultats avant de valider.",
    );
  }
  if (bilan.valide_par_medecin) {
    return fail(400, "INVALID_STATUS", "Ce bilan est déjà validé.");
  }
  bilan.valide_par_medecin = true;
  bilan.valide_par_medecin_id = medecinByUtilisateur.medecin_id;
  bilan.date_validation_medecin = new Date().toISOString();
  const commentaireMedecin = req.body?.commentaire_medecin;
  if (typeof commentaireMedecin == "string") {
    bilan.commentaire_medecin = commentaireMedecin;
  }
  return ok(toBilanDetail(bilan));
});

post("/api/v1/bilans/:id/annuler", (req) => {
  const bilan = findBilan(req.params[0]);
  if (bilan) {
    if (bilan.valide_par_medecin) {
      return fail(
        400,
        "INVALID_STATUS",
        "Un bilan validé ne peut pas être annulé.",
      );
    }
    bilan.statut = "annule";
    return ok(toBilanDetail(bilan));
  }
  return fail(404, "NOT_FOUND", "Bilan introuvable.");
});

del("/api/v1/bilans/:id", (req) => {
  const bilan = findBilan(req.params[0]);
  if (bilan) {
    if (bilan.valide_par_medecin) {
      return fail(
        400,
        "INVALID_STATUS",
        "Un bilan validé ne peut pas être supprimé.",
      );
    }
    bilan.deleted_at = new Date().toISOString();
    bilan.deleted_by = req.authUserId ?? "usr-001";
    return ok({
      success: true,
      bilan_id: bilan.bilan_id,
    });
  }
  return fail(404, "NOT_FOUND", "Bilan introuvable.");
});
