import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Archive,
  Baby,
  CircleCheck,
  ClipboardList,
  FileWarning,
  LoaderCircle,
  Pill,
  Plus,
  Scissors,
  Search,
  Users,
  X,
} from "lucide-react";
import { Avatar } from "../../components/ui/Avatar.jsx";
import { DataTable } from "../../components/ui/DataTable.jsx";
import { SkeletonCards, SkeletonTable } from "../../components/ui/Skeleton.jsx";
import { StatCard } from "../../components/ui/StatCard.jsx";
import { Tabs } from "../../components/ui/Tabs.jsx";
import { useToast } from "../../components/ui/Toast.jsx";
import { Tooltip } from "../../components/ui/Tooltip.jsx";
import { PatientFormModal } from "./PatientFormModal.jsx";
import { TacheFormModal } from "./TacheFormModal.jsx";
import { DeclarationMdoModal } from "./DeclarationMdoModal.jsx";
import {
  PatientPreview,
  PreviewError,
  PreviewStatutBadge,
  estPatientMineur,
} from "./PatientPreview.jsx";
import { useIsMobile } from "../../hooks/useIsMobile.js";
import {
  changerStatutDeclarationMdo,
  getChirurgiesPatients,
  getDeclarationsMdo,
  getPatient,
  getPsychotropesPatients,
  getTachesPatients,
  searchPatients,
  terminerTachePatient,
} from "../../services/patientsApi.js";
import {
  TRANCHES_AGE,
  decrireIdentitePatient,
  getTrancheAge,
} from "../../utils/age.js";
import { formatDate } from "../../utils/patientDisplay.js";

function usePatientsSearch(valeur) {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [chargement, setChargement] = useState(true);
  const [message, setMessage] = useState(null);
  const valeurRef = useRef(0);
  const toastRef = useRef(toast);
  toastRef.current = toast;
  const refetch = useCallback(async () => {
    const current = ++valeurRef.current;
    setChargement(true);
    setMessage(null);
    try {
      const patients = await searchPatients({
        q:
          valeur.q && valeur.q.trim().length >= 2 ? valeur.q.trim() : undefined,
        page: valeur.page,
        limit: valeur.limit,
      });
      if (current !== valeurRef.current) {
        return;
      }
      setRows(patients.rows);
      setTotal(patients.meta.total);
    } catch (error) {
      if (current !== valeurRef.current) {
        return;
      }
      const message =
        error instanceof Error ? error.message : "Erreur de chargement";
      setMessage(message);
      toastRef.current.error("Patients", message);
    } finally {
      if (current === valeurRef.current) {
        setChargement(false);
      }
    }
  }, [valeur.q, valeur.page, valeur.limit]);
  useEffect(() => {
    refetch();
  }, [refetch]);
  return {
    rows,
    total,
    loading: chargement,
    error: message,
    refetch,
  };
}

const COULEURS_TACHE = {
  haute: {
    bg: "var(--color-danger-bg)",
    border: "var(--color-danger-border)",
    color: "var(--color-danger)",
  },
  moyenne: {
    bg: "var(--color-warn-bg)",
    border: "var(--color-warn-border)",
    color: "var(--color-warn)",
  },
  basse: {
    bg: "var(--color-surface)",
    border: "var(--color-border)",
    color: "var(--color-text-muted)",
  },
};

const TachesDuPatient = ({ taches, isMobile, maxVisibles = 3 }) => {
  const limite = isMobile ? 1 : maxVisibles;
  const visibles = taches.slice(0, limite);
  const restantes = taches.slice(limite);
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 4,
        marginTop: 4,
      }}
    >
      {visibles.map((tache) => {
        const couleur = COULEURS_TACHE[tache.severite] ?? COULEURS_TACHE.basse;
        return (
          <span
            key={tache.code}
            title={tache.detail}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 3,
              maxWidth: "100%",
              padding: "1px 6px",
              borderRadius: "var(--radius-full)",
              border: `1px solid ${couleur.border}`,
              background: couleur.bg,
              color: couleur.color,
              fontSize: 11,
              fontWeight: 700,
              lineHeight: 1.5,
              whiteSpace: "nowrap",
            }}
          >
            {tache.label}
            {tache.nb > 1 ? ` ×${tache.nb}` : ""}
          </span>
        );
      })}
      {restantes.length > 0 && (
        <span
          title={restantes.map((tache) => tache.detail).join(" · ")}
          style={{
            padding: "1px 6px",
            borderRadius: "var(--radius-full)",
            border: "1px solid var(--color-border)",
            background: "var(--color-surface)",
            color: "var(--color-text-muted)",
            fontSize: 11,
            fontWeight: 700,
            lineHeight: 1.5,
            cursor: "default",
          }}
        >
          +{restantes.length}
        </span>
      )}
    </div>
  );
};

const RESUMES_TACHES = [
  {
    code: "manuelle",
    label: "Tâches manuelles",
    severite: "moyenne",
    hint: "Tâches ajoutées à la main depuis cet onglet.",
  },
  {
    code: "bilan_a_recuperer",
    label: "Bilans à récupérer",
    severite: "haute",
    hint: "Bilans biologiques prescrits sans résultat : relancer le laboratoire.",
  },
  {
    code: "traitement_a_renouveler",
    label: "Renouvellements",
    severite: "haute",
    hint: "Ordonnances expirées ou arrivant à échéance sous 14 jours.",
  },
  {
    code: "bilan_a_valider",
    label: "Bilans à valider",
    severite: "moyenne",
    hint: "Bilans reçus du laboratoire en attente de validation par le médecin.",
  },
  {
    code: "facture_a_encaisser",
    label: "Factures",
    severite: "haute",
    hint: "Factures avec un reste dû à encaisser.",
  },
  {
    code: "rdv_a_cloturer",
    label: "RDV à clôturer",
    severite: "haute",
    hint: "Rendez-vous passés jamais pointés dans l'agenda.",
  },
  {
    code: "rdv_a_venir",
    label: "RDV à venir",
    severite: "basse",
    hint: "Prochains rendez-vous planifiés.",
  },
];

const ResumeTaches = ({ resume, isMobile, filtre, onFiltrer }) => {
  const lignes = RESUMES_TACHES.filter((item) => (resume?.[item.code] ?? 0) > 0);
  if (lignes.length === 0) {
    return null;
  }
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: isMobile ? 6 : 8,
        paddingBottom: isMobile ? 8 : 10,
      }}
    >
      {lignes.map((item) => {
        const couleur = COULEURS_TACHE[item.severite] ?? COULEURS_TACHE.basse;
        const actif = filtre === item.code;
        return (
          <button
            key={item.code}
            type="button"
            aria-pressed={actif}
            title={`${item.hint} Cliquer pour ${actif ? "retirer le filtre" : "filtrer cette liste"}.`}
            onClick={() => onFiltrer?.(actif ? null : item.code)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "3px 10px",
              borderRadius: "var(--radius-full)",
              border: `1px solid ${actif ? couleur.color : couleur.border}`,
              background: actif ? couleur.color : couleur.bg,
              color: actif ? "var(--color-white)" : couleur.color,
              fontSize: isMobile ? 11 : 12,
              fontWeight: 700,
              lineHeight: 1.5,
              whiteSpace: "nowrap",
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            {item.label}
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                minWidth: 18,
                padding: "0 5px",
                borderRadius: "var(--radius-full)",
                background: actif ? "rgba(255, 255, 255, 0.24)" : "var(--color-white)",
                color: actif ? "var(--color-white)" : couleur.color,
                fontSize: 11,
                fontWeight: 800,
              }}
            >
              {resume[item.code]}
            </span>
          </button>
        );
      })}
    </div>
  );
};

const COULEURS_DECLARATION = {
  en_retard: {
    bg: "var(--color-danger-bg)",
    border: "var(--color-danger-border)",
    color: "var(--color-danger)",
    label: "En retard",
  },
  imminente: {
    bg: "var(--color-warn-bg)",
    border: "var(--color-warn-border)",
    color: "var(--color-warn-dark)",
    label: "Urgent",
  },
  a_declarer: {
    bg: "var(--color-primary-light)",
    border: "var(--color-primary-xl)",
    color: "var(--color-primary)",
    label: "À déclarer",
  },
  declaree: {
    bg: "var(--color-success-bg)",
    border: "var(--color-success-border)",
    color: "var(--color-success-dark)",
    label: "Déclarée",
  },
  transmise: {
    bg: "var(--color-surface)",
    border: "var(--color-border)",
    color: "var(--color-text-muted)",
    label: "Transmise",
  },
};

