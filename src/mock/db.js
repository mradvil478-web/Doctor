import { mockAttente, mockConges, mockRdvs } from "../data/mock/agenda.js";
import { mockDeclarationsMdo } from "../data/mock/declarations.js";
import { chargerMedicaments } from "../data/mock/medicaments.js";
import { mockNotifications, mockRappels } from "../data/mock/notifications.js";
import {
  mockAllergies,
  mockAntecedents,
  mockPatients,
} from "../data/mock/patients.js";
import {
  mockAssistants,
  mockMedecins,
  mockPermissions,
  mockPermissionsAssistant,
  mockPermissionsMedecin,
  mockPermissionsUtilisateur,
  mockSessions,
  mockUtilisateurs,
} from "../data/mock/utilisateurs.js";
import { clone, fail } from "./core.js";

export const db = {
  patients: clone(mockPatients),
  rdvs: clone(mockRdvs),
  conges: clone(mockConges),
  attente: clone(mockAttente),
  notifications: clone(mockNotifications),
  rappels: clone(mockRappels),
  // Rempli à la demande par assurerMedicaments() (voir plus bas).
  medicaments: [],
  antecedents: clone(mockAntecedents),
  allergies: clone(mockAllergies),
  declarations: clone(mockDeclarationsMdo),
};

// Le référentiel des médicaments est volumineux : il est chargé dans un
// chunk séparé, mémoïsé ici. Les requêtes de l'API simulée attendent cette
// promesse avant d'être servies (voir handleRequest dans mock/install.js),
// pour qu'aucune route ne travaille sur un référentiel vide.
let promesseMedicaments = null;

export function assurerMedicaments() {
  if (!promesseMedicaments) {
    promesseMedicaments = chargerMedicaments()
      .then((liste) => {
        db.medicaments = liste;
        return liste;
      })
      .catch((erreur) => {
        // On laisse l'application fonctionner sans référentiel plutôt que de
        // bloquer toutes les routes ; un prochain appel retentera le chargement.
        promesseMedicaments = null;
        console.warn("[MockAPI] référentiel des médicaments indisponible", erreur);
        return [];
      });
  }
  return promesseMedicaments;
}

export function prechargerMedicaments() {
  assurerMedicaments();
}

export let utilisateurCourantId = "usr-001";

export function setUtilisateurCourantId(valeur) {
  utilisateurCourantId = valeur;
  return valeur;
}

export function findMedecinByUtilisateur(utilisateurId) {
  return mockMedecins.find(
    (medecin) => medecin.utilisateur_id === utilisateurId,
  );
}

export function findAssistantByUtilisateur(utilisateurId) {
  return mockAssistants.find(
    (assistant) => assistant.utilisateur_id === utilisateurId,
  );
}

const codesPermissions = new Map(
  mockPermissions.map((permission) => [
    permission.permission_id,
    permission.code,
  ]),
);

export function getPermissionsUtilisateur(utilisateurId) {
  const medecinByUtilisateur = findMedecinByUtilisateur(utilisateurId);
  let codes;
  if (medecinByUtilisateur?.est_proprietaire) {
    codes = mockPermissions.map((permission) => permission.code);
  } else {
    codes = (
      medecinByUtilisateur ? mockPermissionsMedecin : mockPermissionsAssistant
    )
      .map((item) => codesPermissions.get(item.permission_id))
      .filter(Boolean);
  }
  const ensemble = new Set(codes);
  for (const utilisateur of mockPermissionsUtilisateur) {
    if (utilisateur.utilisateur_id !== utilisateurId) {
      continue;
    }
    const codePermission = codesPermissions.get(utilisateur.permission_id);
    if (codePermission) {
      ensemble.add(codePermission);
    }
  }
  for (const utilisateur of utilisateursDb.grants) {
    if (utilisateur.utilisateur_id !== utilisateurId) {
      continue;
    }
    const texte = `${utilisateur.module}.${utilisateur.action}`;
    if (utilisateur.accordee) {
      ensemble.add(texte);
    } else {
      ensemble.delete(texte);
    }
  }
  return ensemble;
}

