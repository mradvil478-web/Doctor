import { mockImportsAppareils } from "../../data/mock/appareils.js";
import { mockAcomptes, mockTarifs } from "../../data/mock/facturation.js";
import {
  aujourdhui,
  clone,
  creerTokenMock,
  fail,
  ok,
  retirerAccents,
} from "../core.js";
import { db, findMedecinByUtilisateur, utilisateurCourantId } from "../db.js";
import {
  MODE_ESPECES,
  actes,
  arrondir,
  calculerFacture,
  calculerSession,
  facturationDb,
  getSessionOuverte,
  getStatutFacture,
  normaliserMode,
  prochainNumero,
  toFactureApi,
  toPaiementApi,
} from "./facturationDb.js";
import { getIdentitePatient } from "../mappers.js";
import { del, get, post, put } from "../router.js";

function listerFactures(valeur = () => true) {
  return facturationDb.factures.filter(valeur).map((facture) => {
    const facture2 = calculerFacture(facture);
    return {
      ...facture,
      statut: getStatutFacture(facture),
      montant_total: facture2.total,
      montant_total_ttc: facture2.total,
      montant_paye: facture2.paye,
      reste_du: facture2.reste,
    };
  });
}

const toNumber = (valeur) =>
  typeof valeur == "number" ? valeur : Number(valeur) || 0;

post("/api/v1/facturation/factures", (req) => {
  const body = req.body ?? {};
  if (!db.patients.some((patient) => patient.patient_id === body.patient_id)) {
    return fail(400, "PATIENT_INCONNU", "Patient introuvable.");
  }
  const lignesFiltres = Array.isArray(body.lignes)
    ? body.lignes.filter(
        (ligne) => ligne && String(ligne.designation ?? "").trim(),
      )
    : [];
  if (!lignesFiltres.length) {
    return fail(
      400,
      "LIGNES_VIDES",
      "La facture doit contenir au moins une ligne.",
    );
  }
  if (body.consultation_id) {
    const facture = facturationDb.factures.find(
      (facture) =>
        facture.consultation_id === body.consultation_id &&
        !facture.deleted_at &&
        getStatutFacture(facture) !== "annulee",
    );
    if (facture) {
      return fail(
        409,
        "FACTURE_EXISTANTE",
        `Une facture existe déjà pour cette consultation (${facture.numero_facture}).`,
      );
    }
  }
  const factureId = `fac-${Date.now().toString(36)}`;
  const facture = {
    facture_id: factureId,
    numero_facture: prochainNumero(
      "FAC",
      facturationDb.factures.map((facture) => facture.numero_facture),
    ),
    patient_id: body.patient_id,
    medecin_id: body.medecin_id ?? "med-001",
    consultation_id: body.consultation_id ?? null,
    rdv_id: body.rdv_id ?? null,
    session_caisse_id: body.session_caisse_id ?? null,
    organisme_assurance: body.organisme_assurance ?? null,
    taux_remboursement_pct: body.taux_remboursement_pct ?? null,
    remise_pct: body.remise_pct ?? null,
    remise_montant: null,
    montant_paye: 0,
    mode_paiement: null,
    date_facture: aujourdhui(),
    date_echeance: body.date_echeance ?? null,
    lignes: lignesFiltres.map((ligne, index) => ({
      ligne_id: `lig-${factureId}-${index + 1}`,
      acte_id: ligne.acte_id ?? null,
      designation: String(ligne.designation).trim(),
      quantite: Math.max(1, Number(ligne.quantite) || 1),
      prix_unitaire: arrondir(
        ligne.prix_unitaire_ht ?? ligne.prix_unitaire ?? 0,
      ),
      remise_ligne: arrondir(ligne.remise_ligne ?? 0),
    })),
    _live: true,
    deleted_at: null,
  };
  facturationDb.factures.unshift(facture);
  return ok(toFactureApi(facture), {}, 201);
});

function toSessionCaisseApi(valeur) {
  const session = calculerSession(valeur);
  return {
    session_caisse_id: valeur.session_caisse_id,
    numero_session: valeur.numero_session,
    date_ouverture: valeur.date_ouverture,
    date_fermeture: valeur.date_fermeture ?? null,
    ouvert_par: valeur.ouvert_par ?? null,
    ferme_par: valeur.ferme_par ?? null,
    valide_par: valeur.valide_par ?? null,
    fond_de_caisse_initial: session.fond_initial,
    total_recettes: session.total_recettes,
    total_especes: session.total_especes,
    total_cheques: session.total_cheques,
    total_cb: session.total_cb,
    total_chifa: session.total_chifa,
    total_virement: session.total_virements,
    total_mutuelle: session.total_mutuelle,
    total_depenses_caisse: session.total_depenses,
    solde_final_theorique: session.solde_theorique,
    solde_final_reel: session.solde_reel,
    ecart: session.ecart,
    statut:
      session.statut === "fermee"
        ? "fermee"
        : session.statut === "validee"
          ? "validee"
          : "ouverte",
  };
}