const BadgeDeclaration = ({ ligne }) => {
  const cle = ligne.urgence ?? ligne.statut;
  const couleur = COULEURS_DECLARATION[cle] ?? COULEURS_DECLARATION.a_declarer;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        padding: "1px 8px",
        borderRadius: "var(--radius-full)",
        border: `1px solid ${couleur.border}`,
        background: couleur.bg,
        color: couleur.color,
        fontSize: 11,
        fontWeight: 700,
        lineHeight: 1.6,
        whiteSpace: "nowrap",
      }}
    >
      {couleur.label}
    </span>
  );
};

const RESUMES_DECLARATION = [
  {
    code: "en_retard",
    label: "En retard",
    hint: "Délai légal dépassé — régularisation immédiate.",
  },
  {
    code: "a_declarer",
    label: "À déclarer",
    hint: "Déclarations encore attendues au DSP.",
  },
  {
    code: "declarees",
    label: "Déclarées",
    hint: "Déclarées, en attente de transmission confirmée.",
  },
  {
    code: "transmises",
    label: "Transmises",
    hint: "Reçues par la DSP, dossier clos.",
  },
];

const COULEURS_RESUME_DECLARATION = {
  en_retard: COULEURS_DECLARATION.en_retard,
  a_declarer: COULEURS_DECLARATION.a_declarer,
  declarees: COULEURS_DECLARATION.declaree,
  transmises: COULEURS_DECLARATION.transmise,
};

/**
 * Bandeau de l'onglet Déclarations MDO : il remplace les indicateurs de
 * patientèle, parce que l'obligation réglementaire est la seule chose qui
 * compte sur cet onglet.
 */
const ResumeDeclarations = ({ resume, isMobile, filtre, onFiltrer }) => {
  const total = resume?.total ?? 0;
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: isMobile ? 6 : 8,
        flexShrink: 0,
      }}
    >
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          fontSize: isMobile ? 11 : 12,
          fontWeight: 700,
          color: "var(--color-text-muted)",
          marginRight: 2,
        }}
      >
        <FileWarning size={isMobile ? 13 : 14} />
        {total} déclaration{total > 1 ? "s" : ""} · obligation réglementaire
      </span>
      {RESUMES_DECLARATION.map((item) => {
        const nombre = resume?.[item.code] ?? 0;
        if (nombre === 0) {
          return null;
        }
        const couleur = COULEURS_RESUME_DECLARATION[item.code];
        const actif = filtre === item.code;
        return (
          <button
            key={item.code}
            type="button"
            aria-pressed={actif}
            title={`${item.hint} Cliquer pour ${actif ? "retirer le filtre" : "filtrer cette liste"}.`}
            onClick={() => onFiltrer?.(actif ? null : item.code)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "3px 10px",
              borderRadius: "var(--radius-full)",
              border: `1px solid ${actif ? couleur.color : couleur.border}`,
              background: actif ? couleur.color : couleur.bg,
              color: actif ? "var(--color-white)" : couleur.color,
              fontSize: isMobile ? 11 : 12,
              fontWeight: 700,
              lineHeight: 1.5,
              whiteSpace: "nowrap",
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            {item.label}
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                minWidth: 18,
                padding: "0 5px",
                borderRadius: "var(--radius-full)",
                background: actif
                  ? "rgba(255, 255, 255, 0.24)"
                  : "var(--color-white)",
                color: actif ? "var(--color-white)" : couleur.color,
                fontSize: 11,
                fontWeight: 800,
              }}
            >
              {nombre}
            </span>
          </button>
        );
      })}
    </div>
  );
};

const COULEURS_PSY = {
  en_cours: {
    bg: "var(--color-success-bg)",
    border: "var(--color-success-border)",
    color: "var(--color-success-dark)",
  },
  a_renouveler: {
    bg: "var(--color-warn-bg)",
    border: "var(--color-warn-border)",
    color: "var(--color-warn)",
  },
  echue: {
    bg: "var(--color-danger-bg)",
    border: "var(--color-danger-border)",
    color: "var(--color-danger)",
  },
};

const BadgePsy = ({ traitement }) => {
  const couleur = COULEURS_PSY[traitement.statut] ?? COULEURS_PSY.en_cours;
  return (
    <span
      title={traitement.detail}
      style={{
        display: "inline-flex",
        alignItems: "center",
        padding: "1px 8px",
        borderRadius: "var(--radius-full)",
        border: `1px solid ${couleur.border}`,
        background: couleur.bg,
        color: couleur.color,
        fontSize: 11,
        fontWeight: 700,
        lineHeight: 1.6,
        whiteSpace: "nowrap",
        cursor: "default",
      }}
    >
      {traitement.statut_label}
    </span>
  );
};

const COULEURS_CHIRURGIE = {
  planifiee: {
    bg: "var(--color-primary-light)",
    border: "var(--color-primary-mid)",
    color: "var(--color-primary-dark)",
  },
  realisee: {
    bg: "var(--color-success-bg)",
    border: "var(--color-success-border)",
    color: "var(--color-success-dark)",
  },
  annulee: {
    bg: "var(--color-surface)",
    border: "var(--color-border)",
    color: "var(--color-text-muted)",
  },
};

const BadgeChirurgie = ({ intervention }) => {
  if (!intervention) {
    return <span style={{ color: "var(--color-text-muted)" }}>—</span>;
  }
  const compliquee = intervention.suites === "compliquees";
  const couleur = compliquee
    ? {
        bg: "var(--color-danger-bg)",
        border: "var(--color-danger-border)",
        color: "var(--color-danger)",
      }
    : (COULEURS_CHIRURGIE[intervention.statut] ?? COULEURS_CHIRURGIE.annulee);
  return (
    <span
      title={intervention.detail}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        padding: "1px 8px",
        borderRadius: "var(--radius-full)",
        border: `1px solid ${couleur.border}`,
        background: couleur.bg,
        color: couleur.color,
        fontSize: 11,
        fontWeight: 700,
        lineHeight: 1.6,
        whiteSpace: "nowrap",
        cursor: "default",
      }}
    >
      {intervention.statut_label}
      {intervention.type_intervention === "urgente" ? " · urgence" : ""}
      {compliquee ? " · suites compliquées" : ""}
    </span>
  );
};

const ONGLETS_PATIENTS = [
  "tous",
  "taches",
  "chirurgies",
  "psychotropes",
  "declarations",
];

/** Onglet encodé dans l'URL (`?onglet=taches`), « tous » par défaut. */
function lireOngletDepuisUrl() {
  if (typeof window === "undefined") {
    return "tous";
  }
  const valeur = new URLSearchParams(window.location.search).get("onglet");
  return valeur && ONGLETS_PATIENTS.includes(valeur) ? valeur : "tous";
}

const PATIENTS_PAGE_SIZE = 10;

