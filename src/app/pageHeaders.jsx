import {
  ListFilter,
  Settings,
  Stethoscope,
  UserCog,
  UserRound,
  Users,
} from "lucide-react";

export function getPageHeaders() {
  return {
    Patients: {
      title: "Patients",
      subtitle: "Gérez vos dossiers patients",
      icon: Users,
    },
    Dossier: {
      title: "Dossier patient",
      subtitle: "",
      icon: Users,
    },
    Visite: {
      title: "Nouvelle visite",
      subtitle: "",
      icon: Stethoscope,
    },
    Utilisateurs: {
      title: "Utilisateurs",
      subtitle: "Comptes, rôles et permissions du cabinet",
      icon: UserCog,
    },
    Parametres: {
      title: "Paramètres",
      subtitle: "Configuration du cabinet et préférences",
      icon: Settings,
    },
    MonEspace: {
      title: "Mon espace",
      subtitle: "Vos actes à facturer, paramètres et préférences personnels",
      icon: UserRound,
    },
    ListesConsultation: {
      title: "Mes listes de consultation",
      subtitle: "Motifs et diagnostics proposés dans l’onglet Consultation",
      icon: ListFilter,
    },
  };
}
