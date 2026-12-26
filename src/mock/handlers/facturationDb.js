import {
  mockActes,
  mockDepenses,
  mockFactures,
  mockPaiements,
  mockSessionsCaisse,
} from "../../data/mock/facturation.js";
import { mockMedecins } from "../../data/mock/utilisateurs.js";
import { constantes, consultations } from "../consultationsDb.js";
import {
  DECALAGE_JOURS,
  MS_PAR_JOUR,
  clone,
  dateToMs,
  decalerDateHeure,
  jsonResponse,
  retirerAccents,
} from "../core.js";
import { invoiceDetailStatus } from "../../utils/invoicing.js";
import { findMedecinByUtilisateur } from "../db.js";
import { getIdentitePatient } from "../mappers.js";

const DECALAGE_FACTURATION = DECALAGE_JOURS + 1;

function decalerDateFacture(valeur) {
  if (!valeur || typeof valeur != "string") {
    return valeur ?? null;
  }
  const resultat = dateToMs(valeur);
  return Number.isNaN(resultat)
    ? valeur
    : new Date(resultat + DECALAGE_FACTURATION * MS_PAR_JOUR)
        .toISOString()
        .slice(0, 10);
}

function decalerDateHeureFacture(valeur) {
  if (!valeur || typeof valeur != "string") {
    return valeur ?? null;
  }
  if (valeur.length <= 10) {
    return decalerDateFacture(valeur);
  }
  const resultat = decalerDateFacture(valeur);
  return resultat ? `${resultat}${valeur.slice(10)}` : valeur;
}

export const facturationDb = {
  factures: clone(mockFactures).map((facture) => ({
    ...facture,
    date_facture:
      decalerDateFacture(facture.date_facture) ?? facture.date_facture,
    date_echeance: decalerDateFacture(facture.date_echeance),
    nb_relances: facture.nb_relances ?? 0,
    derniere_relance: null,
    motif_annulation: null,
  })),
  paiements: clone(mockPaiements).map((paiement) => ({
    ...paiement,
    date_paiement:
      decalerDateHeureFacture(paiement.date_paiement) ?? paiement.date_paiement,
  })),
  depenses: clone(mockDepenses).map((depense) => ({
    ...depense,
    date_depense:
      decalerDateFacture(depense.date_depense) ?? depense.date_depense,
  })),
  sessions: clone(mockSessionsCaisse).map((item) => ({
    ...item,
    date_ouverture:
      decalerDateHeureFacture(item.date_ouverture) ?? item.date_ouverture,
    date_fermeture: decalerDateHeureFacture(item.date_fermeture),
  })),
};

export const actes = clone(mockActes).map((acte) => ({
  ...acte,
  medecin_id: acte.medecin_id ?? null,
  personnel: !!acte.medecin_id,
}));

export const arrondir = (valeur) =>
  Math.round((Number(valeur) || 0) * 100) / 100;

export const MODE_ESPECES = "especes";

export const normaliserMode = (valeur) => MODE_ESPECES;

function mapLignesFacture(valeur) {
  return (valeur.lignes ?? []).map((ligne) => {
    const quantite = Number(ligne.quantite) || 1;
    const prixUnitaire =
      Number(ligne.prix_unitaire ?? ligne.prix_unitaire_ht) || 0;
    const remiseLigne = Number(ligne.remise_ligne) || 0;
    return {
      ligne_id: ligne.ligne_id,
      acte_id: ligne.acte_id ?? null,
      designation: ligne.designation,
      quantite,
      prix_unitaire: prixUnitaire,
      remise_ligne: remiseLigne,
      montant: arrondir(quantite * prixUnitaire - remiseLigne),
    };
  });
}

export function calculerFacture(valeur) {
  const resultat = mapLignesFacture(valeur);
  const sousTotal = arrondir(
    resultat.reduce((acc, item) => acc + item.montant, 0),
  );
  const remiseMontant = arrondir(
    Number(valeur.remise_montant) ||
      (sousTotal * (Number(valeur.remise_pct) || 0)) / 100,
  );
  const total = Math.max(0, arrondir(sousTotal - remiseMontant));
  const paye = Math.min(arrondir(Number(valeur.montant_paye) || 0), total);
  return {
    sous_total: sousTotal,
    remise_montant: remiseMontant,
    total,
    paye,
    reste: Math.max(0, arrondir(total - paye)),
  };
}

