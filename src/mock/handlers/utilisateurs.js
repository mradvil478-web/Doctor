import { mockUtilisateurs } from "../../data/mock/utilisateurs.js";
import { creerTokenMock, decalerDateHeure, fail, ok } from "../core.js";
import {
  findUtilisateur,
  listerPermissions,
  revoquerSessions,
  sessionsActives,
  setUtilisateurCourantId,
  utilisateurCourantId,
  utilisateursDb,
  verifierMotDePasse,
} from "../db.js";
import {
  listerMedecins,
  listerUtilisateurs,
  toCompteDemo,
  toUtilisateurApi,
  toUtilisateurListe,
} from "../mappers.js";
import { del, get, patch, post, put } from "../router.js";

get("/health", () =>
  ok({
    status: "ok",
    version: "mock-1.0.0",
    components: {
      database: true,
      storage: true,
      queue: true,
    },
  }),
);

post("/api/v1/auth/login", (req) => {
  const email = String(req.body?.email ?? "")
    .trim()
    .toLowerCase();
  const motDePasse = String(req.body?.mot_de_passe ?? "");
  const utilisateur = mockUtilisateurs.find(
    (utilisateur) => utilisateur.email.toLowerCase() === email,
  );
  if (!utilisateur || !motDePasse) {
    return fail(401, "UNAUTHORIZED", "Email ou mot de passe incorrect.");
  }
  setUtilisateurCourantId(utilisateur.utilisateur_id);
  return ok({
    access_token: creerTokenMock(utilisateur.utilisateur_id),
    refresh_token: creerTokenMock(utilisateur.utilisateur_id),
    expires_in: 12 * 3600,
    utilisateur: toUtilisateurApi(utilisateur),
  });
});

post("/api/v1/auth/refresh", () =>
  ok({
    access_token: creerTokenMock(utilisateurCourantId),
    refresh_token: creerTokenMock(utilisateurCourantId),
    expires_in: 12 * 3600,
  }),
);

post("/api/v1/auth/logout", () => ok(null));

get("/api/v1/auth/me", (req) => {
  const authUserId = req.authUserId ?? utilisateurCourantId;
  const utilisateur = mockUtilisateurs.find(
    (utilisateur) => utilisateur.utilisateur_id === authUserId,
  );
  return utilisateur
    ? ok({
        utilisateur: toUtilisateurApi(utilisateur),
      })
    : fail(401, "UNAUTHORIZED", "Session expirée.");
});

get("/api/v1/utilisateurs/demo-comptes", () =>
  ok(mockUtilisateurs.map(toCompteDemo)),
);

get("/api/v1/utilisateurs/medecins", () => ok(listerMedecins()));

get("/api/v1/utilisateurs", () => ok(listerUtilisateurs()));

post("/api/v1/utilisateurs", (req) => {
  const body = req.body ?? {};
  const nom = String(body.nom ?? "").trim();
  const prenom = String(body.prenom ?? "").trim();
  const email = String(body.email ?? "")
    .trim()
    .toLowerCase();
  const role = body.role === "assistant" ? "assistant" : "medecin";
  if (!nom || !prenom) {
    return fail(400, "VALIDATION_ERROR", "Nom et prénom sont obligatoires.");
  }
  if (!email) {
    return fail(400, "VALIDATION_ERROR", "Email obligatoire.");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return fail(400, "VALIDATION_ERROR", "Adresse email invalide.");
  }
  if (
    utilisateursDb.users.some(
      (user) => !user.deleted_at && user.email.toLowerCase() === email,
    )
  ) {
    return fail(409, "CONFLICT", "Cette adresse email est déjà utilisée.");
  }
  const resultat = verifierMotDePasse(body.mot_de_passe);
  if (resultat.length) {
    return fail(400, "VALIDATION_ERROR", resultat.join(" · "));
  }
  if (role === "medecin" && !body.specialite_id) {
    return fail(
      400,
      "VALIDATION_ERROR",
      "La spécialité est obligatoire pour un médecin.",
    );
  }
  utilisateursDb.seq.user += 1;
  const utilisateurId = `usr-${String(utilisateursDb.seq.user).padStart(3, "0")}`;
  utilisateursDb.users.push({
    utilisateur_id: utilisateurId,
    nom,
    prenom,
    email,
    telephone: body.telephone ? String(body.telephone).trim() : undefined,
    role,
    statut: "actif",
    tentatives_connexion: 0,
    bloque_jusqu_a: null,
    date_creation: new Date().toISOString(),
    derniere_connexion: null,
    deleted_at: null,
    deleted_by: null,
  });
  if (role === "medecin") {
    utilisateursDb.seq.medecin += 1;
    utilisateursDb.medecins.push({
      medecin_id: `med-${String(utilisateursDb.seq.medecin).padStart(3, "0")}`,
      utilisateur_id: utilisateurId,
      specialite_id: body.specialite_id,
      est_proprietaire: false,
      numero_ordre: body.numero_ordre ?? null,
      titre: body.titre === "Pr" ? "Pr" : "Dr",
      tarif_consultation:
        typeof body.tarif_consultation == "number"
          ? body.tarif_consultation
          : undefined,
    });
  } else {
    utilisateursDb.seq.assistant += 1;
    utilisateursDb.assistants.push({
      assistant_id: `ast-${String(utilisateursDb.seq.assistant).padStart(3, "0")}`,
      utilisateur_id: utilisateurId,
      poste: body.poste || "secrétaire",
    });
  }
  return ok(
    toUtilisateurListe(utilisateursDb.users[utilisateursDb.users.length - 1]),
    {},
    201,
  );
});