get("/api/v1/caisse/session-active", () => {
  const sessionOuverte = getSessionOuverte();
  return ok(sessionOuverte ? toSessionCaisseApi(sessionOuverte) : null);
});

get("/api/v1/caisse/sessions", () =>
  ok(
    facturationDb.sessions
      .filter((session) => !session.deleted_at)
      .slice()
      .sort((a, b) =>
        String(b.date_ouverture).localeCompare(String(a.date_ouverture)),
      )
      .map(toSessionCaisseApi),
  ),
);

get("/api/v1/caisse/paiements", (req) => {
  const sessionId = req.url.searchParams.get("session_id");
  const paiementsFiltresMappes = facturationDb.paiements
    .filter(
      (paiement) => !sessionId || paiement.session_caisse_id === sessionId,
    )
    .slice()
    .sort((a, b) =>
      String(b.date_paiement).localeCompare(String(a.date_paiement)),
    )
    .map((paiement) => {
      const facture = facturationDb.factures.find(
        (facture) => facture.facture_id === paiement.facture_id,
      );
      const identitePatient = getIdentitePatient(paiement.patient_id);
      return {
        paiement_id: paiement.paiement_id,
        numero_paiement: paiement.numero_paiement,
        facture_id: paiement.facture_id,
        numero_facture: facture?.numero_facture ?? "",
        patient_id: paiement.patient_id,
        patient_nom: identitePatient.nom,
        patient_prenom: identitePatient.prenom,
        session_caisse_id: paiement.session_caisse_id ?? null,
        montant_paye: arrondir(
          Number(paiement.montant_paye ?? paiement.montant) || 0,
        ),
        mode_paiement: normaliserMode(paiement.mode_paiement ?? paiement.mode),
        encaisse_par: paiement.encaisse_par ?? null,
        date_paiement: paiement.date_paiement,
      };
    });
  return ok(paiementsFiltresMappes);
});

post("/api/v1/caisse/ouvrir", (req) => {
  if (getSessionOuverte()) {
    return fail(
      409,
      "SESSION_DEJA_OUVERTE",
      "Une session de caisse est déjà ouverte.",
    );
  }
  const fondDeCaisseInitial = arrondir(req.body?.fond_de_caisse_initial ?? 0);
  if (!(fondDeCaisseInitial >= 0)) {
    return fail(
      400,
      "VALIDATION_ERROR",
      "Le fond de caisse doit être positif ou nul.",
    );
  }
  const valeur = {
    session_caisse_id: `sess-${Date.now().toString(36)}`,
    numero_session: prochainNumero(
      "CAISSE",
      facturationDb.sessions.map((session) => session.numero_session),
    ),
    date_ouverture: new Date().toISOString(),
    date_fermeture: null,
    ouvert_par: req.authUserId ?? null,
    ferme_par: null,
    valide_par: null,
    fond_de_caisse_initial: fondDeCaisseInitial,
    statut: "ouverte",
    deleted_at: null,
  };
  facturationDb.sessions.unshift(valeur);
  return ok(toSessionCaisseApi(valeur), {}, 201);
});

post("/api/v1/caisse/fermer", (req) => {
  const sessionOuverte = getSessionOuverte();
  if (!sessionOuverte) {
    return fail(
      409,
      "AUCUNE_SESSION_OUVERTE",
      "Aucune session de caisse ouverte.",
    );
  }
  const resultat = arrondir(req.body?.solde_final_reel ?? NaN);
  if (resultat >= 0) {
    sessionOuverte.solde_final_reel = resultat;
    sessionOuverte.date_fermeture = new Date().toISOString();
    sessionOuverte.ferme_par = req.authUserId ?? null;
    sessionOuverte.statut = "fermee";
    return ok(toSessionCaisseApi(sessionOuverte));
  }
  return fail(
    400,
    "VALIDATION_ERROR",
    "Le solde réel compté doit être positif ou nul.",
  );
});

post("/api/v1/caisse/:id/valider", (req) => {
  const session = facturationDb.sessions.find(
    (session) => session.session_caisse_id === req.params[0],
  );
  if (session) {
    if (retirerAccents(String(session.statut)) !== "fermee") {
      return fail(
        409,
        "STATUT_INVALIDE",
        "Seule une session fermée peut être validée.",
      );
    }
    session.statut = "validee";
    session.valide_par = req.authUserId ?? null;
    return ok(toSessionCaisseApi(session));
  }
  return fail(404, "NOT_FOUND", "Session introuvable.");
});