export const PatientsPage = ({
  onOpenDossier,
  editRequestPatientId,
  onEditRequestHandled,
  canCreerDeclaration = false,
  canSoumettreDeclaration = false,
  canVoirDeclarations = true,
}) => {
  const toast = useToast();
  const isMobile = useIsMobile();
  const [recherche, setRecherche] = useState("");
  const [recherche2, setRecherche2] = useState("");
  const [page, setPage] = useState(1);
  const [onglet, setOnglet] = useState(lireOngletDepuisUrl);
  const [tachesPatients, setTachesPatients] = useState(null);
  const [chargementTaches, setChargementTaches] = useState(false);
  const [erreurTaches, setErreurTaches] = useState(null);
  const [pageTaches, setPageTaches] = useState(1);
  const [filtreTache, setFiltreTache] = useState(null);
  const [tacheModalOuverte, setTacheModalOuverte] = useState(false);
  const [tacheEnCours, setTacheEnCours] = useState(null);
  const [chirurgiesPatients, setChirurgiesPatients] = useState(null);
  const [chargementChirurgies, setChargementChirurgies] = useState(false);
  const [erreurChirurgies, setErreurChirurgies] = useState(null);
  const [pageChirurgies, setPageChirurgies] = useState(1);
  const [psychotropesPatients, setPsychotropesPatients] = useState(null);
  const [chargementPsychotropes, setChargementPsychotropes] = useState(false);
  const [erreurPsychotropes, setErreurPsychotropes] = useState(null);
  const [pagePsychotropes, setPagePsychotropes] = useState(1);
  const [declarationsMdo, setDeclarationsMdo] = useState(null);
  const [chargementDeclarations, setChargementDeclarations] = useState(false);
  const [erreurDeclarations, setErreurDeclarations] = useState(null);
  const [pageDeclarations, setPageDeclarations] = useState(1);
  const [filtreDeclaration, setFiltreDeclaration] = useState(null);
  const [declarationModalOuverte, setDeclarationModalOuverte] = useState(false);
  const [declarationEnCours, setDeclarationEnCours] = useState(null);
  const [patientId, setPatientId] = useState(null);
  const [isOpen, setIsOpen] = useState(false);
  const [creationOuverte, setCreationOuverte] = useState(false);
  const [patient, setPatient] = useState(null);
  const actifRef = useRef(true);
  useEffect(() => {
    const timer = setTimeout(() => {
      setRecherche2(recherche);
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [recherche]);
  const { rows, total, loading, error, refetch } = usePatientsSearch({
    q: recherche2.trim().length >= 2 ? recherche2 : undefined,
    page,
    limit: PATIENTS_PAGE_SIZE,
  });
  useEffect(() => {
    if (!loading && actifRef.current) {
      actifRef.current = false;
    }
  }, [loading]);
  const nbPages = Math.max(1, Math.ceil(total / PATIENTS_PAGE_SIZE));
  useEffect(() => {
    if (page > nbPages && nbPages > 0) {
      setPage(nbPages);
    }
  }, [page, nbPages]);
  // Un changement d'onglet remet les paginations et le filtre de tâches à zéro.
  const changerOnglet = useCallback((id) => {
    if (!ONGLETS_PATIENTS.includes(id)) {
      return;
    }
    setOnglet(id);
    setPage(1);
    setPageTaches(1);
    setPageChirurgies(1);
    setPagePsychotropes(1);
    setFiltreTache(null);
  }, []);
  const chargerTaches = useCallback(async () => {
    setChargementTaches(true);
    setErreurTaches(null);
    try {
      const resultat = await getTachesPatients();
      setTachesPatients(resultat);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Erreur de chargement";
      setErreurTaches(message);
      toast.error("Tâches à faire", message);
    } finally {
      setChargementTaches(false);
    }
  }, [toast]);
  useEffect(() => {
    if (tachesPatients === null && !chargementTaches) {
      chargerTaches();
    }
  }, [tachesPatients, chargementTaches, chargerTaches]);
  // L'onglet actif est reflété dans l'URL : un lien partagé ou un
  // rafraîchissement retombe sur le même onglet.
  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    const url = new URL(window.location.href);
    if (onglet === "tous") {
      url.searchParams.delete("onglet");
    } else {
      url.searchParams.set("onglet", onglet);
    }
    const cible = `${url.pathname}${url.search}${url.hash}`;
    const actuelle = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (cible !== actuelle) {
      // replaceState : l'historique garde les changements d'écran, pas les onglets.
      window.history.replaceState(window.history.state, "", cible);
    }
  }, [onglet]);
  useEffect(() => {
    if (typeof window === "undefined") {
      return undefined;
    }
    const surRetour = () => changerOnglet(lireOngletDepuisUrl());
    window.addEventListener("popstate", surRetour);
    return () => window.removeEventListener("popstate", surRetour);
  }, [changerOnglet]);
  const chargerChirurgies = useCallback(async () => {
    setChargementChirurgies(true);
    setErreurChirurgies(null);
    try {
      const resultat = await getChirurgiesPatients();
      setChirurgiesPatients(resultat);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Erreur de chargement";
      setErreurChirurgies(message);
      toast.error("Chirurgies", message);
    } finally {
      setChargementChirurgies(false);
    }
  }, [toast]);
  useEffect(() => {
    if (chirurgiesPatients === null && !chargementChirurgies) {
      chargerChirurgies();
    }
  }, [chirurgiesPatients, chargementChirurgies, chargerChirurgies]);
  const chargerPsychotropes = useCallback(async () => {
    setChargementPsychotropes(true);
    setErreurPsychotropes(null);
    try {
      const resultat = await getPsychotropesPatients();
      setPsychotropesPatients(resultat);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Erreur de chargement";
      setErreurPsychotropes(message);
      toast.error("Psychotropes", message);
    } finally {
      setChargementPsychotropes(false);
    }
  }, [toast]);
  useEffect(() => {
    if (psychotropesPatients === null && !chargementPsychotropes) {
      chargerPsychotropes();
    }
  }, [psychotropesPatients, chargementPsychotropes, chargerPsychotropes]);
  useEffect(() => {
    if (!canVoirDeclarations && onglet === "declarations") {
      setOnglet("tous");
    }
  }, [canVoirDeclarations, onglet]);
  const chargerDeclarations = useCallback(async () => {
    setChargementDeclarations(true);
    setErreurDeclarations(null);
    try {
      const resultat = await getDeclarationsMdo();
      setDeclarationsMdo(resultat);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Erreur de chargement";
      setErreurDeclarations(message);
      toast.error("Déclarations MDO", message);
    } finally {
      setChargementDeclarations(false);
    }
  }, [toast]);
  useEffect(() => {
    if (
      canVoirDeclarations &&
      declarationsMdo === null &&
      !chargementDeclarations
    ) {
      chargerDeclarations();
    }
  }, [
    canVoirDeclarations,
    declarationsMdo,
    chargementDeclarations,
    chargerDeclarations,
  ]);
  // « Déclarer » puis « Transmettre » : une seule action par ligne, dans
  // l'ordre réglementaire (déclaration au DSP, puis transmission confirmée).
  const avancerDeclaration = useCallback(
    async (ligne) => {
      if (!ligne || declarationEnCours) {
        return;
      }
      const cible = ligne.statut === "a_declarer" ? "declaree" : "transmise";
      setDeclarationEnCours(ligne.declaration_id);
      try {
        await changerStatutDeclarationMdo(ligne.declaration_id, cible);
        toast.success(
          cible === "declaree" ? "Déclaration enregistrée" : "Déclaration transmise",
          `${ligne.maladie} — ${ligne.nom} ${ligne.prenom}`,
        );
        await chargerDeclarations();
      } catch (error) {
        toast.error(
          "Déclaration MDO",
          error instanceof Error ? error.message : "Action impossible",
        );
      } finally {
        setDeclarationEnCours(null);
      }
    },
    [declarationEnCours, chargerDeclarations, toast],
  );
  useEffect(() => {
    if (!editRequestPatientId) {
      return;
    }
    let annule = false;
    getPatient(editRequestPatientId)
      .then((resultat) => {
        if (!annule) {
          setPatient(resultat);
          onEditRequestHandled?.();
        }
      })
      .catch(() => {
        if (!annule) {
          toast.error(
            "Erreur",
            "Impossible de charger le patient pour modification",
          );
          onEditRequestHandled?.();
        }
      });
    return () => {
      annule = true;
    };
  }, [editRequestPatientId, onEditRequestHandled, toast]);
  const ouvrirApercu = useCallback((valeur) => {
    setPatientId(valeur);
    setIsOpen(true);
  }, []);
  const handleClose = useCallback(() => {
    setIsOpen(false);
    setPatientId(null);
  }, []);
  const handleDossier = useCallback(
    (valeur) => {
      setIsOpen(false);
      setPatientId(null);
      window.setTimeout(() => {
        if (onOpenDossier) {
          onOpenDossier(valeur);
        } else {
          toast.info("Dossier", "Navigation dossier non configurée");
        }
      }, 250);
    },
    [onOpenDossier, toast],
  );
  const handleEdit = useCallback((valeur) => {
    setIsOpen(false);
    setPatientId(null);
    window.setTimeout(() => {
      setPatient(valeur);
    }, 250);
  }, []);
  const handleSaved = useCallback(() => {
    setPatient(null);
    refetch();
  }, [refetch]);
  const handleClose2 = useCallback(() => {
    setPatient(null);
  }, []);
  const handleUpdated = useCallback(() => {
    refetch();
  }, [refetch]);
  const tachesParPatient = useMemo(() => {
    const map = new Map();
    for (const ligne of tachesPatients?.patients ?? []) {
      map.set(ligne.patient_id, ligne.taches);
    }
    return map;
  }, [tachesPatients]);
  const cloturerTache = useCallback(
    async (tache) => {
      setTacheEnCours(tache.tache_id);
      try {
        await terminerTachePatient(tache.tache_id);
        toast.success("Tâche terminée", tache.label);
        await chargerTaches();
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Clôture impossible";
        toast.error("Tâche", message);
      } finally {
        setTacheEnCours(null);
      }
    },
    [chargerTaches, toast],
  );
  const listeTaches = useMemo(() => {
    let base = tachesPatients?.patients ?? [];
    if (filtreTache) {
      base = base.filter((ligne) =>
        ligne.taches.some((tache) => tache.code === filtreTache),
      );
    }
    const terme = recherche2.trim().toLowerCase();
    if (terme.length < 2) {
      return base;
    }
    return base.filter((ligne) =>
      `${ligne.nom} ${ligne.prenom} ${ligne.numero_dossier}`
        .toLowerCase()
        .includes(terme),
    );
  }, [tachesPatients, recherche2, filtreTache]);
  const nbPagesTaches = Math.max(
    1,
    Math.ceil(listeTaches.length / PATIENTS_PAGE_SIZE),
  );
  useEffect(() => {
    if (pageTaches > nbPagesTaches) {
      setPageTaches(nbPagesTaches);
    }
  }, [pageTaches, nbPagesTaches]);
  const tachesPage = useMemo(() => {
    const debut = (pageTaches - 1) * PATIENTS_PAGE_SIZE;
    return listeTaches.slice(debut, debut + PATIENTS_PAGE_SIZE);
  }, [listeTaches, pageTaches]);
  const listeChirurgies = useMemo(() => {
    const base = chirurgiesPatients?.patients ?? [];
    const terme = recherche2.trim().toLowerCase();
    if (terme.length < 2) {
      return base;
    }
    return base.filter((ligne) =>
      `${ligne.nom} ${ligne.prenom} ${ligne.numero_dossier} ${ligne.interventions
        .map((intervention) => intervention.acte)
        .join(" ")}`
        .toLowerCase()
        .includes(terme),
    );
  }, [chirurgiesPatients, recherche2]);
  const nbPagesChirurgies = Math.max(
    1,
    Math.ceil(listeChirurgies.length / PATIENTS_PAGE_SIZE),
  );
  useEffect(() => {
    if (pageChirurgies > nbPagesChirurgies) {
      setPageChirurgies(nbPagesChirurgies);
    }
  }, [pageChirurgies, nbPagesChirurgies]);
  const chirurgiesPage = useMemo(() => {
    const debut = (pageChirurgies - 1) * PATIENTS_PAGE_SIZE;
    return listeChirurgies.slice(debut, debut + PATIENTS_PAGE_SIZE);
  }, [listeChirurgies, pageChirurgies]);
  const listePsychotropes = useMemo(() => {
    const base = psychotropesPatients?.patients ?? [];
    const terme = recherche2.trim().toLowerCase();
    if (terme.length < 2) {
      return base;
    }
    return base.filter((ligne) =>
      `${ligne.nom} ${ligne.prenom} ${ligne.numero_dossier} ${ligne.traitements
        .map((traitement) => traitement.moleculesTexte)
        .join(" ")}`
        .toLowerCase()
        .includes(terme),
    );
  }, [psychotropesPatients, recherche2]);
  const nbPagesPsychotropes = Math.max(
    1,
    Math.ceil(listePsychotropes.length / PATIENTS_PAGE_SIZE),
  );
  useEffect(() => {
    if (pagePsychotropes > nbPagesPsychotropes) {
      setPagePsychotropes(nbPagesPsychotropes);
    }
  }, [pagePsychotropes, nbPagesPsychotropes]);
  const psychotropesPage = useMemo(() => {
    const debut = (pagePsychotropes - 1) * PATIENTS_PAGE_SIZE;
    return listePsychotropes.slice(debut, debut + PATIENTS_PAGE_SIZE);
  }, [listePsychotropes, pagePsychotropes]);
  const listeDeclarations = useMemo(() => {
    const base = declarationsMdo?.declarations ?? [];
    const parFiltre = !filtreDeclaration
      ? base
      : base.filter((ligne) =>
          filtreDeclaration === "en_retard"
            ? ligne.urgence === "en_retard"
            : filtreDeclaration === "a_declarer"
              ? ligne.statut === "a_declarer"
              : filtreDeclaration === "declarees"
                ? ligne.statut === "declaree"
                : ligne.statut === "transmise",
        );
    const terme = recherche2.trim().toLowerCase();
    if (terme.length < 2) {
      return parFiltre;
    }
    return parFiltre.filter((ligne) =>
      `${ligne.nom} ${ligne.prenom} ${ligne.numero_dossier} ${ligne.maladie} ${ligne.destinataire}`
        .toLowerCase()
        .includes(terme),
    );
  }, [declarationsMdo, recherche2, filtreDeclaration]);
  const nbPagesDeclarations = Math.max(
    1,
    Math.ceil(listeDeclarations.length / PATIENTS_PAGE_SIZE),
  );
  useEffect(() => {
    if (pageDeclarations > nbPagesDeclarations) {
      setPageDeclarations(nbPagesDeclarations);
    }
  }, [pageDeclarations, nbPagesDeclarations]);
  const declarationsPage = useMemo(() => {
    const debut = (pageDeclarations - 1) * PATIENTS_PAGE_SIZE;
    return listeDeclarations.slice(debut, debut + PATIENTS_PAGE_SIZE);
  }, [listeDeclarations, pageDeclarations]);
  // Le tableau affiche une liste différente selon l'onglet actif, chacune avec
  // sa pagination, son chargement et son message vide.
  const vue =
    onglet === "declarations"
      ? {
          data: declarationsPage,
          loading: chargementDeclarations,
          page: pageDeclarations,
          onPageChange: setPageDeclarations,
          totalRows: listeDeclarations.length,
          rowKey: (ligne) => ligne.declaration_id,
          emptyMessage: filtreDeclaration
            ? "Aucune déclaration dans cette catégorie."
            : "Aucune déclaration MDO — rien à signaler.",
        }
      : onglet === "psychotropes"
      ? {
          data: psychotropesPage,
          loading: chargementPsychotropes,
          page: pagePsychotropes,
          onPageChange: setPagePsychotropes,
          totalRows: listePsychotropes.length,
          emptyMessage: "Aucun patient sous traitement psychotrope.",
        }
      : onglet === "chirurgies"
      ? {
          data: chirurgiesPage,
          loading: chargementChirurgies,
          page: pageChirurgies,
          onPageChange: setPageChirurgies,
          totalRows: listeChirurgies.length,
          emptyMessage: "Aucune intervention chirurgicale enregistrée.",
        }
      : onglet === "taches"
        ? {
            data: tachesPage,
            loading: chargementTaches,
            page: pageTaches,
            onPageChange: setPageTaches,
            totalRows: listeTaches.length,
            emptyMessage: filtreTache
              ? "Aucun patient concerné par ce type de tâche."
              : "Aucune tâche en attente — tout est à jour.",
          }
        : {
            data: rows,
            loading,
            page,
            onPageChange: setPage,
            totalRows: rows.length,
            emptyMessage: "Aucun patient enregistré.",
          };
  const statistiques = useMemo(
    () => ({
      actifs: vue.data.filter((row) => row.statut === "actif").length,
      mineurs: vue.data.filter((row) => estPatientMineur(row.date_naissance))
        .length,
      inactifs: vue.data.filter(
        (row) => row.statut === "archive" || row.statut === "decede",
      ).length,
      archives: vue.data.filter((row) => row.statut === "archive").length,
      decedes: vue.data.filter((row) => row.statut === "decede").length,
      nouveauxNes: vue.data.filter(
        (row) => getTrancheAge(row.date_naissance) === "nouveau-ne",
      ).length,
    }),
    [vue.data],
  );

  const hauteurControle = isMobile ? 40 : 34;
  const objet2 = {
    display: "inline-flex",
    alignItems: "center",
    gap: "var(--spacing-1)",
    height: hauteurControle,
    padding: "0 var(--spacing-3)",
    borderRadius: "var(--radius-md)",
    border: "none",
    background: "var(--color-primary)",
    color: "var(--color-white)",
    fontSize: "var(--text-base)",
    fontWeight: 600,
    fontFamily: "inherit",
    cursor: "pointer",
    flexShrink: 0,
    whiteSpace: "nowrap",
  };
  const columns = useMemo(() => {
    const objet = {
      id: "patient",
      header: "Patient",
      minWidth: isMobile ? 160 : 200,
      sortAccessor: (personne) => `${personne.nom} ${personne.prenom}`,
      cell: (patient) => {
        const trancheAge = getTrancheAge(patient.date_naissance);
        const item = TRANCHES_AGE[trancheAge];
        const content = `${patient.nom} ${patient.prenom}`.trim();
        const resultat = estPatientMineur(patient.date_naissance);
        const identite = decrireIdentitePatient(patient);
        const estNouveauNe = trancheAge === "nouveau-ne";
        return (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: isMobile ? "var(--spacing-2)" : "var(--spacing-3)",
              minWidth: 0,
            }}
          >
            <Avatar
              seed={patient.patient_id}
              name={`${patient.prenom} ${patient.nom}`}
              src={patient.photo}
              size={isMobile ? 28 : 32}
              alt={`Photo de ${patient.prenom} ${patient.nom}`}
            />
            <div
              style={{
                minWidth: 0,
                flex: 1,
              }}
            >
              <div
                style={{
                  fontSize: isMobile ? "var(--text-base)" : "var(--text-md)",
                  fontWeight: 700,
                  color: "var(--color-text)",
                  lineHeight: "var(--leading-tight)",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--spacing-1)",
                }}
              >
                <Tooltip
                  content={content}
                  placement="right"
                  delay={600}
                  disabled={isMobile}
                >
                  <span
                    style={{
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {content}
                  </span>
                </Tooltip>
                {resultat && (
                  <span
                    aria-label={
                      estNouveauNe
                        ? `Nouveau-né · ${identite.detail}`
                        : `Patient mineur · ${identite.detail}`
                    }
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 2,
                      flexShrink: 0,
                      cursor: "default",
                    }}
                  >
                    {estNouveauNe && (
                      <span
                        style={{
                          display: "inline-block",
                          width: 5,
                          height: 5,
                          borderRadius: "var(--radius-full)",
                          background: "var(--color-danger)",
                          animation: "anim-pulse 1.5s ease-in-out infinite",
                          flexShrink: 0,
                        }}
                      />
                    )}
                    <Baby
                      size={10}
                      style={{
                        color: estNouveauNe
                          ? "var(--color-danger)"
                          : "var(--color-warn)",
                        flexShrink: 0,
                      }}
                    />
                  </span>
                )}
              </div>
              <div
                style={{
                  marginTop: 2,
                  fontSize: "var(--text-xs)",
                  lineHeight: "var(--leading-snug)",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  color: "var(--color-text-muted)",
                }}
              >
                {isMobile ? (
                  <span
                    style={{
                      color: item.color,
                      fontWeight: item.label ? 700 : 400,
                    }}
                  >
                    {identite.resume}
                  </span>
                ) : (
                  <>
                    <span
                      style={{
                        fontFamily: "var(--font-mono)",
                      }}
                    >
                      {patient.numero_dossier}
                    </span>
                    {" · "}
                    <Tooltip
                      content={identite.detail}
                      placement="bottom"
                      delay={400}
                      disabled={isMobile}
                    >
                      <span
                        style={{
                          color: item.color,
                          fontWeight: item.label ? 700 : 400,
                          cursor: "default",
                          textDecoration: item.label
                            ? "underline dotted"
                            : "none",
                          textUnderlineOffset: 2,
                        }}
                      >
                        {identite.resume}
                      </span>
                    </Tooltip>
                  </>
                )}
              </div>
              {onglet === "taches" &&
                tachesParPatient.get(patient.patient_id) && (
                  <TachesDuPatient
                    taches={tachesParPatient.get(patient.patient_id)}
                    isMobile={isMobile}
                  />
                )}
            </div>
          </div>
        );
      },
    };
    const objet2 = {
      id: "statut",
      header: "Statut",
      minWidth: 80,
      sortAccessor: (valeur) => valeur.statut,
      cell: (valeur) => <PreviewStatutBadge statut={valeur.statut} />,
    };
    const colonneIntervention = {
      id: "intervention",
      header: "Intervention",
      minWidth: isMobile ? 190 : 280,
      sortAccessor: (ligne) =>
        ligne.prochaine?.date_intervention ??
        ligne.derniere?.date_intervention ??
        "",
      cell: (ligne) => {
        const focus =
          ligne.prochaine ?? ligne.derniere ?? ligne.interventions[0] ?? null;
        if (!focus) {
          return "—";
        }
        const autres = ligne.interventions.filter(
          (intervention) => intervention.chirurgie_id !== focus.chirurgie_id,
        );
        return (
          <div style={{ minWidth: 0 }}>
            <div
              title={focus.detail}
              style={{
                fontSize: "var(--text-sm)",
                fontWeight: 600,
                color: "var(--color-text)",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                cursor: "default",
              }}
            >
              {focus.acte}
            </div>
            <div
              title={focus.detail}
              style={{
                fontSize: "var(--text-xs)",
                color: "var(--color-text-muted)",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {formatDate(focus.date_intervention)}
              {focus.heure ? ` · ${focus.heure}` : ""} · {focus.chirurgien}
              {isMobile ? "" : ` · ${focus.etablissement}`}
            </div>
            {autres.length > 0 && !isMobile && (
              <span
                title={autres
                  .map((intervention) => intervention.detail)
                  .join("\n")}
                style={{
                  display: "inline-block",
                  marginTop: 3,
                  padding: "0 6px",
                  borderRadius: "var(--radius-full)",
                  border: "1px solid var(--color-border)",
                  background: "var(--color-surface)",
                  color: "var(--color-text-muted)",
                  fontSize: 11,
                  fontWeight: 700,
                  lineHeight: 1.6,
                  cursor: "default",
                }}
              >
                +{autres.length} autre{autres.length > 1 ? "s" : ""}
              </span>
            )}
          </div>
        );
      },
    };
    const colonneOperations = {
      id: "operations",
      header: "Opérations",
      minWidth: 90,
      sortAccessor: (ligne) => ligne.nb_interventions,
      cell: (ligne) => (
        <div style={{ display: "flex", flexDirection: "column", gap: 1 }}>
          <span
            title={ligne.interventions
              .map((intervention) => intervention.detail)
              .join("\n")}
            style={{
              fontSize: "var(--text-sm)",
              fontWeight: 600,
              color: "var(--color-text)",
              cursor: "default",
            }}
          >
            {ligne.nb_interventions}
          </span>
          <span
            style={{
              fontSize: "var(--text-xs)",
              color: "var(--color-text-muted)",
              whiteSpace: "nowrap",
            }}
          >
            {ligne.nb_planifiees > 0
              ? `${ligne.nb_planifiees} à venir`
              : `${ligne.nb_realisees} réalisée${ligne.nb_realisees > 1 ? "s" : ""}`}
          </span>
        </div>
      ),
    };
    const colonneStatutChirurgie = {
      id: "statut-chirurgie",
      header: "Statut",
      minWidth: 130,
      sortAccessor: (ligne) => ligne.prochaine?.date_intervention ?? "z",
      cell: (ligne) => {
        const focus =
          ligne.prochaine ?? ligne.derniere ?? ligne.interventions[0] ?? null;
        return (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-start",
              gap: 3,
            }}
          >
            <BadgeChirurgie intervention={focus} />
            {ligne.nb_annulees > 0 && (
              <span
                title="Intervention(s) annulée(s) — voir le détail dans la colonne Intervention"
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: "var(--color-text-muted)",
                  cursor: "default",
                }}
              >
                {ligne.nb_annulees} annulée{ligne.nb_annulees > 1 ? "s" : ""}
              </span>
            )}
          </div>
        );
      },
    };
    const colonneActionsTaches = {
      id: "actions-taches",
      header: "Tâches manuelles",
      minWidth: isMobile ? 150 : 200,
      cell: (ligne) => {
        const manuelles = ligne.taches.filter((tache) => tache.manuelle);
        if (manuelles.length === 0) {
          return (
            <span
              style={{
                fontSize: "var(--text-sm)",
                color: "var(--color-text-muted)",
              }}
            >
              —
            </span>
          );
        }
        return (
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {manuelles.map((tache) => {
              const enCours = tacheEnCours === tache.tache_id;
              return (
                <div
                  key={tache.tache_id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    minWidth: 0,
                  }}
                >
                  <span
                    title={tache.detail}
                    style={{
                      minWidth: 0,
                      flex: 1,
                      fontSize: "var(--text-xs)",
                      color: "var(--color-text-secondary)",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      cursor: "default",
                    }}
                  >
                    {tache.label}
                  </span>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      cloturerTache(tache);
                    }}
                    disabled={enCours}
                    aria-label={`Terminer la tâche : ${tache.label}`}
                    title="Marquer cette tâche comme terminée"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 3,
                      height: 24,
                      padding: "0 8px",
                      borderRadius: "var(--radius-full)",
                      border: "1px solid var(--color-success-border)",
                      background: "var(--color-success-bg)",
                      color: "var(--color-success-dark)",
                      fontSize: 11,
                      fontWeight: 700,
                      fontFamily: "inherit",
                      cursor: enCours ? "progress" : "pointer",
                      opacity: enCours ? 0.6 : 1,
                      flexShrink: 0,
                    }}
                  >
                    <CircleCheck size={12} />
                    {enCours ? "…" : "Terminer"}
                  </button>
                </div>
              );
            })}
          </div>
        );
      },
    };
    const colonneTraitementPsy = {
      id: "traitement-psy",
      header: "Traitement",
      minWidth: isMobile ? 190 : 260,
      sortAccessor: (ligne) => ligne.traitement.moleculesTexte,
      cell: (ligne) => {
        const traitement = ligne.traitement;
        const autres = ligne.traitements.filter(
          (item) => item.prescription_id !== traitement.prescription_id,
        );
        return (
          <div style={{ minWidth: 0 }}>
            <div
              title={traitement.detail}
              style={{
                fontSize: "var(--text-sm)",
                fontWeight: 600,
                color: "var(--color-text)",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                cursor: "default",
              }}
            >
              {traitement.moleculesTexte}
            </div>
            <div
              title={traitement.detail}
              style={{
                fontSize: "var(--text-xs)",
                color: "var(--color-text-muted)",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {traitement.posologie}
              {traitement.duree ? ` · ${traitement.duree}` : ""}
            </div>
            {autres.length > 0 && (
              <span
                title={autres
                  .map((item) => item.detail)
                  .join("\n")}
                style={{
                  display: "inline-block",
                  marginTop: 3,
                  padding: "0 6px",
                  borderRadius: "var(--radius-full)",
                  border: "1px solid var(--color-border)",
                  background: "var(--color-surface)",
                  color: "var(--color-text-muted)",
                  fontSize: 11,
                  fontWeight: 700,
                  lineHeight: 1.6,
                  cursor: "default",
                }}
              >
                +{autres.length} autre{autres.length > 1 ? "s" : ""}
              </span>
            )}
          </div>
        );
      },
    };
    const colonneOrdonnancePsy = {
      id: "ordonnance-psy",
      header: "Ordonnance",
      minWidth: 150,
      sortAccessor: (ligne) =>
        ligne.traitement.ordonnance?.date_impression ?? "",
      cell: (ligne) => {
        const ordonnance = ligne.traitement.ordonnance;
        if (!ordonnance) {
          return (
            <span
              style={{
                fontSize: "var(--text-sm)",
                color: "var(--color-text-muted)",
              }}
            >
              Non imprimée
            </span>
          );
        }
        const couleurs =
          ordonnance.couleurs.length > 0
            ? ` · ${ordonnance.couleurs.join(", ")}`
            : "";
        return (
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <span
              style={{
                fontSize: "var(--text-sm)",
                fontFamily: "var(--font-mono)",
                color: "var(--color-text)",
                whiteSpace: "nowrap",
              }}
            >
              {ordonnance.numero}
            </span>
            <span
              style={{
                fontSize: "var(--text-xs)",
                color: "var(--color-text-muted)",
                whiteSpace: "nowrap",
              }}
            >
              {formatDate(ordonnance.date_impression)}
            </span>
            <span
              title={`Support à souches : ${ordonnance.souches} souche${ordonnance.souches > 1 ? "s" : ""}${couleurs}`}
              style={{
                display: "inline-block",
                marginTop: 2,
                padding: "0 6px",
                borderRadius: "var(--radius-full)",
                border: "1px solid var(--color-primary-mid)",
                background: "var(--color-primary-light)",
                color: "var(--color-primary-dark)",
                fontSize: 11,
                fontWeight: 700,
                lineHeight: 1.6,
                whiteSpace: "nowrap",
                cursor: "default",
              }}
            >
              {ordonnance.souches} souche{ordonnance.souches > 1 ? "s" : ""}
              {couleurs}
            </span>
          </div>
        );
      },
    };
    const colonneStatutPsy = {
      id: "statut-psy",
      header: "Statut",
      minWidth: 120,
      sortAccessor: (ligne) => ligne.traitement.jours_restants ?? 0,
      cell: (ligne) => (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            gap: 3,
          }}
        >
          <BadgePsy traitement={ligne.traitement} />
          <span
            style={{
              fontSize: 11,
              color: "var(--color-text-muted)",
              whiteSpace: "nowrap",
            }}
          >
            {ligne.traitement.echeance_texte}
          </span>
          {ligne.nb_traitements > 1 && (
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: "var(--color-text-muted)",
              }}
            >
              {ligne.nb_traitements} traitements
            </span>
          )}
        </div>
      ),
    };
    const colonnePatientMdo = {
      id: "patient-mdo",
      header: "Patient",
      minWidth: isMobile ? 170 : 210,
      sortAccessor: (ligne) => `${ligne.nom} ${ligne.prenom}`,
      cell: (ligne) => (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: isMobile ? 6 : 8,
            minWidth: 0,
          }}
        >
          <Avatar
            seed={ligne.patient_id}
            name={`${ligne.prenom} ${ligne.nom}`}
            size={isMobile ? 26 : 30}
            alt={`Photo de ${ligne.prenom} ${ligne.nom}`}
          />
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontSize: isMobile ? 12 : 13,
                fontWeight: 700,
                color: "var(--color-text)",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {ligne.nom} {ligne.prenom}
            </div>
            <div
              style={{
                fontSize: 11,
                color: "var(--color-text-muted)",
                fontFamily: "var(--font-mono)",
              }}
            >
              {ligne.numero_dossier}
            </div>
          </div>
        </div>
      ),
    };
    const colonneMaladieMdo = {
      id: "maladie-mdo",
      header: "Maladie déclarée",
      minWidth: isMobile ? 150 : 220,
      sortAccessor: (ligne) => ligne.maladie,
      cell: (ligne) => (
        <div style={{ minWidth: 0 }}>
          <div
            style={{
              fontSize: isMobile ? 12 : 13,
              fontWeight: 700,
              color: "var(--color-text)",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {ligne.maladie}
          </div>
          <div
            style={{
              fontSize: 11,
              color: "var(--color-text-muted)",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
            title={`${ligne.diagnostic_texte} · code ${ligne.maladie_code} · délai légal ${ligne.delai_texte}`}
          >
            {ligne.diagnostic_texte} · délai {ligne.delai_texte}
          </div>
        </div>
      ),
    };
    const colonneDelaiMdo = {
      id: "delai-mdo",
      header: "Délai légal",
      minWidth: 130,
      sortAccessor: (ligne) => ligne.priorite * 1e12 + Date.parse(ligne.echeance),
      cell: (ligne) => (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            gap: 3,
            minWidth: 0,
          }}
        >
          <BadgeDeclaration ligne={ligne} />
          <span
            style={{
              fontSize: 11,
              color:
                ligne.urgence === "en_retard"
                  ? "var(--color-danger)"
                  : "var(--color-text-muted)",
              fontWeight: ligne.urgence === "en_retard" ? 700 : 500,
              whiteSpace: "nowrap",
            }}
          >
            {ligne.urgence_texte ?? ligne.statut_detail}
          </span>
        </div>
      ),
    };
    const colonneStatutMdo = {
      id: "statut-mdo",
      header: "Statut",
      minWidth: isMobile ? 120 : 150,
      sortAccessor: (ligne) => ligne.priorite,
      cell: (ligne) => (
        <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
          <span
            style={{
              fontSize: isMobile ? 11 : 12,
              fontWeight: 700,
              color: "var(--color-text-secondary)",
            }}
          >
            {ligne.statut_label}
            {ligne.numero_formulaire && (
              <span
                style={{
                  display: "block",
                  fontSize: 10,
                  fontWeight: 500,
                  color: "var(--color-text-muted)",
                  fontFamily: "var(--font-mono)",
                }}
              >
                {ligne.numero_formulaire}
              </span>
            )}
          </span>
          <span
            style={{
              fontSize: 11,
              color: "var(--color-text-muted)",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
            title={`${ligne.destinataire}${ligne.medecin ? ` · ${ligne.medecin}` : ""}`}
          >
            {ligne.destinataire}
          </span>
        </div>
      ),
    };
    const colonneActionMdo = {
      id: "action-mdo",
      header: "Déclaration",
      minWidth: 150,
      cell: (ligne) => {
        const enCours = declarationEnCours === ligne.declaration_id;
        if (ligne.statut === "transmise") {
          return (
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: "var(--color-success-dark)",
              }}
            >
              Transmise · dossier clos
            </span>
          );
        }
        const cible = ligne.statut === "a_declarer" ? "declaree" : "transmise";
        const autorise =
          cible === "declaree" ? canCreerDeclaration : canSoumettreDeclaration;
        if (!autorise) {
          return (
            <span
              style={{
                fontSize: 11,
                color: "var(--color-text-muted)",
              }}
            >
              {cible === "declaree" ? "À déclarer au DSP" : "En attente d'envoi"}
            </span>
          );
        }
        const urgent = ligne.urgence === "en_retard";
        return (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              avancerDeclaration(ligne);
            }}
            disabled={enCours}
            aria-label={`${cible === "declaree" ? "Déclarer" : "Transmettre"} : ${ligne.maladie} — ${ligne.nom} ${ligne.prenom}`}
            title={
              cible === "declaree"
                ? "Enregistrer la déclaration au DSP (document DCL)"
                : "Marquer la déclaration comme transmise au DSP"
            }
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              height: 26,
              padding: "0 9px",
              borderRadius: "var(--radius-full)",
              border: `1px solid ${urgent ? "var(--color-danger-border)" : "var(--color-primary-xl)"}`,
              background: urgent ? "var(--color-danger-bg)" : "var(--color-primary-light)",
              color: urgent ? "var(--color-danger)" : "var(--color-primary)",
              fontSize: 11,
              fontWeight: 700,
              fontFamily: "inherit",
              cursor: enCours ? "progress" : "pointer",
              opacity: enCours ? 0.6 : 1,
              whiteSpace: "nowrap",
            }}
          >
            <FileWarning size={12} />
            {enCours
              ? "…"
              : cible === "declaree"
                ? "Déclarer"
                : "Transmettre"}
          </button>
        );
      },
    };
    if (onglet === "declarations") {
      return isMobile
        ? [colonnePatientMdo, colonneMaladieMdo, colonneDelaiMdo, colonneActionMdo]
        : [
            colonnePatientMdo,
            colonneMaladieMdo,
            colonneDelaiMdo,
            colonneStatutMdo,
            colonneActionMdo,
          ];
    }
    if (onglet === "taches") {
      return isMobile
        ? [objet, colonneActionsTaches]
        : [objet, objet2, colonneActionsTaches];
    }
    if (onglet === "psychotropes") {
      return isMobile
        ? [objet, colonneTraitementPsy]
        : [
            objet,
            colonneTraitementPsy,
            colonneOrdonnancePsy,
            colonneStatutPsy,
          ];
    }
    if (onglet === "chirurgies") {
      return isMobile
        ? [objet, colonneIntervention]
        : [objet, colonneIntervention, colonneOperations, colonneStatutChirurgie];
    }
    return isMobile
      ? [objet, objet2]
      : [
          objet,
          objet2,
          {
            id: "telephone",
            header: "Téléphone",
            minWidth: 100,
            cell: (valeur) => (
              <span
                style={{
                  fontSize: "var(--text-sm)",
                  color: "var(--color-text-muted)",
                  fontFamily: "var(--font-mono)",
                }}
              >
                {valeur.telephone ?? "—"}
              </span>
            ),
          },
          {
            id: "naissance",
            header: "Naissance",
            minWidth: 85,
            sortAccessor: (patient) => patient.date_naissance,
            cell: (patient) => (
              <span
                style={{
                  fontSize: "var(--text-sm)",
                  color: "var(--color-text-secondary)",
                }}
              >
                {formatDate(patient.date_naissance)}
              </span>
            ),
          },
          {
            id: "creation",
            header: "Dossier créé",
            minWidth: 90,
            sortAccessor: (valeur) => valeur.date_creation,
            cell: (valeur) => (
              <span
                style={{
                  fontSize: "var(--text-sm)",
                  color: "var(--color-text-muted)",
                }}
              >
                {formatDate(valeur.date_creation)}
              </span>
            ),
          },
        ];
  }, [
    isMobile,
    onglet,
    tachesParPatient,
    tacheEnCours,
    cloturerTache,
    declarationEnCours,
    avancerDeclaration,
    canCreerDeclaration,
    canSoumettreDeclaration,
  ]);
  const toolbarLeft = useMemo(
    () => (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "var(--spacing-2)",
          padding: "0 var(--spacing-3)",
          height: hauteurControle,
          borderRadius: "var(--radius-md)",
          border: "1.5px solid var(--color-border)",
          background: "var(--color-white)",
          flex: isMobile ? undefined : 1,
          minWidth: isMobile ? undefined : 140,
          maxWidth: isMobile ? undefined : 300,
          width: isMobile ? "100%" : undefined,
          boxSizing: "border-box",
          transition: "border-color var(--duration-fast) var(--ease-ui)",
        }}
      >
        <Search
          size={isMobile ? 14 : 13}
          style={{
            color: "var(--color-text-muted)",
            flexShrink: 0,
          }}
        />
        <input
          type="text"
          value={recherche}
          onChange={(event) => setRecherche(event.target.value)}
          placeholder="Rechercher un patient…"
          aria-label="Rechercher un patient"
          style={{
            flex: 1,
            border: "none",
            background: "transparent",
            outline: "none",
            fontSize: isMobile ? 16 : "var(--text-md)",
            fontFamily: "inherit",
            color: "var(--color-text)",
            minWidth: 0,
            lineHeight: "var(--leading-normal)",
          }}
        />
        {recherche && (
          <button
            type="button"
            onClick={() => setRecherche("")}
            aria-label="Effacer la recherche"
            style={{
              width: isMobile ? "var(--touch-target)" : 24,
              height: isMobile ? "var(--touch-target)" : 24,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "none",
              background: "transparent",
              cursor: "pointer",
              color: "var(--color-text-muted)",
              borderRadius: "var(--radius-sm)",
              flexShrink: 0,
            }}
          >
            <X size={isMobile ? 14 : 12} />
          </button>
        )}
      </div>
    ),
    [isMobile, recherche, hauteurControle],
  );
  const toolbarRight = useMemo(
    () => (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "var(--spacing-2)",
          flexShrink: 0,
        }}
      >
        {onglet === "declarations" ? (
          <button
            type="button"
            onClick={() => setDeclarationModalOuverte(true)}
            style={objet2}
            aria-label="Créer une déclaration MDO"
            disabled={!canCreerDeclaration}
            title={
              canCreerDeclaration
                ? "Déclarer une maladie à déclaration obligatoire"
                : "Votre profil ne permet pas de créer une déclaration"
            }
          >
            <Plus size={isMobile ? 16 : 14} />
            {isMobile ? "Déclaration" : "Nouvelle déclaration"}
          </button>
        ) : onglet === "taches" ? (
          <button
            type="button"
            onClick={() => setTacheModalOuverte(true)}
            style={objet2}
            aria-label="Créer une nouvelle tâche"
          >
            <Plus size={isMobile ? 16 : 14} />
            {isMobile ? "Tâche" : "Nouvelle tâche"}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCreationOuverte(true)}
            style={objet2}
            aria-label="Créer un nouveau patient"
          >
            <Plus size={isMobile ? 16 : 14} />
            {isMobile ? "Nouveau" : "Nouveau patient"}
          </button>
        )}
      </div>
    ),
    [isMobile, onglet, canCreerDeclaration],
  );
  const condition = actifRef.current && loading && rows.length === 0;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        minHeight: 0,
        overflow: "hidden",
        padding: isMobile ? "var(--spacing-2)" : "var(--spacing-3)",
        gap: isMobile ? "var(--spacing-2)" : "var(--spacing-3)",
      }}
    >
      {condition ? (
        <SkeletonCards count={4} isMobile={isMobile} />
      ) : onglet === "declarations" ? (
        <ResumeDeclarations
          resume={declarationsMdo?.resume}
          isMobile={isMobile}
          filtre={filtreDeclaration}
          onFiltrer={(code) => {
            setFiltreDeclaration(code);
            setPageDeclarations(1);
          }}
        />
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: isMobile ? "repeat(2, 1fr)" : "repeat(4, 1fr)",
            gap: isMobile ? "var(--spacing-2)" : "var(--spacing-3)",
            flexShrink: 0,
          }}
        >
          <StatCard
            label="Total"
            compact={isMobile}
            value={
              loading ? (
                <LoaderCircle
                  size={14}
                  style={{
                    animation: "anim-spin 1s linear infinite",
                    color: "var(--color-primary)",
                  }}
                />
              ) : (
                total
              )
            }
            sub={loading ? undefined : `Page ${page}/${nbPages}`}
            color="var(--color-primary)"
            icon={<Users size={isMobile ? 13 : 15} />}
          />
          <StatCard
            label="Actifs"
            compact={isMobile}
            value={loading ? "…" : statistiques.actifs}
            sub="sur cette page"
            color="var(--color-success)"
            icon={<CircleCheck size={isMobile ? 13 : 15} />}
          />
          <StatCard
            label="Mineurs"
            compact={isMobile}
            value={loading ? "…" : statistiques.mineurs}
            sub={
              statistiques.nouveauxNes > 0
                ? `${statistiques.nouveauxNes} nouveau-né${statistiques.nouveauxNes > 1 ? "s" : ""}`
                : "< 18 ans"
            }
            color="var(--color-warn)"
            icon={<Baby size={isMobile ? 13 : 15} />}
            warn={statistiques.mineurs > 0}
            tooltip={
              statistiques.nouveauxNes > 0
                ? `${statistiques.mineurs} mineur(s) dont ${statistiques.nouveauxNes} nouveau-né(s) de moins de 28 jours`
                : "Patients de moins de 18 ans nécessitant un accord parental"
            }
          />
          <StatCard
            label="Inactifs"
            compact={isMobile}
            value={loading ? "…" : statistiques.inactifs}
            sub={
              loading
                ? undefined
                : `${statistiques.archives} arch. · ${statistiques.decedes} déc.`
            }
            color="var(--color-text-muted)"
            icon={<Archive size={isMobile ? 13 : 15} />}
            muted
          />
        </div>
      )}
      {onglet === "tous" && error && (
        <PreviewError message={error} onRetry={refetch} />
      )}
      {onglet === "taches" && erreurTaches && (
        <PreviewError message={erreurTaches} onRetry={chargerTaches} />
      )}
      {onglet === "chirurgies" && erreurChirurgies && (
        <PreviewError message={erreurChirurgies} onRetry={chargerChirurgies} />
      )}
      {onglet === "declarations" && erreurDeclarations && (
        <PreviewError
          message={erreurDeclarations}
          onRetry={chargerDeclarations}
        />
      )}
      {onglet === "psychotropes" && erreurPsychotropes && (
        <PreviewError
          message={erreurPsychotropes}
          onRetry={chargerPsychotropes}
        />
      )}
      <Tabs
        tabs={[
          {
            id: "tous",
            label: "Tous",
            icon: Users,
            count: total,
          },
          {
            id: "taches",
            label: "Tâches à faire",
            icon: ClipboardList,
            count: tachesPatients?.patients.length,
          },
          {
            id: "chirurgies",
            label: "Chirurgies",
            icon: Scissors,
            count: chirurgiesPatients?.patients.length,
          },
          {
            id: "psychotropes",
            label: "Psychotropes",
            icon: Pill,
            count: psychotropesPatients?.patients.length,
          },
          ...(canVoirDeclarations
            ? [
                {
                  id: "declarations",
                  label: "Déclarations MDO",
                  icon: FileWarning,
                  count: declarationsMdo?.resume.total,
                },
              ]
            : []),
        ]}
        activeId={onglet}
        onChange={changerOnglet}
        variant="folder"
        padded={!isMobile}
        isMobile={isMobile}
      />
      {onglet === "taches" && !chargementTaches && tachesPatients && (
        <ResumeTaches
          resume={tachesPatients.resume}
          isMobile={isMobile}
          filtre={filtreTache}
          onFiltrer={(code) => {
            setFiltreTache(code);
            setPageTaches(1);
          }}
        />
      )}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          overflow: "hidden",
        }}
      >
        {condition || vue.loading ? (
          <SkeletonTable
            rows={isMobile ? 5 : 8}
            columns={isMobile ? 2 : 5}
            showAvatar
            showHeader
            dense={isMobile}
            isMobile={isMobile}
          />
        ) : (
          <DataTable
            data={vue.data}
            columns={columns}
            rowKey={
              vue.rowKey ?? ((patient) => patient.patient_id)
            }
            bordered
            hover
            striped={false}
            dense={isMobile}
            loading={vue.loading}
            searchable={false}
            toolbarLeft={toolbarLeft}
            toolbarRight={toolbarRight}
            showExport={false}
            defaultSortColumnId={
              onglet === "declarations"
                ? "delai-mdo"
                : onglet === "psychotropes"
                  ? "statut-psy"
                  : "patient"
            }
            defaultSortDirection="asc"
            paginated
            page={vue.page}
            onPageChange={vue.onPageChange}
            pageSize={PATIENTS_PAGE_SIZE}
            pageSizeOptions={[10, 20, 50]}
            totalRows={vue.totalRows}
            showFooter
            emptyMessage={vue.emptyMessage}
            emptyFilterMessage="Aucun résultat."
            onRowClick={(patient) => ouvrirApercu(patient.patient_id)}
          />
        )}
      </div>
      <PatientPreview
        patientId={patientId}
        isOpen={isOpen}
        onClose={handleClose}
        onDossier={handleDossier}
        onUpdated={handleUpdated}
        onEdit={handleEdit}
        isMobile={isMobile}
      />
      <DeclarationMdoModal
        isOpen={declarationModalOuverte}
        onClose={() => setDeclarationModalOuverte(false)}
        onSaved={() => {
          chargerDeclarations();
        }}
        isMobile={isMobile}
      />
      <TacheFormModal
        isOpen={tacheModalOuverte}
        onClose={() => setTacheModalOuverte(false)}
        onSaved={() => {
          chargerTaches();
        }}
        isMobile={isMobile}
      />
      {creationOuverte && (
        <PatientFormModal
          mode="create"
          onClose={() => setCreationOuverte(false)}
          onSaved={() => refetch()}
          onOpenDossier={handleDossier}
          isMobile={isMobile}
        />
      )}
      {patient && (
        <PatientFormModal
          mode="edit"
          patient={patient}
          onClose={handleClose2}
          onSaved={handleSaved}
          isMobile={isMobile}
        />
      )}
    </div>
  );
};