get("/api/v1/utilisateurs/:id", (req) => {
  const utilisateur = findUtilisateur(req.params[0]);
  return utilisateur
    ? ok(toUtilisateurListe(utilisateur))
    : fail(404, "NOT_FOUND", "Utilisateur introuvable.");
});

patch("/api/v1/utilisateurs/:id", (req) => {
  const utilisateur = findUtilisateur(req.params[0]);
  if (!utilisateur) {
    return fail(404, "NOT_FOUND", "Utilisateur introuvable.");
  }
  const body = req.body ?? {};
  const medecin = utilisateursDb.medecins.find(
    (medecin) => medecin.utilisateur_id === utilisateur.utilisateur_id,
  );
  const assistant = utilisateursDb.assistants.find(
    (assistant) => assistant.utilisateur_id === utilisateur.utilisateur_id,
  );
  if ("nom" in body) {
    if (!String(body.nom).trim()) {
      return fail(400, "VALIDATION_ERROR", "Le nom est obligatoire.");
    }
    utilisateur.nom = String(body.nom).trim();
  }
  if ("prenom" in body) {
    if (!String(body.prenom).trim()) {
      return fail(400, "VALIDATION_ERROR", "Le prénom est obligatoire.");
    }
    utilisateur.prenom = String(body.prenom).trim();
  }
  if ("telephone" in body) {
    utilisateur.telephone = body.telephone ? String(body.telephone) : undefined;
  }
  if (medecin) {
    if ("titre" in body && (body.titre === "Dr" || body.titre === "Pr")) {
      medecin.titre = body.titre;
    }
    if ("numero_ordre" in body) {
      medecin.numero_ordre = body.numero_ordre || null;
    }
    if ("tarif_consultation" in body) {
      medecin.tarif_consultation =
        typeof body.tarif_consultation == "number"
          ? body.tarif_consultation
          : undefined;
    }
  }
  if (assistant && "poste" in body) {
    assistant.poste = body.poste || "secrétaire";
  }
  return ok(toUtilisateurListe(utilisateur));
});

const changerStatut = (utilisateurId, statut) => {
  const utilisateur = findUtilisateur(utilisateurId);
  if (!utilisateur) {
    return fail(404, "NOT_FOUND", "Utilisateur introuvable.");
  }
  const medecin = utilisateursDb.medecins.find(
    (medecin) => medecin.utilisateur_id === utilisateurId,
  );
  if (medecin?.est_proprietaire && statut !== "actif") {
    return fail(
      400,
      "FORBIDDEN",
      "Le compte propriétaire ne peut pas être désactivé.",
    );
  }
  if (["actif", "inactif", "bloque"].includes(statut)) {
    utilisateur.statut = statut;
    if (statut === "actif") {
      utilisateur.tentatives_connexion = 0;
      utilisateur.bloque_jusqu_a = null;
    } else {
      revoquerSessions(utilisateurId);
    }
    return ok(toUtilisateurListe(utilisateur));
  }
  return fail(400, "VALIDATION_ERROR", "Statut invalide.");
};

patch("/api/v1/utilisateurs/:id/statut", (req) => {
  return changerStatut(req.params[0], String(req.body?.statut ?? ""));
});

put("/api/v1/utilisateurs/:id/statut", (req) => {
  return changerStatut(req.params[0], String(req.body?.statut ?? ""));
});

post("/api/v1/utilisateurs/:id/desactiver", (req) =>
  changerStatut(req.params[0], "inactif"),
);

del("/api/v1/utilisateurs/:id", (req) => {
  const id = req.params[0];
  const utilisateur = findUtilisateur(id);
  if (!utilisateur) {
    return fail(404, "NOT_FOUND", "Utilisateur introuvable.");
  }
  const medecin = utilisateursDb.medecins.find(
    (medecin) => medecin.utilisateur_id === id,
  );
  if (medecin?.est_proprietaire) {
    return fail(
      403,
      "FORBIDDEN",
      "Le propriétaire du cabinet ne peut pas être supprimé.",
    );
  }
  if (id === req.authUserId) {
    return fail(
      403,
      "FORBIDDEN",
      "Vous ne pouvez pas supprimer votre propre compte.",
    );
  }
  utilisateur.deleted_at = new Date().toISOString();
  utilisateur.deleted_by = req.authUserId;
  utilisateur.statut = "inactif";
  revoquerSessions(id);
  return ok({
    success: true,
  });
});

