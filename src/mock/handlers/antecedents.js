import {
  mockDossiers,
  mockHospitalisations,
} from "../../data/mock/patients.js";
import {
  mockMedecins,
  mockUtilisateurs,
} from "../../data/mock/utilisateurs.js";
import { aujourdhui, fail, ok, retirerAccents } from "../core.js";
import {
  aPermission,
  db,
  findMedecinByUtilisateur,
  refuserPermission,
  utilisateurCourantId,
} from "../db.js";
import { findMedicament } from "../medicamentsDb.js";
import { allergenNamesMatch } from "../smartclinicCatalogs.js";
import { del, get, patch, post } from "../router.js";

export const parPatient = (valeur, patientId) =>
  valeur.filter((patient) => patient.patient_id === patientId);

const RANG_SEVERITE_ANTECEDENT = {
  critique: 4,
  eleve: 3,
  modere: 2,
  faible: 1,
};

const RANG_SEVERITE_ALLERGIE = {
  legere: 1,
  moderee: 2,
  severe: 3,
  anaphylaxie: 4,
};

const RANG_BLOCAGE = {
  aucune: 0,
  avertissement: 1,
  confirmation_requise: 2,
  bloquant: 3,
};

const TYPES_ANTECEDENT = [
  "medical",
  "chirurgical",
  "familial",
  "obstetrical",
  "habitudes",
  "vaccination",
  "professionnel",
  "toxicologique",
];

const STATUTS_ANTECEDENT = ["actif", "resolu", "en_surveillance"];

const CONFIRMATIONS = ["confirmee", "probable", "suspectee", "refutee"];

const SOURCES = [
  "patient",
  "famille",
  "dossier_externe",
  "examen_clinique",
  "test",
  "non_precisee",
];

const STATUTS_ALLERGIE = ["active", "inactive", "refutee"];

let antecedentsNormalises = false;

const revuesAllergies = new Map();

const historiqueClinique = [];