post("/api/v1/paiements", (req) => {
  const body = req.body ?? {};
  const modePaiement = retirerAccents(
    String(body.mode_paiement ?? MODE_ESPECES),
  ).toLowerCase();
  if (!["especes", "espece", "cash"].includes(modePaiement)) {
    return fail(
      400,
      "MODE_PAIEMENT_INVALIDE",
      "Seul le paiement en espèces (Cash) est accepté.",
    );
  }
  const facture = facturationDb.factures.find(
    (facture) => facture.facture_id === body.facture_id && !facture.deleted_at,
  );
  if (!facture) {
    return fail(404, "FACTURE_INCONNUE", "Facture introuvable.");
  }
  if (body.patient_id && facture.patient_id !== body.patient_id) {
    return fail(
      400,
      "PATIENT_MISMATCH",
      "Le patient ne correspond pas à la facture.",
    );
  }
  const montantPaye = arrondir(body.montant_paye ?? body.montant ?? 0);
  if (!(montantPaye > 0)) {
    return fail(
      400,
      "MONTANT_INVALIDE",
      "Le montant du paiement doit être positif.",
    );
  }
  const { reste } = calculerFacture(facture);
  if (montantPaye > reste + 1e-9) {
    return fail(
      409,
      "PAIEMENT_EXCESSIF",
      `Le paiement (${montantPaye} DA) dépasse le reste dû (${reste} DA).`,
    );
  }
  const facture2 = {
    paiement_id: `pai-${Date.now().toString(36)}`,
    numero_paiement: prochainNumero(
      "PAI",
      facturationDb.paiements.map((paiement) => paiement.numero_paiement),
    ),
    facture_id: facture.facture_id,
    patient_id: facture.patient_id,
    session_caisse_id: body.session_caisse_id ?? null,
    montant_paye: montantPaye,
    mode_paiement: MODE_ESPECES,
    reference_paiement: null,
    encaisse_par: null,
    date_paiement: aujourdhui(),
    _live: true,
    deleted_at: null,
  };
  facturationDb.paiements.unshift(facture2);
  facture.montant_paye = arrondir((facture.montant_paye ?? 0) + montantPaye);
  facture.mode_paiement = facture2.mode_paiement;
  return ok(toPaiementApi(facture2), {}, 201);
});

get("/api/v1/facturation/factures/patient/:id", (req) =>
  ok(listerFactures((patient) => patient.patient_id === req.params[0])),
);

get("/api/v1/facturation/factures/medecin/:id", (req) => {
  const statut = req.url.searchParams.get("statut");
  return ok(
    listerFactures(
      (medecin) =>
        medecin.medecin_id === req.params[0] &&
        (!statut || medecin.statut === statut),
    ),
  );
});

get("/api/v1/facturation/factures/:id", (req) => {
  const facture = listerFactures(
    (facture) => facture.facture_id === req.params[0],
  )[0];
  return facture
    ? ok({
        ...facture,
        lignes: facture.lignes ?? [],
      })
    : fail(404, "NOT_FOUND", "Facture introuvable.");
});

get("/api/v1/facturation/factures", () => ok(listerFactures()));

get("/api/v1/facturation/actes", (req) => {
  const medecinId = req.url.searchParams.get("medecin_id");
  const actesFiltres = actes.filter(
    (acte) =>
      acte.actif !== false &&
      !acte.deleted_at &&
      (!medecinId || !acte.medecin_id || acte.medecin_id === medecinId),
  );
  return ok(clone(actesFiltres));
});

post("/api/v1/facturation/actes", (req) => {
  const body = req.body ?? {};
  const medecinId = findMedecinByUtilisateur(req.authUserId ?? "")?.medecin_id;
  if (medecinId && body.medecin_id && body.medecin_id !== medecinId) {
    return fail(
      403,
      "FORBIDDEN",
      "Vous ne pouvez créer un acte que dans votre propre liste.",
    );
  }
  const nomActe = String(body.nom_acte ?? "").trim();
  const tarifBase = arrondir(body.tarif_base);
  if (!nomActe) {
    return fail(400, "VALIDATION_ERROR", "Le nom de l’acte est requis.");
  }
  if (!(tarifBase >= 0)) {
    return fail(400, "VALIDATION_ERROR", "Le tarif doit être positif ou nul.");
  }
  const valeur = {
    acte_id: `acte-perso-${Date.now().toString(36)}`,
    code_acte: String(body.code_acte ?? "").trim() || null,
    nom_acte: nomActe,
    description: body.description ?? null,
    duree_estimee_min: body.duree_estimee_min ?? null,
    tarif_base: tarifBase,
    tva_applicable: false,
    taux_tva_pct: 0,
    remboursable: body.remboursable ?? false,
    taux_remboursement_cnas: body.taux_remboursement_cnas ?? null,
    taux_remboursement_casnos: body.taux_remboursement_casnos ?? null,
    actif: true,
    medecin_id:
      body.medecin_id ??
      findMedecinByUtilisateur(req.authUserId ?? "")?.medecin_id ??
      null,
    personnel: true,
    deleted_at: null,
    deleted_by: null,
  };
  actes.unshift(valeur);
  return ok(clone(valeur), {}, 201);
});

