import { useEffect, useState } from "react";
import {
  Armchair,
  CalendarDays,
  ListFilter,
  Settings,
  UserCog,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";

export const APP_NAME = "SmartClinic Pro";

export const APP_TAGLINE = "Plateforme médicale";

function readCssVariable(valeur, defaut = "") {
  return typeof window === "undefined"
    ? defaut
    : getComputedStyle(document.documentElement)
        .getPropertyValue(valeur)
        .trim() || defaut;
}

export function getTopbarHeight() {
  return typeof window === "undefined"
    ? 52
    : parseInt(readCssVariable("--mobile-topbar-h", "52"), 10);
}

export function useAppBreakpoint() {
  const [innerWidth, setInnerWidth] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth : 1200,
  );
  useEffect(() => {
    const onResize = () => setInnerWidth(window.innerWidth);
    window.addEventListener("resize", onResize, {
      passive: true,
    });
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return {
    isMobile: innerWidth < 768,
    isTablet: innerWidth >= 768 && innerWidth < 1024,
    isDesktop: innerWidth >= 1024,
    width: innerWidth,
  };
}

const ROUTE_PATHS = {
  Patients: "/patients",
  Dossier: "/patients",
  Visite: "/patients",
  Agenda: "/agenda",
  SalleAttente: "/salle-attente",
  Finances: "/finances",
  Utilisateurs: "/utilisateurs",
  Parametres: "/parametres",
  MonEspace: "/mon-espace",
  ListesConsultation: "/listes-consultation",
};

export const DEFAULT_ROUTE = "Patients";

export function pushRoute(nav) {
  const pathname =
    nav.route === "Dossier" && nav.patientId
      ? `/patients/${nav.patientId}`
      : nav.route === "Visite" && nav.patientId
        ? `/patients/${nav.patientId}/visite`
        : ROUTE_PATHS[nav.route];
  if (window.location.pathname !== pathname) {
    window.history.pushState(
      {
        nav,
      },
      "",
      pathname,
    );
  }
}

export function parseLocation() {
  const pathname = window.location.pathname;
  if (/^\/agenda\/?$/.test(pathname)) {
    return {
      route: "Agenda",
    };
  }
  if (/^\/salle-attente\/?$/.test(pathname)) {
    return {
      route: "SalleAttente",
    };
  }
  if (/^\/finances\/?$/.test(pathname)) {
    return {
      route: "Finances",
    };
  }
  if (/^\/utilisateurs\/?$/.test(pathname)) {
    return {
      route: "Utilisateurs",
    };
  }
  if (/^\/mon-espace\/?$/.test(pathname)) {
    return {
      route: "MonEspace",
    };
  }
  if (/^\/parametres\/?$/.test(pathname)) {
    return {
      route: "Parametres",
    };
  }
  if (/^\/listes-consultation\/?$/.test(pathname)) {
    return {
      route: "ListesConsultation",
    };
  }
  const match = pathname.match(/^\/patients\/([a-zA-Z0-9_-]{8,})\/visite$/);
  if (match) {
    return {
      route: "Visite",
      patientId: match[1],
    };
  }
  const match2 = pathname.match(/^\/patients\/([a-zA-Z0-9_-]{8,})$/);
  return match2
    ? {
        route: "Dossier",
        patientId: match2[1],
      }
    : {
        route: "Patients",
      };
}

const PERMISSIONS_MEDECIN = [
  "patients.voir",
  "patients.creer",
  "patients.modifier",
  "consultations.voir",
  "consultations.creer",
  "consultations.modifier",
  "ordonnances.voir",
  "ordonnances.creer",
  "bilans.voir",
  "bilans.creer",
  "appareils.voir",
  "medicaments.voir",
  "antecedents.voir",
  "antecedents.gerer",
  "allergies.voir",
  "allergies.gerer",
  "caisse.voir",
];

const PERMISSIONS_ASSISTANT = [
  "patients.voir",
  "agenda.voir",
  "agenda.modifier",
  "caisse.voir",
  "compta.voir_perso",
];

export function buildSession(utilisateur) {
  const nonNonEstProprietaire = !!(
    utilisateur.role === "medecin" && utilisateur.est_proprietaire
  );
  const role = nonNonEstProprietaire
    ? "proprietaire"
    : utilisateur.role === "medecin"
      ? "medecin"
      : "assistant";
  const permissions = new Set(
    nonNonEstProprietaire
      ? ["*"]
      : utilisateur.permissions?.length
        ? utilisateur.permissions
        : utilisateur.role === "medecin"
          ? PERMISSIONS_MEDECIN
          : PERMISSIONS_ASSISTANT,
  );
  return {
    utilisateurId: utilisateur.utilisateur_id,
    email: utilisateur.email,
    nom: utilisateur.nom,
    prenom: utilisateur.prenom,
    role,
    medecinId: utilisateur.medecin_id ?? undefined,
    specialiteId: utilisateur.specialite_id ?? undefined,
    estProprietaire: nonNonEstProprietaire,
    assistantId: utilisateur.assistant_id ?? undefined,
    titre: utilisateur.titre ?? undefined,
    numeroOrdre: utilisateur.numero_ordre ?? undefined,
    nomSpecialite: utilisateur.nom_specialite ?? undefined,
    permissions,
  };
}

export const NAV_ITEMS = [
  {
    id: "agenda",
    label: "Agenda",
    icon: CalendarDays,
    routeName: "Agenda",
    perm: "agenda.voir",
  },
  {
    id: "salle-attente",
    label: "Salle d’attente",
    icon: Armchair,
    routeName: "SalleAttente",
    perm: "agenda.voir",
  },
  {
    id: "patients",
    label: "Patients",
    icon: Users,
    routeName: "Patients",
  },
  {
    id: "finances",
    label: "Finances",
    icon: Wallet,
    routeName: "Finances",
    perm: "compta.voir_perso",
  },
  {
    id: "listes-consultation",
    label: "Mes listes",
    icon: ListFilter,
    routeName: "ListesConsultation",
    perm: "consultations.voir",
  },
  {
    id: "mon-espace",
    label: "Mon espace",
    icon: UserRound,
    routeName: "MonEspace",
  },
  {
    id: "utilisateurs",
    label: "Utilisateurs",
    icon: UserCog,
    routeName: "Utilisateurs",
    ownerOnly: true,
  },
  {
    id: "parametres",
    label: "Paramètres",
    icon: Settings,
    routeName: "Parametres",
    ownerOnly: true,
  },
];
