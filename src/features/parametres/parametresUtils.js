import {
  Building2,
  CreditCard,
  Printer,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import {
  DEVISES,
  FORMATS_DATE,
  FUSEAUX_HORAIRES,
  LANGUES,
} from "../../services/configurationApi.js";

export const ONGLETS_PARAMETRES = [
  {
    id: "cabinet",
    label: "Cabinet",
    icon: Building2,
  },
  {
    id: "general",
    label: "Général",
    icon: SlidersHorizontal,
  },
  {
    id: "impression",
    label: "Impression",
    icon: Printer,
  },
  {
    id: "securite",
    label: "Sécurité",
    icon: ShieldCheck,
  },
  {
    id: "paiements",
    label: "Paiements",
    icon: CreditCard,
  },
];

export const OPTIONS_LANGUES = LANGUES.map((item) => ({
  ...item,
}));

export const OPTIONS_DEVISES = DEVISES.map((item) => ({
  ...item,
}));

export const OPTIONS_FORMATS_DATE = FORMATS_DATE.map((item) => ({
  ...item,
}));

export const OPTIONS_FUSEAUX = FUSEAUX_HORAIRES.map((item) => ({
  ...item,
}));

export const EMAIL_CABINET_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const asString = (valeur) => (typeof valeur == "string" ? valeur : "");

export const asNumber = (valeur, defaut = 0) =>
  typeof valeur == "number" && Number.isFinite(valeur) ? valeur : defaut;

const asBoolean = (valeur, defaut = false) =>
  typeof valeur == "boolean" ? valeur : defaut;

export function toCabinetForm(valeur) {
  return {
    nom_cabinet: asString(valeur.nom_cabinet),
    adresse: asString(valeur.adresse),
    ville: asString(valeur.ville),
    telephone: asString(valeur.telephone),
    email: asString(valeur.email),
    site_web: asString(valeur.site_web),
    numero_fiscal: asString(valeur.numero_fiscal),
    description: asString(valeur.description),
    afficher_logo: asBoolean(valeur.afficher_logo, true),
    afficher_entete: asBoolean(valeur.afficher_entete, true),
    afficher_pied: asBoolean(valeur.afficher_pied, true),
  };
}

export function toGeneralForm(valeur) {
  return {
    langue: asString(valeur.langue) || "fr",
    devise: asString(valeur.devise) || "DZD",
    format_date: asString(valeur.format_date) || "DD/MM/YYYY",
    fuseau_horaire: asString(valeur.fuseau_horaire) || "Africa/Algiers",
    duree_rdv_defaut: asNumber(valeur.duree_rdv_defaut, 30),
    heure_ouverture: asString(valeur.heure_ouverture) || "08:00",
    heure_fermeture: asString(valeur.heure_fermeture) || "18:00",
  };
}

export function toSecuriteForm(valeur) {
  return {
    sessions_max_medecin: asNumber(valeur.sessions_max_medecin, 2),
    sessions_max_proprietaire: asNumber(valeur.sessions_max_proprietaire, 3),
    timeout_inactivite_min: asNumber(valeur.timeout_inactivite_min, 10),
    archivage_seuil_annees: asNumber(valeur.archivage_seuil_annees, 5),
    retention_dossier_annees: asNumber(valeur.retention_dossier_annees, 10),
  };
}

export function toPaiementsForm(valeur) {
  return {
    modes: ["especes"],
    defaut: "especes",
  };
}

export const isSameJson = (valeur, autre) =>
  JSON.stringify(valeur) === JSON.stringify(autre);

export function heureEnMinutes(texte) {
  const [heures, minutes] = texte
    .split(":")
    .map((party) => parseInt(party, 10));
  return (heures || 0) * 60 + (minutes || 0);
}

export const getParametreInputStyle = (valeur = false, desactive = false) => ({
  width: "100%",
  padding: "9px var(--spacing-3)",
  fontSize: "var(--text-md)",
  border: `1.5px solid ${valeur ? "var(--color-danger)" : "var(--color-border)"}`,
  borderRadius: "var(--radius-md)",
  outline: "none",
  fontFamily: "inherit",
  background: desactive ? "var(--color-surface)" : "var(--color-white)",
  color: desactive ? "var(--color-text-muted)" : "var(--color-text)",
  cursor: desactive ? "not-allowed" : "text",
  transition: "border-color var(--duration-fast) var(--ease-ui)",
});