export function getStatutFacture(valeur) {
  const statut = retirerAccents(String(valeur.statut ?? "en_attente"));
  if (
    statut === "annulee" ||
    statut === "brouillon" ||
    statut === "remboursee"
  ) {
    return statut;
  }
  const facture = calculerFacture(valeur);
  return facture.total > 0 && facture.paye >= facture.total
    ? "payee"
    : facture.paye > 0
      ? "partielle"
      : "en_attente";
}

function getMedecinFacture(medecinId) {
  const medecin = mockMedecins.find(
    (medecin) => medecin.medecin_id === medecinId,
  );
  return medecin
    ? `${medecin.titre ?? "Dr"} ${medecin.utilisateur?.prenom ?? ""} ${medecin.utilisateur?.nom ?? ""}`.trim()
    : "";
}

export function toFactureApi(facture) {
  const facture2 = calculerFacture(facture);
  const identitePatient = getIdentitePatient(facture.patient_id);
  const consultation = facture.consultation_id
    ? consultations.find(
        (consultation) =>
          consultation.consultation_id === facture.consultation_id,
      )
    : null;
  return {
    facture_id: facture.facture_id,
    numero_facture: facture.numero_facture,
    patient_id: facture.patient_id,
    patient_nom: identitePatient.nom,
    patient_prenom: identitePatient.prenom,
    patient_telephone: identitePatient.telephone,
    medecin_id: facture.medecin_id,
    medecin_nom: getMedecinFacture(facture.medecin_id),
    consultation_id: facture.consultation_id ?? null,
    numero_consultation: consultation?.numero_consultation ?? null,
    rdv_id: facture.rdv_id ?? null,
    session_caisse_id: facture.session_caisse_id ?? null,
    date_facture: facture.date_facture,
    date_echeance: facture.date_echeance ?? null,
    statut: getStatutFacture(facture),
    // Ajout SmartClinic (lib/invoicing.ts) : payee/partielle/en_attente/en_retard.
    // Le champ `statut` historique ci-dessus reste inchangé pour les consommateurs existants.
    statut_detail: invoiceDetailStatus({
      ...facture,
      montant_total: facture2.total,
      montant_paye: facture2.paye,
    }),
    lignes: mapLignesFacture(facture),
    sous_total: facture2.sous_total,
    remise_montant: facture2.remise_montant,
    montant_total: facture2.total,
    montant_paye: facture2.paye,
    reste_du: facture2.reste,
    motif_annulation: facture.motif_annulation ?? null,
    nb_relances: facture.nb_relances ?? 0,
    derniere_relance: facture.derniere_relance ?? null,
  };
}

export function toPaiementApi(facture) {
  const facture2 = facturationDb.factures.find(
    (facture2) => facture2.facture_id === facture.facture_id,
  );
  const identitePatient = getIdentitePatient(facture.patient_id);
  return {
    paiement_id: facture.paiement_id,
    numero_paiement: facture.numero_paiement,
    facture_id: facture.facture_id,
    numero_facture: facture2?.numero_facture ?? "",
    patient_id: facture.patient_id,
    patient_nom: identitePatient.nom,
    patient_prenom: identitePatient.prenom,
    session_caisse_id: facture.session_caisse_id ?? null,
    montant: arrondir(Number(facture.montant_paye ?? facture.montant) || 0),
    mode: normaliserMode(facture.mode_paiement ?? facture.mode),
    reference: facture.reference_paiement ?? facture.reference ?? null,
    date_paiement: facture.date_paiement,
  };
}