export function aPermission(req, permission) {
  const authUserId = req.authUserId ?? utilisateurCourantId;
  return getPermissionsUtilisateur(authUserId).has(permission);
}

export function refuserPermission(valeur) {
  return fail(
    403,
    "FORBIDDEN",
    `Permission « ${valeur} » requise pour cette action. Demandez au propriétaire du cabinet de vous l'accorder (Utilisateurs → Permissions).`,
  );
}

export const utilisateursDb = {
  users: mockUtilisateurs.map((utilisateur) => ({
    ...utilisateur,
  })),
  medecins: mockMedecins.map((medecin) => ({
    ...medecin,
  })),
  assistants: mockAssistants.map((assistant) => ({
    ...assistant,
  })),
  sessions: mockSessions.map((session) => ({
    ...session,
  })),
  grants: [
    {
      utilisateur_id: "usr-003",
      module: "patients",
      action: "voir",
      accordee: true,
    },
    {
      utilisateur_id: "usr-003",
      module: "patients",
      action: "creer",
      accordee: true,
    },
    {
      utilisateur_id: "usr-003",
      module: "consultations",
      action: "voir",
      accordee: true,
    },
    {
      utilisateur_id: "usr-003",
      module: "agenda",
      action: "voir",
      accordee: true,
    },
    {
      utilisateur_id: "usr-003",
      module: "agenda",
      action: "modifier",
      accordee: true,
    },
    {
      utilisateur_id: "usr-003",
      module: "caisse",
      action: "voir",
      accordee: true,
    },
    {
      utilisateur_id: "usr-003",
      module: "caisse",
      action: "ouvrir",
      accordee: true,
    },
    {
      utilisateur_id: "usr-002",
      module: "patients",
      action: "voir",
      accordee: true,
    },
    {
      utilisateur_id: "usr-002",
      module: "consultations",
      action: "voir",
      accordee: true,
    },
    {
      utilisateur_id: "usr-002",
      module: "consultations",
      action: "creer",
      accordee: true,
    },
    {
      utilisateur_id: "usr-002",
      module: "ordonnances",
      action: "voir",
      accordee: true,
    },
    {
      utilisateur_id: "usr-002",
      module: "bilans",
      action: "voir",
      accordee: true,
    },
  ],
  seq: {
    user: 3,
    medecin: 2,
    assistant: 1,
  },
};

export const findUtilisateur = (utilisateurId) =>
  utilisateursDb.users.find(
    (user) => user.utilisateur_id === utilisateurId && !user.deleted_at,
  );

export function verifierMotDePasse(valeur) {
  const liste = [];
  if (typeof valeur != "string" || valeur.length < 12) {
    liste.push("Minimum 12 caractères requis");
  }
  if (!/[A-Z]/.test(valeur)) {
    liste.push("Au moins une majuscule requise");
  }
  if (!/[a-z]/.test(valeur)) {
    liste.push("Au moins une minuscule requise");
  }
  if (!/[0-9]/.test(valeur)) {
    liste.push("Au moins un chiffre requis");
  }
  if (!/[^A-Za-z0-9]/.test(valeur)) {
    liste.push("Au moins un caractère spécial requis");
  }
  return liste;
}

export const sessionsActives = (utilisateurId) =>
  utilisateursDb.sessions.filter(
    (session) =>
      session.utilisateur_id === utilisateurId && session.statut === "active",
  );

export const revoquerSessions = (utilisateurId) => {
  const resultat = sessionsActives(utilisateurId);
  resultat.forEach((item) => {
    item.statut = "revoquee";
  });
  return resultat.length;
};

export const listerPermissions = (utilisateurId) =>
  utilisateursDb.grants
    .filter((grant) => grant.utilisateur_id === utilisateurId)
    .map((grant, index) => ({
      permission_id: `permg-${utilisateurId}-${grant.module}-${grant.action}-${index}`,
      utilisateur_id: utilisateurId,
      module: grant.module,
      action: grant.action,
      accordee: grant.accordee,
      accordee_par: "usr-001",
      date_creation: "2025-01-05T09:00:00+01:00",
    }))
    .sort(
      (a, b) =>
        a.module.localeCompare(b.module) || a.action.localeCompare(b.action),
    );