post("/api/v1/utilisateurs/:id/reset-password", (req) => {
  const utilisateur = findUtilisateur(req.params[0]);
  if (!utilisateur) {
    return fail(404, "NOT_FOUND", "Utilisateur introuvable.");
  }
  const resultat = verifierMotDePasse(req.body?.nouveau_mot_de_passe);
  if (resultat.length) {
    return fail(400, "VALIDATION_ERROR", resultat.join(" · "));
  }
  const sessionsRevoquees = revoquerSessions(utilisateur.utilisateur_id);
  return ok({
    success: true,
    sessions_revoquees: sessionsRevoquees,
  });
});

get("/api/v1/utilisateurs/:id/permissions", (req) =>
  ok(listerPermissions(req.params[0])),
);

post("/api/v1/utilisateurs/:id/permissions", (req) => {
  const id = req.params[0];
  if (!findUtilisateur(id)) {
    return fail(404, "NOT_FOUND", "Utilisateur introuvable.");
  }
  const { module, action, accordee } = req.body ?? {};
  if (!module || !action) {
    return fail(400, "VALIDATION_ERROR", "Module et action requis.");
  }
  const index = utilisateursDb.grants.findIndex(
    (grant) =>
      grant.utilisateur_id === id &&
      grant.module === module &&
      grant.action === action,
  );
  const objet = {
    utilisateur_id: id,
    module,
    action,
    accordee: accordee !== false,
  };
  if (index >= 0) {
    utilisateursDb.grants[index] = objet;
  } else {
    utilisateursDb.grants.push(objet);
  }
  return ok({
    permission_id: `permg-${id}-${module}-${action}`,
    utilisateur_id: id,
    module,
    action,
    accordee: objet.accordee,
    accordee_par: req.authUserId,
    date_creation: new Date().toISOString(),
  });
});

post("/api/v1/utilisateurs/:id/permissions/bulk", (req) => {
  const id = req.params[0];
  if (!findUtilisateur(id)) {
    return fail(404, "NOT_FOUND", "Utilisateur introuvable.");
  }
  const permissions = Array.isArray(req.body?.permissions)
    ? req.body.permissions
    : [];
  for (const permission of permissions) {
    if (!permission?.module || !permission?.action) {
      continue;
    }
    const index = utilisateursDb.grants.findIndex(
      (grant) =>
        grant.utilisateur_id === id &&
        grant.module === permission.module &&
        grant.action === permission.action,
    );
    const objet = {
      utilisateur_id: id,
      module: permission.module,
      action: permission.action,
      accordee: permission.accordee !== false,
    };
    if (index >= 0) {
      utilisateursDb.grants[index] = objet;
    } else {
      utilisateursDb.grants.push(objet);
    }
  }
  return ok(listerPermissions(id));
});

del("/api/v1/utilisateurs/:id/permissions", (req) => {
  const id = req.params[0];
  const { module, action } = req.body ?? {};
  if (!module || !action) {
    return fail(400, "VALIDATION_ERROR", "Module et action requis.");
  }
  const nbGrants = utilisateursDb.grants.length;
  utilisateursDb.grants = utilisateursDb.grants.filter(
    (grant) =>
      !(
        grant.utilisateur_id === id &&
        grant.module === module &&
        grant.action === action
      ),
  );
  return utilisateursDb.grants.length === nbGrants
    ? fail(404, "NOT_FOUND", "Permission introuvable.")
    : ok({
        success: true,
      });
});

get("/api/v1/utilisateurs/:id/sessions", (req) =>
  ok(
    sessionsActives(req.params[0]).map((utilisateur) => ({
      session_id: utilisateur.session_id,
      utilisateur_id: utilisateur.utilisateur_id,
      ip_address: utilisateur.ip_address ?? null,
      device: utilisateur.device ?? null,
      user_agent: utilisateur.user_agent ?? null,
      date_connexion:
        decalerDateHeure(utilisateur.date_connexion) ??
        utilisateur.date_connexion,
      date_expiration:
        decalerDateHeure(utilisateur.date_expiration) ??
        utilisateur.date_expiration,
      statut: utilisateur.statut,
    })),
  ),
);

del("/api/v1/utilisateurs/:id/sessions", (req) => {
  const id = req.params[0];
  return findUtilisateur(id)
    ? ok({
        sessions_revoquees: revoquerSessions(id),
      })
    : fail(404, "NOT_FOUND", "Utilisateur introuvable.");
});