put("/api/v1/facturation/actes/:id", (req) => {
  const acte = actes.find((acte) => acte.acte_id === req.params[0]);
  if (!acte || acte.deleted_at) {
    return fail(404, "NOT_FOUND", "Acte introuvable.");
  }
  if (!acte.medecin_id) {
    return fail(
      403,
      "FORBIDDEN",
      "Le catalogue cabinet ne peut pas être modifié ici.",
    );
  }
  const medecinId = findMedecinByUtilisateur(req.authUserId ?? "")?.medecin_id;
  if (medecinId && acte.medecin_id !== medecinId) {
    return fail(403, "FORBIDDEN", "Cet acte appartient à un autre médecin.");
  }
  const body = req.body ?? {};
  if (body.medecin_id && body.medecin_id !== acte.medecin_id) {
    return fail(403, "FORBIDDEN", "Cet acte appartient à un autre médecin.");
  }
  const nomActe = String(body.nom_acte ?? acte.nom_acte).trim();
  const resultat = arrondir(body.tarif_base ?? acte.tarif_base);
  if (nomActe) {
    if (resultat >= 0) {
      acte.nom_acte = nomActe;
      acte.code_acte =
        String(body.code_acte ?? acte.code_acte ?? "").trim() || null;
      acte.tarif_base = resultat;
      if (typeof body.description == "string") {
        acte.description = body.description;
      }
      return ok(clone(acte));
    }
    return fail(400, "VALIDATION_ERROR", "Le tarif doit être positif ou nul.");
  }
  return fail(400, "VALIDATION_ERROR", "Le nom de l’acte est requis.");
});

del("/api/v1/facturation/actes/:id", (req) => {
  const acte = actes.find((acte) => acte.acte_id === req.params[0]);
  if (!acte || acte.deleted_at) {
    return fail(404, "NOT_FOUND", "Acte introuvable.");
  }
  if (!acte.medecin_id) {
    return fail(
      403,
      "FORBIDDEN",
      "Le catalogue cabinet ne peut pas être supprimé ici.",
    );
  }
  const medecinId = findMedecinByUtilisateur(req.authUserId ?? "")?.medecin_id;
  if (medecinId && acte.medecin_id !== medecinId) {
    return fail(403, "FORBIDDEN", "Cet acte appartient à un autre médecin.");
  }
  acte.actif = false;
  acte.deleted_at = new Date().toISOString();
  acte.deleted_by = req.authUserId ?? null;
  return ok({
    success: true,
    acte_id: acte.acte_id,
  });
});

get("/api/v1/facturation/tarifs/:id", (req) =>
  ok(mockTarifs.filter((tarif) => tarif.medecin_id === req.params[0])),
);

get("/api/v1/facturation/consultation-actes", () => ok([]));

get("/api/v1/paiements/solde/patient/:id", (req) => {
  const factures = listerFactures(
    (patient) => patient.patient_id === req.params[0],
  );
  const totalFactures = factures.reduce(
    (acc, item) => acc + toNumber(item.montant_total),
    0,
  );
  const totalPaye = factures.reduce(
    (acc, item) => acc + toNumber(item.montant_paye),
    0,
  );
  const totalAcomptes = mockAcomptes
    .filter((acompte) => acompte.patient_id === req.params[0])
    .reduce((acc, item) => acc + toNumber(item.montant), 0);
  return ok({
    patient_id: req.params[0],
    total_factures: totalFactures,
    total_paye: totalPaye,
    total_reste_du: Math.max(0, totalFactures - totalPaye),
    total_acomptes: totalAcomptes,
    acomptes_non_rattaches: 0,
    solde_net: totalAcomptes - Math.max(0, totalFactures - totalPaye),
  });
});

get("/api/v1/appareils/imports/:id/token", (req) => {
  const importsAppareil = mockImportsAppareils.find(
    (importsAppareil) =>
      importsAppareil.import_id === req.params[0] ||
      importsAppareil.id === req.params[0],
  );
  return ok({
    token: creerTokenMock(utilisateurCourantId),
    format: importsAppareil?.format ?? "dicom",
    has_waveform: !!importsAppareil?.has_waveform,
  });
});