function slug(texte) {
  return retirerAccents(String(texte ?? ""))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function choisirValeur(texte, valeursPossibles, defaut) {
  const texte2 = retirerAccents(String(texte ?? ""));
  return valeursPossibles.includes(texte2) ? texte2 : defaut;
}

function nomMedecin(medecinId) {
  const medecin = mockMedecins.find(
    (medecin) => medecin.medecin_id === medecinId,
  );
  return medecin?.utilisateur_id ?? null;
}

function nomUtilisateur(utilisateurId) {
  const utilisateur = mockUtilisateurs.find(
    (utilisateur) => utilisateur.utilisateur_id === utilisateurId,
  );
  return utilisateur ? `${utilisateur.prenom} ${utilisateur.nom}` : null;
}

function getPortee(valeur) {
  return (
    valeur.portee_visibilite ??
    (valeur.visible_tous_medecins === false ? "auteur_uniquement" : "cabinet")
  );
}

function normaliserAntecedents() {
  if (!antecedentsNormalises) {
    antecedentsNormalises = true;
    db.antecedents = db.antecedents.map((antecedent) => {
      const typeAntecedent = retirerAccents(
        String(antecedent.type_antecedent ?? "medical"),
      );
      const portee = getPortee(antecedent);
      return {
        ...antecedent,
        _doublon_allergie_legacy: typeAntecedent === "allergique",
        type_antecedent: TYPES_ANTECEDENT.includes(typeAntecedent)
          ? typeAntecedent
          : "medical",
        statut: choisirValeur(antecedent.statut, STATUTS_ANTECEDENT, "actif"),
        niveau_gravite: choisirValeur(
          antecedent.niveau_gravite,
          Object.keys(RANG_SEVERITE_ANTECEDENT),
          "modere",
        ),
        certitude: choisirValeur(
          antecedent.certitude,
          CONFIRMATIONS,
          "confirmee",
        ),
        source_information: choisirValeur(
          antecedent.source_information,
          SOURCES,
          "dossier_externe",
        ),
        portee_visibilite: portee,
        visible_tous_medecins: portee === "cabinet",
        cree_par_utilisateur_id:
          antecedent.cree_par_utilisateur_id ??
          nomMedecin(antecedent.medecin_id),
        modifie_par_utilisateur_id:
          antecedent.modifie_par_utilisateur_id ??
          nomMedecin(antecedent.medecin_id),
        date_modification:
          antecedent.date_modification ?? antecedent.date_creation,
        version: Number(antecedent.version) || 1,
      };
    });
    db.allergies = db.allergies.map((allergie) => {
      const resultat = allergie.certitude
        ? choisirValeur(allergie.certitude, CONFIRMATIONS, "confirmee")
        : retirerAccents(String(allergie.confirmee_par ?? "clinique")) ===
            "suspicion"
          ? "suspectee"
          : "confirmee";
      const resultat2 = allergie.statut_allergie
        ? choisirValeur(allergie.statut_allergie, STATUTS_ALLERGIE, "active")
        : allergie.active === false
          ? "inactive"
          : "active";
      const portee = getPortee(allergie);
      return {
        ...allergie,
        severite: choisirValeur(
          allergie.severite,
          Object.keys(RANG_SEVERITE_ALLERGIE),
          "moderee",
        ),
        type_reaction: allergie.type_reaction
          ? retirerAccents(String(allergie.type_reaction))
          : null,
        certitude: resultat2 === "refutee" ? "refutee" : resultat,
        statut_allergie:
          resultat === "refutee" && resultat2 === "active"
            ? "refutee"
            : resultat2,
        source_information: choisirValeur(
          allergie.source_information,
          SOURCES,
          retirerAccents(String(allergie.confirmee_par ?? "")) === "test"
            ? "test"
            : "dossier_externe",
        ),
        confirmee_par:
          resultat === "suspectee"
            ? "suspicion"
            : allergie.source_information === "test" ||
                retirerAccents(String(allergie.confirmee_par ?? "")) === "test"
              ? "test"
              : "clinique",
        active:
          (resultat === "refutee" && resultat2 === "active"
            ? "refutee"
            : resultat2) === "active",
        portee_visibilite: portee,
        visible_tous_medecins: portee === "cabinet",
        date_derniere_reaction:
          allergie.date_derniere_reaction ?? allergie.date_decouverte ?? null,
        commentaire: allergie.commentaire ?? null,
        cree_par_utilisateur_id:
          allergie.cree_par_utilisateur_id ?? nomMedecin(allergie.medecin_id),
        modifie_par_utilisateur_id:
          allergie.modifie_par_utilisateur_id ??
          nomMedecin(allergie.medecin_id),
        date_modification: allergie.date_modification ?? allergie.date_creation,
        version: Number(allergie.version) || 1,
      };
    });
  }
}

function estVisible(medecin, req) {
  normaliserAntecedents();
  if (getPortee(medecin) === "cabinet") {
    return true;
  }
  const medecinByUtilisateur = findMedecinByUtilisateur(
    req.authUserId ?? utilisateurCourantId,
  );
  return medecinByUtilisateur?.est_proprietaire
    ? true
    : !!medecinByUtilisateur &&
        medecinByUtilisateur.medecin_id === medecin.medecin_id;
}

function listerAntecedents(patientId, req) {
  normaliserAntecedents();
  const objet = {
    actif: 0,
    en_surveillance: 1,
    resolu: 2,
  };
  return db.antecedents
    .filter(
      (antecedent) =>
        antecedent.patient_id === patientId &&
        !antecedent.deleted_at &&
        !antecedent._doublon_allergie_legacy &&
        estVisible(antecedent, req),
    )
    .sort(
      (a, b) =>
        (objet[a.statut] ?? 1) - (objet[b.statut] ?? 1) ||
        (RANG_SEVERITE_ANTECEDENT[b.niveau_gravite] ?? 0) -
          (RANG_SEVERITE_ANTECEDENT[a.niveau_gravite] ?? 0) ||
        String(b.date_debut ?? b.date_creation).localeCompare(
          String(a.date_debut ?? a.date_creation),
        ),
    );
}

function listerAllergies(patientId, req, activesSeulement = false) {
  normaliserAntecedents();
  return db.allergies
    .filter(
      (allergie) =>
        allergie.patient_id === patientId &&
        !allergie.deleted_at &&
        estVisible(allergie, req) &&
        (!activesSeulement || allergie.statut_allergie === "active"),
    )
    .sort(
      (a, b) =>
        (b.statut_allergie === "active" ? 1 : 0) -
          (a.statut_allergie === "active" ? 1 : 0) ||
        (RANG_SEVERITE_ALLERGIE[b.severite] ?? 0) -
          (RANG_SEVERITE_ALLERGIE[a.severite] ?? 0) ||
        String(b.date_creation).localeCompare(String(a.date_creation)),
    );
}

function allergiesActives(patientId) {
  normaliserAntecedents();
  return db.allergies.filter(
    (allergie) =>
      allergie.patient_id === patientId &&
      !allergie.deleted_at &&
      allergie.statut_allergie === "active" &&
      allergie.certitude !== "refutee",
  );
}

function getMedecinCourantId(req, medecin) {
  return (
    findMedecinByUtilisateur(req.authUserId ?? utilisateurCourantId)
      ?.medecin_id ??
    medecin?.medecin_id ??
    "med-001"
  );
}

function ajouterHistorique(
  entiteType,
  entiteId,
  patientId,
  action,
  req,
  motif,
  version,
) {
  const authUserId = req.authUserId ?? utilisateurCourantId;
  historiqueClinique.unshift({
    historique_id: `hist-sec-${Date.now().toString(36)}-${historiqueClinique.length + 1}`,
    entite_type: entiteType,
    entite_id: entiteId,
    patient_id: patientId,
    action,
    utilisateur_id: authUserId,
    utilisateur_nom: nomUtilisateur(authUserId),
    date_action: new Date().toISOString(),
    motif: motif ?? null,
    version: version ?? null,
  });
}

function getHistorique(entiteType, entiteId) {
  const historiqueCliniqueFiltres = historiqueClinique.filter(
    (item) => item.entite_type === entiteType && item.entite_id === entiteId,
  );
  if (historiqueCliniqueFiltres.length) {
    return historiqueCliniqueFiltres;
  }
  const antecedent =
    entiteType === "antecedent"
      ? db.antecedents.find(
          (antecedent) => antecedent.antecedent_id === entiteId,
        )
      : db.allergies.find((allergie) => allergie.allergie_id === entiteId);
  return antecedent
    ? [
        {
          historique_id: `hist-sec-creation-${entiteId}`,
          entite_type: entiteType,
          entite_id: entiteId,
          patient_id: antecedent.patient_id,
          action: "creation",
          utilisateur_id: antecedent.cree_par_utilisateur_id ?? null,
          utilisateur_nom: nomUtilisateur(antecedent.cree_par_utilisateur_id),
          date_action: antecedent.date_creation,
          motif: "Saisie initiale",
          version: 1,
        },
      ]
    : [];
}

function getStatutRevueAllergies(patientId, req) {
  normaliserAntecedents();
  const resultat = allergiesActives(patientId);
  const revue = revuesAllergies.get(patientId);
  if (revue) {
    return resultat.length && revue.statut === "aucune_allergie_connue"
      ? {
          ...revue,
          statut: "a_reconfirmer",
        }
      : revue;
  }
  if (resultat.length) {
    const item = resultat
      .slice()
      .sort((a, b) =>
        String(b.date_creation).localeCompare(String(a.date_creation)),
      )[0];
    return {
      patient_id: patientId,
      statut: "allergies_documentees",
      revue_par_utilisateur_id: item.cree_par_utilisateur_id ?? null,
      revue_par_nom: nomUtilisateur(item.cree_par_utilisateur_id),
      date_revue: item.date_creation,
      source: "Déduite des allergies actives documentées",
      commentaire: null,
    };
  }
  return {
    patient_id: patientId,
    statut: "non_revu",
    revue_par_utilisateur_id: null,
    revue_par_nom: null,
    date_revue: null,
    source: null,
    commentaire: null,
  };
}

function marquerRevueAllergies(patientId, req) {
  const resultat = allergiesActives(patientId);
  const authUserId = req.authUserId ?? utilisateurCourantId;
  if (resultat.length) {
    revuesAllergies.set(patientId, {
      patient_id: patientId,
      statut: "allergies_documentees",
      revue_par_utilisateur_id: authUserId,
      revue_par_nom: nomUtilisateur(authUserId),
      date_revue: new Date().toISOString(),
      source: "Mise à jour des allergies du patient",
      commentaire: null,
    });
    return;
  }
  const revue = revuesAllergies.get(patientId);
  if (
    revue?.statut === "allergies_documentees" ||
    revue?.statut === "aucune_allergie_connue"
  ) {
    revuesAllergies.set(patientId, {
      ...revue,
      statut: "a_reconfirmer",
      revue_par_utilisateur_id: authUserId,
      revue_par_nom: nomUtilisateur(authUserId),
      date_revue: new Date().toISOString(),
      source: "Allergies inactivées ou retirées — revue à reconfirmer",
    });
  }
}

function getResumeClinique(patientId, req) {
  const resultat = aPermission(req, "antecedents.voir");
  const resultat2 = aPermission(req, "allergies.voir");
  const antecedents = resultat ? listerAntecedents(patientId, req) : [];
  const allergies = resultat2 ? listerAllergies(patientId, req) : [];
  const allergiesFiltres = allergies.filter(
    (allergie) => allergie.statut_allergie === "active",
  );
  const allergiesFiltres2 = allergiesFiltres.filter(
    (allergie) =>
      (allergie.severite === "anaphylaxie" || allergie.severite === "severe") &&
      allergie.certitude !== "refutee",
  );
  const antecedentsFiltres = antecedents.filter(
    (antecedent) =>
      antecedent.statut === "actif" || antecedent.statut === "en_surveillance",
  );
  const antecedentsFiltres2 = antecedentsFiltres.filter(
    (antecedent) => antecedent.niveau_gravite === "critique",
  );
  const statutRevueAllergies = resultat2
    ? getStatutRevueAllergies(patientId)
    : null;
  const alertes = [];
  if (resultat2 && statutRevueAllergies?.statut === "non_revu") {
    alertes.push({
      code: "REVUE_ALLERGIES_MANQUANTE",
      niveau: "avertissement",
      message:
        "Les allergies de ce patient n’ont jamais été revues : l’absence d’allergie documentée ne signifie pas « aucune allergie connue ».",
      entite_type: "revue_allergies",
      entite_id: null,
    });
  }
  if (resultat2 && statutRevueAllergies?.statut === "a_reconfirmer") {
    alertes.push({
      code: "REVUE_ALLERGIES_A_RECONFIRMER",
      niveau: "eleve",
      message:
        "La revue des allergies doit être reconfirmée après inactivation ou retrait d’une allergie.",
      entite_type: "revue_allergies",
      entite_id: null,
    });
  }
  for (const allergie of allergiesFiltres2) {
    alertes.push({
      code: "ALLERGIE_CRITIQUE",
      niveau: allergie.certitude === "suspectee" ? "eleve" : "critique",
      message: `Allergie ${allergie.certitude === "suspectee" ? "suspectée" : "active"} critique : ${allergie.dci ?? allergie.classe_therapeutique ?? "substance non précisée"} (${allergie.severite}).`,
      entite_type: "allergie",
      entite_id: allergie.allergie_id,
    });
  }
  for (const antecedent of antecedentsFiltres2) {
    alertes.push({
      code: "ANTECEDENT_CRITIQUE",
      niveau: "eleve",
      message: `Antécédent critique actuel : ${antecedent.titre}.`,
      entite_type: "antecedent",
      entite_id: antecedent.antecedent_id,
    });
  }
  let niveauRisque = "faible";
  if (
    allergiesFiltres2.some(
      (allergie) =>
        allergie.certitude === "confirmee" || allergie.certitude === "probable",
    )
  ) {
    niveauRisque = "critique";
  } else {
    if (allergiesFiltres2.length || antecedentsFiltres2.length) {
      niveauRisque = "eleve";
    } else {
      if (
        antecedentsFiltres.some(
          (antecedent) => antecedent.niveau_gravite === "eleve",
        ) ||
        statutRevueAllergies?.statut === "non_revu" ||
        statutRevueAllergies?.statut === "a_reconfirmer"
      ) {
        niveauRisque = "modere";
      } else {
        if (
          !antecedents.length &&
          !allergiesFiltres.length &&
          statutRevueAllergies?.statut === "non_revu"
        ) {
          niveauRisque = "inconnu";
        }
      }
    }
  }
  if (!resultat2 && !antecedentsFiltres.length) {
    niveauRisque = "inconnu";
  }
  return {
    patient_id: patientId,
    niveau_risque: niveauRisque,
    revue_allergies: statutRevueAllergies,
    antecedents: {
      total: antecedents.length,
      actifs: antecedents.filter((antecedent) => antecedent.statut === "actif")
        .length,
      en_surveillance: antecedents.filter(
        (antecedent) => antecedent.statut === "en_surveillance",
      ).length,
      resolus: antecedents.filter(
        (antecedent) => antecedent.statut === "resolu",
      ).length,
      critiques_actifs: antecedentsFiltres2.map((antecedent) => ({
        antecedent_id: antecedent.antecedent_id,
        titre: antecedent.titre,
        niveau_gravite: antecedent.niveau_gravite,
        statut: antecedent.statut,
      })),
    },
    allergies: resultat2
      ? {
          total: allergies.length,
          actives: allergiesFiltres.length,
          severite_maximale: allergiesFiltres.length
            ? allergiesFiltres
                .slice()
                .sort(
                  (a, b) =>
                    (RANG_SEVERITE_ALLERGIE[b.severite] ?? 0) -
                    (RANG_SEVERITE_ALLERGIE[a.severite] ?? 0),
                )[0].severite
            : null,
          critiques: allergiesFiltres2.map((allergie) => ({
            allergie_id: allergie.allergie_id,
            substance:
              allergie.dci ??
              allergie.classe_therapeutique ??
              "Substance non précisée",
            severite: allergie.severite,
            certitude: allergie.certitude,
          })),
        }
      : null,
    alertes,
  };
}

function estDateValide(valeur) {
  return valeur == null || valeur === ""
    ? true
    : /^\d{4}-\d{2}-\d{2}/.test(String(valeur)) &&
        !Number.isNaN(Date.parse(String(valeur)));
}

function validerDates(valeur) {
  return !estDateValide(valeur.date_debut) || !estDateValide(valeur.date_fin)
    ? "Format de date invalide (AAAA-MM-JJ attendu)."
    : valeur.date_debut && String(valeur.date_debut).slice(0, 10) > aujourdhui()
      ? "Un antécédent ne peut pas débuter dans le futur."
      : valeur.date_debut &&
          valeur.date_fin &&
          String(valeur.date_fin) < String(valeur.date_debut)
        ? "La date de fin doit être postérieure à la date de début."
        : valeur.date_fin && valeur.statut !== "resolu"
          ? "Un antécédent avec une date de fin doit être passé au statut « Résolu »."
          : valeur.statut === "resolu" && !valeur.date_fin && !valeur.date_debut
            ? "Un antécédent résolu doit avoir au moins une date de début ou de fin."
            : null;
}

function findAntecedentDoublon(antecedent, antecedentId) {
  return (
    db.antecedents.find(
      (antecedent2) =>
        antecedent2.patient_id === antecedent.patient_id &&
        antecedent2.antecedent_id !== antecedentId &&
        !antecedent2.deleted_at &&
        !antecedent2._doublon_allergie_legacy &&
        antecedent2.type_antecedent === antecedent.type_antecedent &&
        slug(antecedent2.titre) === slug(antecedent.titre) &&
        String(antecedent2.date_debut ?? "").slice(0, 10) ===
          String(antecedent.date_debut ?? "").slice(0, 10),
    ) ?? null
  );
}

function findAllergieDoublon(medicament, allergieId) {
  return medicament.statut_allergie !== "active"
    ? null
    : (db.allergies.find(
        (allergie) =>
          allergie.patient_id === medicament.patient_id &&
          allergie.allergie_id !== allergieId &&
          !allergie.deleted_at &&
          allergie.statut_allergie === "active" &&
          ((medicament.medicament_id &&
            allergie.medicament_id === medicament.medicament_id) ||
            (medicament.dci &&
              allergie.dci &&
              slug(allergie.dci) === slug(medicament.dci))),
      ) ?? null);
}

function resoudreMedicament(medicament) {
  normaliserAntecedents();
  if (medicament != null && medicament.medicament_id) {
    const medicament2 = findMedicament(medicament.medicament_id);
    return medicament2
      ? {
          medicament_id: String(medicament2.produit_id),
          dci: medicament2.dci ?? null,
          classe_therapeutique: null,
          nom_affiche: medicament2.nom_marque
            ? `${medicament2.dci} (${medicament2.nom_marque})`
            : (medicament2.dci ?? String(medicament2.produit_id)),
          classes_croisees: [],
        }
      : null;
  }
  const dci = medicament?.dci ?? null;
  const nomProduit =
    medicament?.nom_produit ??
    dci ??
    medicament?.classe_therapeutique ??
    "Médicament";
  return {
    medicament_id: null,
    dci,
    classe_therapeutique: medicament?.classe_therapeutique ?? null,
    nom_affiche: String(nomProduit),
    classes_croisees: [],
  };
}

function verifierAllergie(patientId, req, medicament) {
  const resultat = resoudreMedicament(medicament);
  if (!resultat) {
    return null;
  }
  const statutRevueAllergies = getStatutRevueAllergies(patientId);
  const resultat2 = slug(resultat.dci);
  const resultat3 = slug(resultat.classe_therapeutique);
  const resultat4 = slug(resultat.nom_affiche);
  const classesCroiseesMappes = (resultat.classes_croisees ?? []).map(slug);
  const correspondances = [];
  for (const allergie of allergiesActives(patientId)) {
    const resultat5 = slug(allergie.dci);
    const resultat6 = slug(allergie.classe_therapeutique);
    let typeCorrespondance = null;
    if (
      resultat.medicament_id &&
      allergie.medicament_id === resultat.medicament_id
    ) {
      typeCorrespondance = "medicament";
    } else {
      if (
        resultat5 &&
        (resultat2 === resultat5 ||
          (resultat4 &&
            (resultat4 === resultat5 || resultat4.startsWith(`${resultat5} `))))
      ) {
        typeCorrespondance = "dci";
      } else {
        if (resultat6 && resultat3 && resultat6 === resultat3) {
          typeCorrespondance = "classe";
        } else {
          if (resultat6 && classesCroiseesMappes.includes(resultat6)) {
            typeCorrespondance = "croisee";
          }
        }
      }
    }
    // Rapprochement catalogue SmartClinic (168 allergènes) : libellé identique ou
    // synonyme explicitement connu seulement — jamais de réactivité croisée déduite
    // entre molécules distinctes (ex. pénicilline ≠ amoxicilline restent séparées).
    if (
      !typeCorrespondance &&
      (allergenNamesMatch(allergie.dci, resultat.dci) ||
        allergenNamesMatch(allergie.dci, resultat.nom_affiche) ||
        allergenNamesMatch(allergie.classe_therapeutique, resultat.dci))
    ) {
      typeCorrespondance = "catalogue";
    }
    if (!typeCorrespondance) {
      continue;
    }
    const condition =
      allergie.severite === "anaphylaxie" || allergie.severite === "severe";
    let decision = "avertissement";
    if (
      typeCorrespondance !== "croisee" &&
      condition &&
      allergie.certitude !== "suspectee"
    ) {
      decision = "bloquant";
    } else {
      if (
        (typeCorrespondance !== "croisee" &&
          (condition || allergie.severite === "moderee")) ||
        (typeCorrespondance === "croisee" && condition)
      ) {
        decision = "confirmation_requise";
      }
    }
    correspondances.push({
      allergie_id: allergie.allergie_id,
      substance: allergie.dci ?? null,
      classe: allergie.classe_therapeutique ?? null,
      type_correspondance: typeCorrespondance,
      severite: allergie.severite,
      certitude: allergie.certitude,
      type_reaction: allergie.type_reaction ?? null,
      decision,
      explication:
        typeCorrespondance === "medicament"
          ? "Même médicament que celui de l’allergie documentée."
          : typeCorrespondance === "dci"
            ? "Même DCI que celle de l’allergie documentée."
            : typeCorrespondance === "classe"
              ? "Même classe thérapeutique que celle de l’allergie documentée."
              : "Classe croisée signalée dans le référentiel médicament.",
    });
  }
  correspondances.sort(
    (a, b) =>
      (RANG_BLOCAGE[b.decision] ?? 0) - (RANG_BLOCAGE[a.decision] ?? 0) ||
      (RANG_SEVERITE_ALLERGIE[b.severite] ?? 0) -
        (RANG_SEVERITE_ALLERGIE[a.severite] ?? 0),
  );
  const decision = correspondances.length
    ? correspondances[0].decision
    : "aucune";
  const messageAlerte =
    decision === "bloquant"
      ? `Prescription bloquée : correspondance allergique grave pour ${resultat.nom_affiche}.`
      : decision === "confirmation_requise"
        ? `Confirmation du prescripteur requise avant de prescrire ${resultat.nom_affiche}.`
        : decision === "avertissement"
          ? `Avertissement allergie pour ${resultat.nom_affiche}.`
          : statutRevueAllergies.statut === "non_revu"
            ? "Aucune correspondance, mais les allergies du patient n’ont jamais été revues."
            : "Aucune correspondance allergique détectée.";
  return {
    decision,
    bloquant: decision === "bloquant",
    confirmation_requise: decision === "confirmation_requise",
    statut_revue: statutRevueAllergies.statut,
    medicament: {
      medicament_id: resultat.medicament_id,
      dci: resultat.dci,
      classe_therapeutique: resultat.classe_therapeutique,
      nom_affiche: resultat.nom_affiche,
    },
    correspondances,
    allergies: correspondances.map((correspondance) => ({
      allergie_id: correspondance.allergie_id,
      dci: correspondance.substance,
      classe: correspondance.classe,
      severite: correspondance.severite,
      confirmee:
        correspondance.certitude === "suspectee" ? "suspicion" : "clinique",
      type: correspondance.type_correspondance,
    })),
    message: messageAlerte,
  };
}

export function verifierLignesAllergies(patientId, req, lignes) {
  return (lignes ?? []).map((ligne) => {
    const resultat = verifierAllergie(patientId, req, {
      medicament_id: ligne.medicament_id ?? undefined,
      dci: ligne.dci ?? undefined,
      nom_produit: ligne.nom_produit ?? undefined,
    });
    return {
      ligne_ordre: ligne.ordre ?? null,
      medicament_id: ligne.medicament_id ?? null,
      nom_produit:
        ligne.nom_produit ?? resultat?.medicament?.nom_affiche ?? null,
      decision: resultat?.decision ?? "aucune",
      correspondances: resultat?.correspondances ?? [],
      message: resultat?.message ?? "",
    };
  });
}

get(
  "/api/v1/antecedents/allergies/verifier/:patientId/:medicamentId",
  (req) => {
    if (!aPermission(req, "allergies.voir")) {
      return refuserPermission("allergies.voir");
    }
    const valeur = verifierAllergie(req.params[0], req, {
      medicament_id: req.params[1],
    });
    return valeur
      ? ok(valeur)
      : fail(404, "NOT_FOUND", "Médicament introuvable dans le référentiel.");
  },
);

post("/api/v1/antecedents/allergies/verifier", (req) => {
  if (!aPermission(req, "allergies.voir")) {
    return refuserPermission("allergies.voir");
  }
  const body = req.body ?? {};
  if (!body.patient_id) {
    return fail(400, "VALIDATION_ERROR", "Patient requis.");
  }
  if (!db.patients.some((patient) => patient.patient_id === body.patient_id)) {
    return fail(404, "NOT_FOUND", "Patient introuvable.");
  }
  const valeur = verifierAllergie(body.patient_id, req, body);
  return valeur
    ? ok(valeur)
    : fail(404, "NOT_FOUND", "Médicament introuvable dans le référentiel.");
});

get("/api/v1/antecedents/patient/:id/resume", (req) =>
  !aPermission(req, "antecedents.voir") && !aPermission(req, "allergies.voir")
    ? refuserPermission("antecedents.voir")
    : db.patients.some((patient) => patient.patient_id === req.params[0])
      ? ok(getResumeClinique(req.params[0], req))
      : fail(404, "NOT_FOUND", "Patient introuvable."),
);

patch("/api/v1/antecedents/patient/:id/revue-allergies", (req) => {
  if (!aPermission(req, "allergies.gerer")) {
    return refuserPermission("allergies.gerer");
  }
  const id = req.params[0];
  if (!db.patients.some((patient) => patient.patient_id === id)) {
    return fail(404, "NOT_FOUND", "Patient introuvable.");
  }
  const body = req.body ?? {};
  const statut = String(body.statut ?? "");
  if (
    !["non_revu", "aucune_allergie_connue", "a_reconfirmer"].includes(statut)
  ) {
    return fail(
      400,
      "VALIDATION_ERROR",
      "Statut de revue invalide. « allergies_documentees » se déduit des allergies actives.",
    );
  }
  if (statut === "aucune_allergie_connue" && allergiesActives(id).length) {
    return fail(
      409,
      "ALLERGIES_ACTIVES",
      "Impossible de déclarer « aucune allergie connue » tant qu’une allergie active est documentée.",
    );
  }
  const authUserId = req.authUserId ?? utilisateurCourantId;
  const valeur = {
    patient_id: id,
    statut,
    revue_par_utilisateur_id: authUserId,
    revue_par_nom: nomUtilisateur(authUserId),
    date_revue: new Date().toISOString(),
    source: body.source ? String(body.source) : "Revue au dossier",
    commentaire: body.commentaire ? String(body.commentaire) : null,
  };
  revuesAllergies.set(id, valeur);
  ajouterHistorique(
    "revue_allergies",
    id,
    id,
    "revue",
    req,
    valeur.commentaire,
  );
  return ok(valeur);
});

get("/api/v1/antecedents/patient/:id", (req) => {
  if (!aPermission(req, "antecedents.voir")) {
    return refuserPermission("antecedents.voir");
  }
  let antecedents = listerAntecedents(req.params[0], req);
  const type = req.url.searchParams.get("type");
  if (type) {
    antecedents = antecedents.filter(
      (antecedent) => antecedent.type_antecedent === type,
    );
  }
  return ok(antecedents);
});

get("/api/v1/antecedents/allergies/patient/:id", (req) =>
  aPermission(req, "allergies.voir")
    ? ok(
        listerAllergies(
          req.params[0],
          req,
          req.url.searchParams.get("active") === "true",
        ),
      )
    : refuserPermission("allergies.voir"),
);

post("/api/v1/antecedents", (req) => {
  if (!aPermission(req, "antecedents.gerer")) {
    return refuserPermission("antecedents.gerer");
  }
  normaliserAntecedents();
  const body = req.body ?? {};
  const titre = String(body.titre ?? "").trim();
  if (!body.patient_id || titre.length < 2) {
    return fail(
      400,
      "VALIDATION_ERROR",
      "Patient et titre (2 caractères minimum) sont requis.",
    );
  }
  if (!db.patients.some((patient) => patient.patient_id === body.patient_id)) {
    return fail(404, "NOT_FOUND", "Patient introuvable.");
  }
  const typeAntecedent = retirerAccents(
    String(body.type_antecedent ?? "medical"),
  );
  if (typeAntecedent === "allergique") {
    return fail(
      400,
      "VALIDATION_ERROR",
      "Une allergie n’est pas un antécédent : enregistrez-la dans la section Allergies, avec sa substance et sa sévérité.",
    );
  }
  if (!TYPES_ANTECEDENT.includes(typeAntecedent)) {
    return fail(400, "VALIDATION_ERROR", "Type d’antécédent invalide.");
  }
  const porteeVisibilite =
    body.portee_visibilite ??
    (body.visible_tous_medecins === false ? "auteur_uniquement" : "cabinet");
  const valeur = {
    antecedent_id: `ant-${Date.now().toString(36)}`,
    patient_id: body.patient_id,
    medecin_id: getMedecinCourantId(req, body),
    type_antecedent: typeAntecedent,
    titre,
    description: body.description ? String(body.description).trim() : null,
    date_debut: body.date_debut || null,
    date_fin: body.date_fin || null,
    statut: choisirValeur(body.statut, STATUTS_ANTECEDENT, "actif"),
    niveau_gravite: choisirValeur(
      body.niveau_gravite,
      Object.keys(RANG_SEVERITE_ANTECEDENT),
      "modere",
    ),
    certitude: choisirValeur(body.certitude, CONFIRMATIONS, "confirmee"),
    source_information: choisirValeur(
      body.source_information,
      SOURCES,
      "patient",
    ),
    portee_visibilite:
      porteeVisibilite === "auteur_uniquement"
        ? "auteur_uniquement"
        : "cabinet",
    visible_tous_medecins: porteeVisibilite !== "auteur_uniquement",
    cree_par_utilisateur_id: req.authUserId ?? utilisateurCourantId,
    modifie_par_utilisateur_id: req.authUserId ?? utilisateurCourantId,
    date_creation: new Date().toISOString(),
    date_modification: new Date().toISOString(),
    version: 1,
    deleted_at: null,
    deleted_by: null,
  };
  const resultat = validerDates(valeur);
  if (resultat) {
    return fail(400, "VALIDATION_ERROR", resultat);
  }
  const antecedentDoublon = findAntecedentDoublon(valeur);
  if (antecedentDoublon) {
    return fail(
      409,
      "ANTECEDENT_DOUBLON",
      `Antécédent déjà documenté : « ${antecedentDoublon.titre} » (${antecedentDoublon.antecedent_id}). Modifiez l’entrée existante au lieu d’en créer une seconde.`,
    );
  }
  db.antecedents.unshift(valeur);
  ajouterHistorique(
    "antecedent",
    valeur.antecedent_id,
    valeur.patient_id,
    "creation",
    req,
    null,
    1,
  );
  return ok(valeur, {}, 201);
});

patch("/api/v1/antecedents/:id", (req) => {
  if (!aPermission(req, "antecedents.gerer")) {
    return refuserPermission("antecedents.gerer");
  }
  normaliserAntecedents();
  const antecedent = db.antecedents.find(
    (antecedent) =>
      antecedent.antecedent_id === req.params[0] &&
      !antecedent.deleted_at &&
      !antecedent._doublon_allergie_legacy,
  );
  if (!antecedent || !estVisible(antecedent, req)) {
    return fail(404, "NOT_FOUND", "Antécédent introuvable.");
  }
  const body = req.body ?? {};
  if (
    body.version !== undefined &&
    Number(body.version) !== Number(antecedent.version ?? 1)
  ) {
    return fail(
      409,
      "VERSION_CONFLICT",
      "Cet antécédent a été modifié entre-temps. Rechargez le dossier avant de modifier à nouveau.",
    );
  }
  const valeur = {
    ...antecedent,
  };
  const liste = [
    "type_antecedent",
    "titre",
    "description",
    "date_debut",
    "date_fin",
    "statut",
    "niveau_gravite",
    "certitude",
    "source_information",
    "portee_visibilite",
    "visible_tous_medecins",
  ];
  for (const item of liste) {
    if (body[item] !== undefined) {
      valeur[item] = body[item];
    }
  }
  if (valeur.type_antecedent === "allergique") {
    return fail(
      400,
      "VALIDATION_ERROR",
      "Une allergie n’est pas un antécédent : utilisez la section Allergies.",
    );
  }
  valeur.type_antecedent = choisirValeur(
    valeur.type_antecedent,
    TYPES_ANTECEDENT,
    antecedent.type_antecedent,
  );
  valeur.statut = choisirValeur(
    valeur.statut,
    STATUTS_ANTECEDENT,
    antecedent.statut,
  );
  valeur.niveau_gravite = choisirValeur(
    valeur.niveau_gravite,
    Object.keys(RANG_SEVERITE_ANTECEDENT),
    antecedent.niveau_gravite,
  );
  valeur.certitude = choisirValeur(
    valeur.certitude,
    CONFIRMATIONS,
    antecedent.certitude ?? "confirmee",
  );
  valeur.source_information = choisirValeur(
    valeur.source_information,
    SOURCES,
    antecedent.source_information ?? "patient",
  );
  if (
    body.portee_visibilite === undefined &&
    body.visible_tous_medecins !== undefined
  ) {
    valeur.portee_visibilite =
      body.visible_tous_medecins === false ? "auteur_uniquement" : "cabinet";
  }
  valeur.visible_tous_medecins =
    valeur.portee_visibilite !== "auteur_uniquement";
  valeur.titre = String(valeur.titre ?? "").trim();
  if (valeur.titre.length < 2) {
    return fail(400, "VALIDATION_ERROR", "Le titre est requis.");
  }
  const resultat = validerDates(valeur);
  if (resultat) {
    return fail(400, "VALIDATION_ERROR", resultat);
  }
  const antecedentDoublon = findAntecedentDoublon(
    valeur,
    antecedent.antecedent_id,
  );
  if (antecedentDoublon) {
    return fail(
      409,
      "ANTECEDENT_DOUBLON",
      `Un antécédent identique existe déjà : « ${antecedentDoublon.titre} ».`,
    );
  }
  Object.assign(antecedent, valeur, {
    modifie_par_utilisateur_id: req.authUserId ?? utilisateurCourantId,
    date_modification: new Date().toISOString(),
    version: Number(antecedent.version ?? 1) + 1,
  });
  ajouterHistorique(
    "antecedent",
    antecedent.antecedent_id,
    antecedent.patient_id,
    "modification",
    req,
    body.motif_modification ?? null,
    antecedent.version,
  );
  return ok(antecedent);
});

del("/api/v1/antecedents/:id", (req) => {
  if (!aPermission(req, "antecedents.gerer")) {
    return refuserPermission("antecedents.gerer");
  }
  normaliserAntecedents();
  const antecedent = db.antecedents.find(
    (antecedent) =>
      antecedent.antecedent_id === req.params[0] &&
      !antecedent.deleted_at &&
      !antecedent._doublon_allergie_legacy,
  );
  if (!antecedent || !estVisible(antecedent, req)) {
    return fail(404, "NOT_FOUND", "Antécédent introuvable.");
  }
  antecedent.deleted_at = new Date().toISOString();
  antecedent.deleted_by = req.authUserId ?? utilisateurCourantId;
  antecedent.version = Number(antecedent.version ?? 1) + 1;
  ajouterHistorique(
    "antecedent",
    antecedent.antecedent_id,
    antecedent.patient_id,
    "retrait",
    req,
    req.body?.motif ?? null,
    antecedent.version,
  );
  return ok({
    success: true,
  });
});

get("/api/v1/antecedents/:id/historique", (req) => {
  if (!aPermission(req, "antecedents.voir")) {
    return refuserPermission("antecedents.voir");
  }
  normaliserAntecedents();
  const antecedent = db.antecedents.find(
    (antecedent) => antecedent.antecedent_id === req.params[0],
  );
  return !antecedent || !estVisible(antecedent, req)
    ? fail(404, "NOT_FOUND", "Antécédent introuvable.")
    : ok(getHistorique("antecedent", antecedent.antecedent_id));
});

get("/api/v1/antecedents/:id", (req) => {
  if (!aPermission(req, "antecedents.voir")) {
    return refuserPermission("antecedents.voir");
  }
  normaliserAntecedents();
  const antecedent = db.antecedents.find(
    (antecedent) =>
      antecedent.antecedent_id === req.params[0] &&
      !antecedent.deleted_at &&
      !antecedent._doublon_allergie_legacy,
  );
  return !antecedent || !estVisible(antecedent, req)
    ? fail(404, "NOT_FOUND", "Antécédent introuvable.")
    : ok(antecedent);
});

post("/api/v1/antecedents/allergies", (req) => {
  if (!aPermission(req, "allergies.gerer")) {
    return refuserPermission("allergies.gerer");
  }
  normaliserAntecedents();
  const body = req.body ?? {};
  if (!body.patient_id) {
    return fail(400, "VALIDATION_ERROR", "Patient requis.");
  }
  if (!db.patients.some((patient) => patient.patient_id === body.patient_id)) {
    return fail(404, "NOT_FOUND", "Patient introuvable.");
  }
  let medicament = null;
  if (
    body.medicament_id &&
    ((medicament = findMedicament(body.medicament_id)), !medicament)
  ) {
    return fail(
      400,
      "VALIDATION_ERROR",
      "Médicament introuvable dans le référentiel.",
    );
  }
  const dci = String(body.dci ?? medicament?.dci ?? "").trim();
  const classeTherapeutique = String(body.classe_therapeutique ?? "").trim();
  if (!dci && !classeTherapeutique && !medicament) {
    return fail(
      400,
      "VALIDATION_ERROR",
      "Précisez au moins la DCI ou la classe thérapeutique de l’allergie.",
    );
  }
  if (
    body.date_decouverte &&
    (!estDateValide(body.date_decouverte) ||
      String(body.date_decouverte).slice(0, 10) > aujourdhui())
  ) {
    return fail(
      400,
      "VALIDATION_ERROR",
      "La date de découverte ne peut pas être dans le futur.",
    );
  }
  const certitude =
    body.certitude ??
    (body.confirmee_par === "suspicion" ? "suspectee" : "confirmee");
  let certitude2 = choisirValeur(certitude, CONFIRMATIONS, "confirmee");
  let statutAllergie = body.statut_allergie
    ? choisirValeur(body.statut_allergie, STATUTS_ALLERGIE, "active")
    : body.active === false
      ? "inactive"
      : "active";
  if (certitude2 === "refutee") {
    statutAllergie = "refutee";
  }
  if (statutAllergie === "refutee") {
    certitude2 = "refutee";
  }
  const porteeVisibilite =
    body.portee_visibilite ??
    (body.visible_tous_medecins === false ? "auteur_uniquement" : "cabinet");
  const medicament2 = {
    allergie_id: `all-${Date.now().toString(36)}`,
    patient_id: body.patient_id,
    medecin_id: getMedecinCourantId(req, body),
    medicament_id: medicament?.medicament_id ?? body.medicament_id ?? null,
    dci: dci || null,
    classe_therapeutique: classeTherapeutique || null,
    type_reaction: body.type_reaction
      ? retirerAccents(String(body.type_reaction))
      : null,
    severite: choisirValeur(
      body.severite,
      Object.keys(RANG_SEVERITE_ALLERGIE),
      "moderee",
    ),
    date_decouverte: body.date_decouverte || null,
    date_derniere_reaction:
      body.date_derniere_reaction || body.date_decouverte || null,
    confirmee_par:
      certitude2 === "suspectee"
        ? "suspicion"
        : body.source_information === "test"
          ? "test"
          : "clinique",
    certitude: certitude2,
    source_information: choisirValeur(
      body.source_information,
      SOURCES,
      "patient",
    ),
    statut_allergie: statutAllergie,
    active: statutAllergie === "active",
    portee_visibilite:
      porteeVisibilite === "auteur_uniquement"
        ? "auteur_uniquement"
        : "cabinet",
    visible_tous_medecins: porteeVisibilite !== "auteur_uniquement",
    commentaire: body.commentaire ? String(body.commentaire) : null,
    cree_par_utilisateur_id: req.authUserId ?? utilisateurCourantId,
    modifie_par_utilisateur_id: req.authUserId ?? utilisateurCourantId,
    date_creation: new Date().toISOString(),
    date_modification: new Date().toISOString(),
    version: 1,
    deleted_at: null,
    deleted_by: null,
  };
  const allergieDoublon = findAllergieDoublon(medicament2);
  if (allergieDoublon) {
    return fail(
      409,
      "ALLERGIE_DOUBLON",
      `Allergie active déjà documentée pour « ${allergieDoublon.dci ?? allergieDoublon.classe_therapeutique} » (${allergieDoublon.allergie_id}). Modifiez l’entrée existante.`,
    );
  }
  db.allergies.unshift(medicament2);
  ajouterHistorique(
    "allergie",
    medicament2.allergie_id,
    medicament2.patient_id,
    "creation",
    req,
    null,
    1,
  );
  marquerRevueAllergies(medicament2.patient_id, req);
  return ok(medicament2, {}, 201);
});

patch("/api/v1/antecedents/allergies/:id", (req) => {
  if (!aPermission(req, "allergies.gerer")) {
    return refuserPermission("allergies.gerer");
  }
  normaliserAntecedents();
  const allergie = db.allergies.find(
    (allergie) =>
      allergie.allergie_id === req.params[0] && !allergie.deleted_at,
  );
  if (!allergie || !estVisible(allergie, req)) {
    return fail(404, "NOT_FOUND", "Allergie introuvable.");
  }
  const body = req.body ?? {};
  if (
    body.version !== undefined &&
    Number(body.version) !== Number(allergie.version ?? 1)
  ) {
    return fail(
      409,
      "VERSION_CONFLICT",
      "Cette allergie a été modifiée entre-temps. Rechargez le dossier avant de modifier à nouveau.",
    );
  }
  const medicament = {
    ...allergie,
  };
  const liste = [
    "medicament_id",
    "dci",
    "classe_therapeutique",
    "type_reaction",
    "severite",
    "date_decouverte",
    "date_derniere_reaction",
    "confirmee_par",
    "certitude",
    "source_information",
    "statut_allergie",
    "active",
    "portee_visibilite",
    "visible_tous_medecins",
    "commentaire",
  ];
  for (const item of liste) {
    if (body[item] !== undefined) {
      medicament[item] = body[item];
    }
  }
  if (medicament.medicament_id) {
    const medicament2 = findMedicament(medicament.medicament_id);
    if (!medicament2) {
      return fail(
        400,
        "VALIDATION_ERROR",
        "Médicament introuvable dans le référentiel.",
      );
    }
    if (!medicament.dci) {
      medicament.dci = medicament2.dci;
    }
  }
  if (
    !medicament.dci &&
    !medicament.classe_therapeutique &&
    !medicament.medicament_id
  ) {
    return fail(
      400,
      "VALIDATION_ERROR",
      "Précisez au moins la DCI ou la classe thérapeutique.",
    );
  }
  if (
    medicament.date_decouverte &&
    (!estDateValide(medicament.date_decouverte) ||
      String(medicament.date_decouverte).slice(0, 10) > aujourdhui())
  ) {
    return fail(
      400,
      "VALIDATION_ERROR",
      "La date de découverte ne peut pas être dans le futur.",
    );
  }
  medicament.severite = choisirValeur(
    medicament.severite,
    Object.keys(RANG_SEVERITE_ALLERGIE),
    allergie.severite,
  );
  medicament.certitude = choisirValeur(
    medicament.certitude,
    CONFIRMATIONS,
    allergie.certitude ?? "confirmee",
  );
  medicament.source_information = choisirValeur(
    medicament.source_information,
    SOURCES,
    allergie.source_information ?? "patient",
  );
  if (body.statut_allergie === undefined && body.active !== undefined) {
    medicament.statut_allergie = body.active ? "active" : "inactive";
  } else {
    medicament.statut_allergie = choisirValeur(
      medicament.statut_allergie,
      STATUTS_ALLERGIE,
      allergie.statut_allergie ?? "active",
    );
  }
  if (medicament.certitude === "refutee") {
    medicament.statut_allergie = "refutee";
  }
  if (medicament.statut_allergie === "refutee") {
    medicament.certitude = "refutee";
  }
  medicament.active = medicament.statut_allergie === "active";
  if (
    body.portee_visibilite === undefined &&
    body.visible_tous_medecins !== undefined
  ) {
    medicament.portee_visibilite =
      body.visible_tous_medecins === false ? "auteur_uniquement" : "cabinet";
  }
  medicament.visible_tous_medecins =
    medicament.portee_visibilite !== "auteur_uniquement";
  medicament.confirmee_par =
    medicament.certitude === "suspectee"
      ? "suspicion"
      : medicament.source_information === "test"
        ? "test"
        : "clinique";
  const allergieDoublon = findAllergieDoublon(medicament, allergie.allergie_id);
  if (allergieDoublon) {
    return fail(
      409,
      "ALLERGIE_DOUBLON",
      `Une allergie active existe déjà pour « ${allergieDoublon.dci ?? allergieDoublon.classe_therapeutique} ».`,
    );
  }
  Object.assign(allergie, medicament, {
    modifie_par_utilisateur_id: req.authUserId ?? utilisateurCourantId,
    date_modification: new Date().toISOString(),
    version: Number(allergie.version ?? 1) + 1,
  });
  ajouterHistorique(
    "allergie",
    allergie.allergie_id,
    allergie.patient_id,
    "modification",
    req,
    body.motif_modification ?? null,
    allergie.version,
  );
  marquerRevueAllergies(allergie.patient_id, req);
  return ok(allergie);
});

del("/api/v1/antecedents/allergies/:id", (req) => {
  if (!aPermission(req, "allergies.gerer")) {
    return refuserPermission("allergies.gerer");
  }
  normaliserAntecedents();
  const allergie = db.allergies.find(
    (allergie) =>
      allergie.allergie_id === req.params[0] && !allergie.deleted_at,
  );
  if (!allergie || !estVisible(allergie, req)) {
    return fail(404, "NOT_FOUND", "Allergie introuvable.");
  }
  allergie.deleted_at = new Date().toISOString();
  allergie.deleted_by = req.authUserId ?? utilisateurCourantId;
  allergie.version = Number(allergie.version ?? 1) + 1;
  ajouterHistorique(
    "allergie",
    allergie.allergie_id,
    allergie.patient_id,
    "retrait",
    req,
    req.body?.motif ?? null,
    allergie.version,
  );
  marquerRevueAllergies(allergie.patient_id, req);
  return ok({
    success: true,
  });
});

get("/api/v1/antecedents/allergies/:id/historique", (req) => {
  if (!aPermission(req, "allergies.voir")) {
    return refuserPermission("allergies.voir");
  }
  normaliserAntecedents();
  const allergie = db.allergies.find(
    (allergie) => allergie.allergie_id === req.params[0],
  );
  return !allergie || !estVisible(allergie, req)
    ? fail(404, "NOT_FOUND", "Allergie introuvable.")
    : ok(getHistorique("allergie", allergie.allergie_id));
});

get("/api/v1/antecedents/allergies", (req) =>
  aPermission(req, "allergies.voir")
    ? ok(
        db.allergies.filter(
          (allergie) => !allergie.deleted_at && estVisible(allergie, req),
        ),
      )
    : refuserPermission("allergies.voir"),
);

get("/api/v1/antecedents", (req) =>
  aPermission(req, "antecedents.voir")
    ? ok(
        db.antecedents.filter(
          (antecedent) =>
            !antecedent.deleted_at &&
            !antecedent._doublon_allergie_legacy &&
            estVisible(antecedent, req),
        ),
      )
    : refuserPermission("antecedents.voir"),
);

get("/api/v1/dossiers-medicaux/patient/:id", (req) => {
  const dossier = mockDossiers.find(
    (dossier) => dossier.patient_id === req.params[0],
  );
  return ok(dossier ?? null);
});

get("/api/v1/hospitalisations/patient/:id", (req) =>
  ok(parPatient(mockHospitalisations, req.params[0])),
);