export function calculerSession(valeur) {
  const paiementsFiltresMappes = facturationDb.paiements
    .filter(
      (paiement) => paiement.session_caisse_id === valeur.session_caisse_id,
    )
    .map(toPaiementApi);
  const totalEspeces = (mode) =>
    arrondir(
      paiementsFiltresMappes
        .filter((paiement) => paiement.mode === mode)
        .reduce((acc, item) => acc + item.montant, 0),
    );
  const totalRecettes = arrondir(
    paiementsFiltresMappes.reduce((acc, item) => acc + item.montant, 0),
  );
  const totalDepenses = arrondir(
    facturationDb.depenses
      .filter(
        (depense) =>
          depense.session_caisse_id === valeur.session_caisse_id &&
          !depense.deleted_at,
      )
      .reduce((acc, item) => acc + (Number(item.montant) || 0), 0),
  );
  const soldeTheorique = arrondir(
    (Number(valeur.fond_de_caisse_initial) || 0) +
      totalRecettes -
      totalDepenses,
  );
  const soldeFinalReel =
    valeur.solde_final_reel === null || valeur.solde_final_reel === undefined
      ? null
      : Number(valeur.solde_final_reel);
  return {
    session_caisse_id: valeur.session_caisse_id,
    numero_session: valeur.numero_session,
    date_ouverture: valeur.date_ouverture,
    date_fermeture: valeur.date_fermeture ?? null,
    fond_initial: Number(valeur.fond_de_caisse_initial) || 0,
    total_recettes: totalRecettes,
    total_especes: totalEspeces("especes"),
    total_cheques: totalEspeces("cheque"),
    total_cb: totalEspeces("CB"),
    total_virements: totalEspeces("virement"),
    total_chifa: totalEspeces("chifa"),
    total_mutuelle: totalEspeces("mutuelle"),
    total_depenses: totalDepenses,
    solde_theorique: soldeTheorique,
    solde_reel: soldeFinalReel,
    ecart:
      soldeFinalReel === null
        ? null
        : arrondir(soldeFinalReel - soldeTheorique),
    statut: retirerAccents(String(valeur.statut ?? "ouverte")),
    paiements: paiementsFiltresMappes,
  };
}

export function getSessionOuverte() {
  return (
    facturationDb.sessions.find(
      (session) => retirerAccents(String(session.statut)) === "ouverte",
    ) ?? null
  );
}

export function prochainNumero(valeur, numeros) {
  const fullYear = new Date().getFullYear();
  const total = numeros.reduce((acc, item) => {
    const condition = Number(String(item).split("-").pop()) || 0;
    return condition > acc ? condition : acc;
  }, 0);
  return `${valeur}-${fullYear}-${String(total + 1).padStart(5, "0")}`;
}

export function toConstantesApi(consultation, utilisateurId) {
  const constante = consultation.consultation_id
    ? constantes.find(
        (constante) =>
          constante.consultation_id === consultation.consultation_id,
      )
    : undefined;
  const objet = {
    patient_id: consultation.patient_id,
    temperature_c: consultation.temperature_c ?? null,
    fc_bpm: consultation.fc_bpm ?? null,
    fr_rpm: consultation.fr_rpm ?? null,
    pas_mmhg: consultation.pas_mmhg ?? null,
    pad_mmhg: consultation.pad_mmhg ?? null,
    spo2_pct: consultation.spo2_pct ?? null,
    glycemie_g_l: consultation.glycemie_g_l ?? null,
    poids_kg: consultation.poids_kg ?? null,
    taille_cm: consultation.taille_cm ?? null,
  };
  if (constante) {
    Object.assign(constante, objet, {
      date_mesure: new Date().toISOString(),
    });
    return constante;
  }
  const objet2 = {
    constantes_id: `cst-${Date.now().toString(36)}`,
    consultation_id: consultation.consultation_id ?? null,
    medecin_id:
      findMedecinByUtilisateur(utilisateurId ?? "")?.medecin_id ?? "med-001",
    date_mesure: new Date().toISOString(),
    ...objet,
  };
  constantes.push(objet2);
  return objet2;
}

function decalerConstantes(valeur) {
  return valeur.map((item) => ({
    ...item,
    date_mesure: decalerDateHeure(item.date_mesure),
  }));
}

export function repondreConstantes(valeur) {
  return jsonResponse({
    success: true,
    data: decalerConstantes(valeur),
    meta: {
      page: 1,
      limit: valeur.length || 1,
      total: valeur.length,
      total_pages: 1,
    },
  });
}
