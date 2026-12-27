import { useCallback, useEffect, useRef, useState } from "react";
import {
  Baby,
  Building2,
  Calendar,
  Camera,
  ChevronLeft,
  ClipboardList,
  History,
  LoaderCircle,
  Mail,
  MapPin,
  Phone,
  Plus,
  User,
  Users,
  Wallet,
} from "lucide-react";
import { Avatar } from "../../components/ui/Avatar.jsx";
import { EmptyState } from "../../components/ui/EmptyState.jsx";
import { Skeleton } from "../../components/ui/Skeleton.jsx";
import { Tabs } from "../../components/ui/Tabs.jsx";
import { AntecedentsTab } from "./AntecedentsTab.jsx";
import { useToast } from "../../components/ui/Toast.jsx";
import { ReglementModal } from "../facturation/ReglementModal.jsx";
import {
  HistoriqueTab,
  construireEvenementsHistorique,
} from "./HistoriqueTab.jsx";
import {
  getAllergiesPatient,
  getAntecedentsPatient,
} from "../../services/antecedentsApi.js";
import { facturationApi } from "../../services/facturationApi.js";
import { paiementsApi } from "../../services/paiementsApi.js";
import {
  getPatient,
  updatePatient,
} from "../../services/patientsApi.js";
import { getConsultationsPatient } from "../../services/consultationsApi.js";
import { getOrdonnancesPatient } from "../../services/ordonnancesApi.js";
import { getRdvsPatient } from "../../services/agendaApi.js";
import {
  TRANCHES_AGE,
  formatAge,
  decrireIdentitePatient,
  getAgeEnAnnees,
  getTrancheAge,
} from "../../utils/age.js";
import { STATUTS_FACTURE, formatMontant } from "../../utils/facturation.js";
import {
  COULEURS_GROUPE_SANGUIN,
  STATUTS_PATIENT,
  formatDate,
} from "../../utils/patientDisplay.js";
import { SEVERITES_ALLERGIE } from "../../utils/severitesAllergie.js";
import {
  PHOTO_ACCEPT,
  traiterPhoto,
  validerPhoto,
} from "../../utils/photo.js";

function estDossierMineur(texte) {
  return getAgeEnAnnees(texte) < 18;
}

const dossierButtonBase = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "var(--spacing-1)",
  height: "var(--btn-h-md)",
  borderRadius: "var(--radius-md)",
  fontFamily: "inherit",
  fontWeight: 600,
  cursor: "pointer",
  whiteSpace: "nowrap",
  fontSize: "var(--text-base)",
  border: "none",
  flexShrink: 0,
  transition:
    "opacity var(--duration-fast) var(--ease-ui), background var(--duration-fast) var(--ease-ui)",
};

const dossierPrimaryButton = {
  ...dossierButtonBase,
  padding: "0 var(--spacing-3)",
  background: "var(--color-primary)",
  color: "var(--color-white)",
};

const dossierSecondaryButton = {
  ...dossierButtonBase,
  padding: "0 var(--spacing-3)",
  border: "1px solid var(--color-border)",
  background: "var(--color-white)",
  color: "var(--color-text-secondary)",
};

const DossierBadge = ({ color, bg, border, icon, children }) => (
  <span
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 5,
      padding: "2px 8px",
      borderRadius: "var(--radius-full)",
      fontSize: "var(--text-sm)",
      fontWeight: 700,
      color,
      background: bg,
      border: `1px solid ${border ?? "transparent"}`,
      whiteSpace: "nowrap",
      lineHeight: 1.5,
    }}
  >
    {icon}
    {children}
  </span>
);

const DossierStatutBadge = ({ statut }) => {
  // « Actif » est l'état par défaut : badge masqué. Seuls les statuts
  // informatifs (ex. Archivé) s'affichent.
  if (String(statut ?? "").toLowerCase() === "actif") {
    return null;
  }
  const item = STATUTS_PATIENT[statut];
  return item ? (
    <DossierBadge color={item.color} bg={item.bg} border={item.border}>
      {item.label}
    </DossierBadge>
  ) : (
    <span>{statut}</span>
  );
};

const DossierGroupeSanguin = ({ groupe, rhesus }) => {
  if (!groupe) {
    return (
      <span
        style={{
          color: "var(--color-text-faint)",
          fontSize: "var(--text-sm)",
        }}
      >
        —
      </span>
    );
  }
  const item = COULEURS_GROUPE_SANGUIN[groupe] ?? {
    color: "var(--color-text-muted)",
    bg: "var(--color-surface)",
    border: "var(--color-border-subtle)",
  };
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        padding: "2px 8px",
        borderRadius: "var(--radius-sm)",
        fontSize: "var(--text-base)",
        fontWeight: 800,
        color: item.color,
        background: item.bg,
        border: `1px solid ${item.border}`,
        whiteSpace: "nowrap",
      }}
    >
      {groupe}
      {rhesus}
    </span>
  );
};

const DossierInfoRow = ({ label, value, icon }) => (
  <div
    style={{
      display: "flex",
      alignItems: "flex-start",
      gap: "var(--spacing-2)",
      padding: "var(--spacing-2) 0",
      borderBottom: "1px solid var(--color-border-subtle)",
    }}
  >
    {icon && (
      <span
        style={{
          color: "var(--color-text-muted)",
          flexShrink: 0,
          marginTop: 2,
        }}
      >
        {icon}
      </span>
    )}
    <div
      style={{
        minWidth: 0,
      }}
    >
      <div
        style={{
          fontSize: "var(--text-xs)",
          fontWeight: 700,
          textTransform: "uppercase",
          letterSpacing: "0.06em",
          color: "var(--color-text-faint)",
          marginBottom: 2,
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontSize: "var(--text-md)",
          fontWeight: 500,
          color: "var(--color-text)",
        }}
      >
        {value ?? "—"}
      </div>
    </div>
  </div>
);

const DossierSectionTitle = ({ children, icon }) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      gap: 6,
      fontSize: "var(--text-xs)",
      fontWeight: 800,
      textTransform: "uppercase",
      letterSpacing: "0.08em",
      color: "var(--color-text-faint)",
      marginBottom: "var(--spacing-2)",
    }}
  >
    {icon}
    {children}
  </div>
);

const ProfilTab = ({ p: patient }) => (
  <div
    style={{
      display: "flex",
      flexDirection: "column",
      gap: "var(--spacing-6)",
    }}
  >
    <div>
      <DossierInfoRow
        label={
          patient.sexe === "F"
            ? "Née le"
            : patient.sexe === "M"
              ? "Né le"
              : "Naissance le"
        }
        value={`${formatDate(patient.date_naissance)} (${formatAge(patient.date_naissance)})`}
        icon={<Calendar size={13} />}
      />
      <DossierInfoRow
        label="Téléphone"
        value={patient.telephone ?? "—"}
        icon={<Phone size={13} />}
      />
      <DossierInfoRow
        label="Email"
        value={patient.email ?? "—"}
        icon={<Mail size={13} />}
      />
      <DossierInfoRow
        label="Adresse"
        value={patient.adresse ?? "—"}
        icon={<MapPin size={13} />}
      />
      <DossierInfoRow
        label="Profession"
        value={patient.profession ?? "—"}
        icon={<Building2 size={13} />}
      />
      <DossierInfoRow
        label="Situation familiale"
        value={patient.situation_familiale ?? "—"}
        icon={<Users size={13} />}
      />
      {patient.contact_urgence_nom && (
        <DossierInfoRow
          label="Contact urgence"
          value={[
            patient.contact_urgence_nom,
            patient.contact_urgence_telephone,
          ]
            .filter(Boolean)
            .join(" — ")}
          icon={<Phone size={13} />}
        />
      )}
    </div>
    {patient.notes_administratives && (
      <div>
        <DossierSectionTitle>Notes administratives</DossierSectionTitle>
        <div
          style={{
            padding: "var(--spacing-3)",
            borderRadius: "var(--radius-md)",
            background: "var(--color-surface)",
            border: "1px solid var(--color-border-subtle)",
            fontSize: "var(--text-md)",
            color: "var(--color-text-secondary)",
            lineHeight: "var(--leading-normal)",
          }}
        >
          {patient.notes_administratives}
        </div>
      </div>
    )}
  </div>
);

const FactureRow = ({ f: facture, onRegler }) => {
  const item = STATUTS_FACTURE[facture.statut] ?? {
    label: String(facture.statut ?? "—"),
    color: "var(--color-text-muted)",
    bg: "var(--color-surface)",
    border: "var(--color-border-subtle)",
  };
  const condition =
    Number(facture.reste_du) > 0 && facture.statut !== "annulee";
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 4,
        padding: "var(--spacing-3)",
        borderRadius: "var(--radius-md)",
        border: "1px solid var(--color-border-subtle)",
        background: "var(--color-white)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "var(--spacing-2)",
        }}
      >
        <span
          style={{
            fontWeight: 700,
            fontSize: "var(--text-base)",
            color: "var(--color-text)",
            fontFamily: "var(--font-mono)",
          }}
        >
          {facture.numero_facture}
        </span>
        <DossierBadge color={item.color} bg={item.bg} border={item.border}>
          {item.label}
        </DossierBadge>
      </div>
      <div
        style={{
          display: "flex",
          gap: "var(--spacing-3)",
          flexWrap: "wrap",
          fontSize: "var(--text-sm)",
          color: "var(--color-text-muted)",
        }}
      >
        <span>{formatDate(facture.date_facture)}</span>
        <span>{formatMontant(facture.montant_total_ttc)}</span>
      </div>
      {condition && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            fontSize: "var(--text-sm)",
            fontWeight: 700,
            color: "var(--color-danger)",
          }}
        >
          <span
            style={{
              width: 6,
              height: 6,
              borderRadius: "50%",
              background: "var(--color-danger)",
              flexShrink: 0,
            }}
          />
          <span
            style={{
              flex: 1,
            }}
          >
            {"Reste dû : "}
            {formatMontant(facture.reste_du)}
          </span>
          <button
            type="button"
            onClick={() => onRegler(facture)}
            style={{
              ...dossierSecondaryButton,
              height: "var(--btn-h-sm)",
              color: "var(--color-primary)",
              fontSize: "var(--text-sm)",
            }}
          >
            <Wallet size={13} />
            {" Régler le reste dû"}
          </button>
        </div>
      )}
    </div>
  );
};

const FacturationTab = ({ factures, solde, loadingFacturation, onRegler }) =>
  loadingFacturation ? (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "var(--spacing-2)",
      }}
    >
      {[0, 1, 2].map((item) => (
        <Skeleton key={item} variant="text" width="100%" height={54} subtle />
      ))}
    </div>
  ) : factures.length === 0 ? (
    <EmptyState
      icon={<Wallet size={22} />}
      title="Aucune facture"
      body="Aucune facture enregistrée pour ce patient."
      size="sm"
    />
  ) : (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "var(--spacing-5)",
      }}
    >
      {solde && (
        <div
          style={{
            padding: "var(--spacing-3) var(--spacing-4)",
            borderRadius: "var(--radius-md)",
            background: "var(--color-primary-light)",
            border: "1px solid var(--color-primary-xl)",
          }}
        >
          <div
            style={{
              fontSize: "var(--text-base)",
              fontWeight: 700,
              color: "var(--color-primary)",
              marginBottom: "var(--spacing-3)",
            }}
          >
            Solde du patient
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "var(--spacing-2)",
            }}
          >
            {[
              {
                label: "Total facturé",
                value: formatMontant(solde.total_factures),
                danger: false,
              },
              {
                label: "Total payé",
                value: formatMontant(solde.total_paye),
                danger: false,
              },
              {
                label: "Reste dû",
                value: formatMontant(solde.total_reste_du),
                danger: Number(solde.total_reste_du) > 0,
              },
              {
                label: "Acomptes non rattachés",
                value: formatMontant(solde.acomptes_non_rattaches),
                danger: false,
              },
            ].map((item) => (
              <div key={item.label}>
                <div
                  style={{
                    fontSize: "var(--text-xs)",
                    fontWeight: 700,
                    textTransform: "uppercase",
                    color: "var(--color-primary)",
                    marginBottom: 2,
                  }}
                >
                  {item.label}
                </div>
                <div
                  style={{
                    fontSize: "var(--text-md)",
                    fontWeight: 600,
                    color: item.danger
                      ? "var(--color-danger)"
                      : "var(--color-text)",
                  }}
                >
                  {item.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      <div>
        <DossierSectionTitle icon={<Wallet size={12} />}>
          Factures ({factures.length})
        </DossierSectionTitle>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "var(--spacing-2)",
          }}
        >
          {factures.map((facture) => (
            <FactureRow
              key={facture.facture_id}
              f={facture}
              onRegler={onRegler}
            />
          ))}
        </div>
      </div>
    </div>
  );

export const DossierPatientPage = ({
  patientId,
  onBack,
  medecinId,
  currentUserName,
  onNouvelleConsultation,
  initialOnglet,
  canVoirAntecedents = true,
  canVoirAllergies = true,
  canGererAntecedents = false,
  canGererAllergies = false,
}) => {
  const toast = useToast();
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 768px)");
    const onChange = () => setIsMobile(mediaQuery.matches);
    onChange();
    mediaQuery.addEventListener("change", onChange);
    return () => mediaQuery.removeEventListener("change", onChange);
  }, []);
  const [activeId, setActiveId] = useState(initialOnglet ?? "profil");
  const [dossier, setDossier] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [enErreur, setEnErreur] = useState(false);
  const [mediaQuery, setMediaQuery] = useState([]);
  const [resultatAllergies, setResultatAllergies] = useState([]);
  const [chargementAntecedents, setChargementAntecedents] = useState(false);
  const [factures, setFactures] = useState([]);
  const [solde, setSolde] = useState(null);
  const [loadingFacturation, setLoadingFacturation] = useState(false);
  const [facture, setFacture] = useState(null);
  const [evenementsHistorique, setEvenementsHistorique] = useState([]);
  const [chargementHistorique, setChargementHistorique] = useState(false);
  const [erreurHistorique, setErreurHistorique] = useState(false);
  const [historiqueCharge, setHistoriqueCharge] = useState(false);
  const valeurRef = useRef(0);
  const historiqueRef = useRef(0);
  const photoInputRef = useRef(null);
  const [photoEnCours, setPhotoEnCours] = useState(false);
  useEffect(() => {
    setActiveId("profil");
    setDossier(null);
    setEnErreur(false);
    setMediaQuery([]);
    setResultatAllergies([]);
    setFactures([]);
    setSolde(null);
    setFacture(null);
    setEvenementsHistorique([]);
    setChargementHistorique(false);
    setErreurHistorique(false);
    setHistoriqueCharge(false);
    historiqueRef.current += 1;
  }, [patientId]);
  useEffect(() => {
    if (initialOnglet) {
      setActiveId(initialOnglet);
    }
  }, [initialOnglet, patientId]);
  useEffect(() => {
    let annule = false;
    setChargement(true);
    getPatient(patientId)
      .then((resultat) => {
        if (!annule) {
          setDossier(resultat);
        }
      })
      .catch(() => {
        if (!annule) {
          setEnErreur(true);
          toast.error("Erreur", "Impossible de charger ce patient");
        }
      })
      .finally(() => {
        if (!annule) {
          setChargement(false);
        }
      });
    return () => {
      annule = true;
    };
  }, [patientId, toast]);
  const chargerAntecedents = useCallback(() => {
    setChargementAntecedents(true);
    Promise.all([
      canVoirAntecedents
        ? getAntecedentsPatient(patientId)
        : Promise.resolve([]),
      canVoirAllergies ? getAllergiesPatient(patientId) : Promise.resolve([]),
    ])
      .then(([mediaQuery, resultatAllergies]) => {
        setMediaQuery(mediaQuery);
        setResultatAllergies(resultatAllergies);
      })
      .catch(() =>
        toast.error("Erreur", "Impossible de charger les antécédents"),
      )
      .finally(() => setChargementAntecedents(false));
  }, [patientId, canVoirAntecedents, canVoirAllergies, toast]);
  useEffect(() => {
    chargerAntecedents();
  }, [chargerAntecedents]);
  const chargerFacturation = useCallback(async () => {
    const current = ++valeurRef.current;
    setLoadingFacturation(true);
    try {
      const [facturesPatient, soldePatient] = await Promise.all([
        facturationApi.getFacturesPatient(patientId),
        paiementsApi.getSoldePatient(patientId),
      ]);
      if (current !== valeurRef.current) {
        return;
      }
      setFactures(facturesPatient);
      setSolde(soldePatient);
    } catch {
      if (current === valeurRef.current) {
        toast.error("Erreur", "Impossible de charger la facturation");
      }
    } finally {
      if (current === valeurRef.current) {
        setLoadingFacturation(false);
      }
    }
  }, [patientId, toast]);
  useEffect(() => {
    chargerFacturation();
    return () => {
      valeurRef.current += 1;
    };
  }, [chargerFacturation]);
  const chargerHistorique = useCallback(async () => {
    const current = ++historiqueRef.current;
    setChargementHistorique(true);
    setErreurHistorique(false);
    try {
      const [consultationsReponse, ordonnancesReponse, rdvsReponse] =
        await Promise.all([
          getConsultationsPatient(patientId),
          getOrdonnancesPatient(patientId),
          getRdvsPatient(patientId),
        ]);
      if (current !== historiqueRef.current) {
        return;
      }
      const consultations = Array.isArray(consultationsReponse)
        ? consultationsReponse
        : (consultationsReponse?.rows ?? []);
      setEvenementsHistorique(
        construireEvenementsHistorique({
          consultations,
          ordonnances: Array.isArray(ordonnancesReponse)
            ? ordonnancesReponse
            : [],
          rdvs: Array.isArray(rdvsReponse) ? rdvsReponse : [],
        }),
      );
      setHistoriqueCharge(true);
    } catch {
      if (current === historiqueRef.current) {
        setErreurHistorique(true);
        toast.error("Erreur", "Impossible de charger l'historique");
      }
    } finally {
      if (current === historiqueRef.current) {
        setChargementHistorique(false);
      }
    }
  }, [patientId, toast]);
  useEffect(() => {
    if (
      activeId === "historique" &&
      !historiqueCharge &&
      !chargementHistorique &&
      !erreurHistorique
    ) {
      chargerHistorique();
    }
  }, [
    activeId,
    historiqueCharge,
    chargementHistorique,
    erreurHistorique,
    chargerHistorique,
  ]);
  const dossier2 = dossier;
  const patientNom = dossier2 ? `${dossier2.nom} ${dossier2.prenom}` : "";
  const resultat = dossier2 ? formatAge(dossier2.date_naissance) : "";
  const identitePatient = dossier2
    ? decrireIdentitePatient(dossier2)
    : { resume: "", detail: "" };
  const trancheAge = dossier2
    ? getTrancheAge(dossier2.date_naissance)
    : "adulte";
  const item = TRANCHES_AGE[trancheAge];
  const resultat2 = dossier2
    ? estDossierMineur(dossier2.date_naissance)
    : false;
  const resultatAllergiesFiltres = resultatAllergies.filter(
    (resultatAllergie) => resultatAllergie.active,
  );
  const mediaQuery2 = mediaQuery;
  const condition =
    !chargementAntecedents &&
    (mediaQuery.length > 0 || resultatAllergiesFiltres.length > 0);
  // Photo du patient : changement rapide depuis l'en-tête du dossier
  // (bouton caméra sur l'avatar), sans ouvrir le formulaire d'édition.
  const enregistrerPhotoPatient = useCallback(
    async (photo) => {
      if (!dossier || photoEnCours) {
        return;
      }
      setPhotoEnCours(true);
      try {
        await updatePatient(dossier.patient_id, {
          photo: photo || null,
        });
        setDossier((prev) =>
          prev ? { ...prev, photo: photo || null } : prev,
        );
        toast.success(
          photo ? "Photo mise à jour" : "Photo supprimée",
          photo
            ? `La photo de ${patientNom} a été enregistrée.`
            : `La photo de ${patientNom} a été retirée.`,
        );
      } catch {
        toast.error(
          "Erreur",
          "Impossible d'enregistrer la photo. Réessayez.",
        );
      } finally {
        setPhotoEnCours(false);
      }
    },
    [dossier, patientNom, photoEnCours, toast],
  );
  const handlePhotoPatientChange = useCallback(
    async (event) => {
      const fichier = event.target.files?.[0];
      event.target.value = "";
      if (!fichier) {
        return;
      }
      const erreurValidation = validerPhoto(fichier);
      if (erreurValidation) {
        toast.error("Photo refusée", erreurValidation);
        return;
      }
      try {
        const dataUrl = await traiterPhoto(fichier);
        await enregistrerPhotoPatient(dataUrl);
      } catch (error) {
        toast.error(
          "Photo refusée",
          error instanceof Error
            ? error.message
            : "Impossible de traiter cette image.",
        );
      }
    },
    [enregistrerPhotoPatient, toast],
  );
  const renderAvatarPatient = (taille) =>
    dossier2 ? (
      <div style={{ position: "relative", flexShrink: 0, lineHeight: 0 }}>
        <Avatar
          seed={dossier2.patient_id}
          name={patientNom}
          src={dossier2.photo}
          size={taille}
          alt={`Photo de ${patientNom}`}
        />
        <button
          type="button"
          onClick={() => photoInputRef.current?.click()}
          disabled={photoEnCours}
          aria-label={
            dossier2.photo
              ? "Changer la photo du patient"
              : "Ajouter une photo du patient"
          }
          title={
            dossier2.photo
              ? "Changer la photo du patient"
              : "Ajouter une photo du patient"
          }
          style={{
            position: "absolute",
            right: -4,
            bottom: -4,
            width: 24,
            height: 24,
            borderRadius: "50%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "var(--color-primary)",
            color: "var(--color-white)",
            border: "2px solid var(--color-white)",
            cursor: photoEnCours ? "not-allowed" : "pointer",
            padding: 0,
          }}
        >
          {photoEnCours ? (
            <LoaderCircle size={12} className="login-spin" />
          ) : (
            <Camera size={12} />
          )}
        </button>
      </div>
    ) : null;
  const tabs = [
    {
      id: "profil",
      label: "Profil",
      icon: User,
    },
    {
      id: "antecedents",
      label: "Antécédents",
      ariaLabel: "Antécédents et allergies",
      icon: ClipboardList,
    },
    {
      id: "historique",
      label: "Historique",
      icon: History,
    },
    {
      id: "facturation",
      label: "Facturation",
      icon: Wallet,
    },
  ];
  return !chargement && enErreur ? (
    <div
      style={{
        padding: "var(--spacing-6)",
      }}
    >
      <button type="button" onClick={onBack} style={dossierSecondaryButton}>
        <ChevronLeft size={13} />
        Retour
      </button>
      <div
        style={{
          marginTop: "var(--spacing-6)",
        }}
      >
        <EmptyState
          icon={<User size={24} />}
          title="Dossier introuvable"
          body="Impossible de charger ce dossier patient."
          size="sm"
        />
      </div>
    </div>
  ) : (
    <div
      style={{
        display: "flex",
        flexDirection: isMobile ? "column" : "row",
        height: "100%",
        overflow: "hidden",
      }}
    >
      <input
        ref={photoInputRef}
        type="file"
        accept={PHOTO_ACCEPT}
        hidden
        aria-hidden="true"
        tabIndex={-1}
        onChange={handlePhotoPatientChange}
      />
      {!isMobile && (
        <aside
          style={{
            width: 300,
            flexShrink: 0,
            display: "flex",
            flexDirection: "column",
            height: "100%",
            overflow: "hidden",
            borderRight: "1px solid var(--color-border-subtle)",
            background: "var(--color-white)",
          }}
        >
          <div
            style={{
              padding: "var(--spacing-4) var(--spacing-4) 0",
            }}
          >
            <button
              type="button"
              onClick={onBack}
              aria-label="Retour à la liste des patients"
              style={{
                ...dossierSecondaryButton,
                width: "100%",
              }}
            >
              <ChevronLeft size={13} />
              Retour
            </button>
          </div>
          <div
            className="scroll-thin-auto"
            style={{
              flex: 1,
              minHeight: 0,
              overflowY: "auto",
              padding: "var(--spacing-4)",
              display: "flex",
              flexDirection: "column",
              gap: "var(--spacing-4)",
            }}
          >
            {chargement || !dossier2 ? (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "var(--spacing-3)",
                  paddingTop: "var(--spacing-4)",
                }}
              >
                <Skeleton variant="avatar" width={64} height={64} subtle />
                <Skeleton variant="text" width="70%" height={17} subtle />
                <Skeleton variant="text" width="50%" height={12} subtle />
              </div>
            ) : (
              <>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "var(--spacing-2)",
                    textAlign: "center",
                  }}
                >
                  {renderAvatarPatient(64)}
                  <div
                    style={{
                      fontSize: 17,
                      fontWeight: 800,
                      color: "var(--color-text)",
                      lineHeight: "var(--leading-tight)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "var(--spacing-2)",
                    }}
                  >
                    {dossier2.nom} {dossier2.prenom}
                    {resultat2 && (
                      <Baby
                        size={14}
                        style={{
                          color: "var(--color-warn)",
                          flexShrink: 0,
                        }}
                      />
                    )}
                  </div>
                  <div
                    style={{
                      fontSize: "var(--text-sm)",
                      color: "var(--color-text-muted)",
                      fontFamily: "var(--font-mono)",
                    }}
                  >
                    {dossier2.numero_dossier}
                  </div>
                </div>
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "var(--spacing-2)",
                    justifyContent: "center",
                  }}
                >
                  <DossierStatutBadge statut={dossier2.statut} />
                  <DossierGroupeSanguin
                    groupe={dossier2.groupe_sanguin}
                    rhesus={dossier2.rhesus}
                  />
                  <DossierBadge
                    color={item.color}
                    bg={item.bg}
                    border={item.border}
                  >
                    <span title={identitePatient.detail}>
                      {identitePatient.resume}
                    </span>
                  </DossierBadge>
                </div>
                {condition && (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "var(--spacing-2)",
                    }}
                  >
                    {mediaQuery2.map((antecedent) => {
                      const item =
                        SEVERITES_ALLERGIE[antecedent.niveau_gravite];
                      return (
                        <div
                          key={antecedent.antecedent_id}
                          title={`Antécédent : ${antecedent.titre}`}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 5,
                            padding: "var(--spacing-2)",
                            borderRadius: "var(--radius-md)",
                            fontSize: "var(--text-sm)",
                            fontWeight: 700,
                            border: `1px solid ${item.border}`,
                            fontFamily: "inherit",
                            width: "100%",
                            textAlign: "left",
                            background: item.bg,
                            color: item.color,
                          }}
                        >
                          <ClipboardList
                            size={12}
                            style={{
                              flexShrink: 0,
                            }}
                          />
                          <span
                            style={{
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {antecedent.titre}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
          {!chargement && dossier2 && (
            <div
              style={{
                padding: "var(--spacing-4)",
                borderTop: "1px solid var(--color-border-subtle)",
                flexShrink: 0,
              }}
            >
              <button
                type="button"
                onClick={() => onNouvelleConsultation(patientId)}
                style={{
                  ...dossierPrimaryButton,
                  width: "100%",
                }}
              >
                <Plus size={13} />
                Nouvelle consultation
              </button>
            </div>
          )}
        </aside>
      )}
      <div
        style={{
          flex: 1,
          minWidth: 0,
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {isMobile && (
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: "var(--spacing-3)",
              padding: "var(--spacing-4) var(--spacing-3)",
              borderBottom: "1px solid var(--color-border-subtle)",
              flexShrink: 0,
              background: "var(--color-white)",
            }}
          >
            <button
              type="button"
              onClick={onBack}
              aria-label="Retour à la liste des patients"
              style={{
                width: "var(--touch-target)",
                height: "var(--touch-target)",
                minWidth: "var(--touch-target)",
                borderRadius: "var(--radius-md)",
                border: "1px solid var(--color-border)",
                background: "var(--color-surface)",
                color: "var(--color-text-muted)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                flexShrink: 0,
                marginTop: 2,
              }}
            >
              <ChevronLeft size={15} />
            </button>
            {(chargement || !dossier2) && (
              <div
                style={{
                  flex: 1,
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--spacing-3)",
                  minHeight: 52,
                }}
              >
                <Skeleton variant="avatar" width={52} height={52} subtle />
                <div
                  style={{
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    gap: "var(--spacing-2)",
                  }}
                >
                  <Skeleton variant="text" width="45%" height={17} subtle />
                  <Skeleton variant="text" width="30%" height={12} subtle />
                </div>
              </div>
            )}
            {!chargement && dossier2 && (
              <div
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "var(--spacing-3)",
                  flex: 1,
                  minWidth: 0,
                }}
              >
                {renderAvatarPatient(52)}
                <div
                  style={{
                    minWidth: 0,
                    flex: 1,
                  }}
                >
                  <div
                    style={{
                      fontSize: 17,
                      fontWeight: 800,
                      color: "var(--color-text)",
                      lineHeight: "var(--leading-tight)",
                      display: "flex",
                      alignItems: "center",
                      gap: "var(--spacing-2)",
                      minWidth: 0,
                    }}
                  >
                    <span
                      style={{
                        minWidth: 0,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {dossier2.nom} {dossier2.prenom}
                    </span>
                    {resultat2 && (
                      <Baby
                        size={14}
                        style={{
                          color: "var(--color-warn)",
                          flexShrink: 0,
                        }}
                      />
                    )}
                  </div>
                  <div
                    className="scroll-thin-auto"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "var(--spacing-2)",
                      marginTop: "var(--spacing-1)",
                      overflowX: "auto",
                      overflowY: "hidden",
                      flexWrap: "nowrap",
                      whiteSpace: "nowrap",
                      minWidth: 0,
                      paddingBottom: 1,
                    }}
                  >
                    <span
                      style={{
                        fontSize: "var(--text-sm)",
                        color: "var(--color-text-muted)",
                        fontFamily: "var(--font-mono)",
                        flexShrink: 0,
                      }}
                    >
                      {dossier2.numero_dossier}
                    </span>
                    <DossierStatutBadge statut={dossier2.statut} />
                    <DossierGroupeSanguin
                      groupe={dossier2.groupe_sanguin}
                      rhesus={dossier2.rhesus}
                    />
                    <DossierBadge
                      color={item.color}
                      bg={item.bg}
                      border={item.border}
                    >
                      <span title={identitePatient.detail}>
                        {identitePatient.resume}
                      </span>
                    </DossierBadge>
                  </div>
                  {condition && (
                    <div
                      className="scroll-thin-auto"
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "var(--spacing-2)",
                        marginTop: "var(--spacing-1)",
                        overflowX: "auto",
                        overflowY: "hidden",
                        flexWrap: "nowrap",
                        whiteSpace: "nowrap",
                        minWidth: 0,
                        paddingBottom: 1,
                      }}
                    >
                      {mediaQuery2.map((antecedent) => {
                        const item =
                          SEVERITES_ALLERGIE[antecedent.niveau_gravite];
                        return (
                          <div
                            key={antecedent.antecedent_id}
                            title={`Antécédent : ${antecedent.titre}`}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 5,
                              padding: "2px 8px",
                              borderRadius: "var(--radius-full)",
                              fontSize: "var(--text-sm)",
                              fontWeight: 700,
                              whiteSpace: "nowrap",
                              lineHeight: 1.5,
                              border: `1px solid ${item.border}`,
                              fontFamily: "inherit",
                              flexShrink: 0,
                              background: item.bg,
                              color: item.color,
                            }}
                          >
                            <ClipboardList
                              size={12}
                              style={{
                                flexShrink: 0,
                              }}
                            />
                            {antecedent.titre}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
        {dossier2 && (
          <Tabs
            tabs={tabs}
            activeId={activeId}
            onChange={(valeur) => setActiveId(valeur)}
            variant="folder"
            isMobile={isMobile}
          />
        )}
        <div
          className="scroll-thin-auto"
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: "auto",
            padding: isMobile ? "var(--spacing-3)" : "var(--spacing-5)",
            maxWidth: 860,
            width: "100%",
            margin: "0 auto",
            boxSizing: "border-box",
          }}
        >
          {chargement && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexDirection: "column",
                gap: "var(--spacing-3)",
                paddingTop: "var(--spacing-10)",
              }}
            >
              <LoaderCircle
                size={28}
                className="u-spin"
                style={{
                  color: "var(--color-primary)",
                }}
              />
              <p
                style={{
                  fontSize: "var(--text-base)",
                  color: "var(--color-text-muted)",
                }}
              >
                Chargement du dossier…
              </p>
            </div>
          )}
          {!chargement && dossier2 && activeId === "profil" && (
            <ProfilTab p={dossier2} />
          )}
          {!chargement && dossier2 && activeId === "antecedents" && (
            <AntecedentsTab
              antecedents={mediaQuery}
              allergies={resultatAllergies}
              chargement={chargementAntecedents}
              canVoirAntecedents={canVoirAntecedents}
              canVoirAllergies={canVoirAllergies}
              isMobile={isMobile}
              patientId={patientId}
              nomPatient={patientNom}
              canGererAntecedents={canGererAntecedents}
              canGererAllergies={canGererAllergies}
              onCree={chargerAntecedents}
            />
          )}
          {!chargement && dossier2 && activeId === "historique" && (
            <HistoriqueTab
              evenements={evenementsHistorique}
              chargement={chargementHistorique}
              erreur={erreurHistorique}
              onReessayer={chargerHistorique}
            />
          )}
          {!chargement && dossier2 && activeId === "facturation" && (
            <FacturationTab
              factures={factures}
              solde={solde}
              loadingFacturation={loadingFacturation}
              onRegler={setFacture}
            />
          )}
        </div>
        {isMobile && dossier2 && (
          <button
            type="button"
            onClick={() => onNouvelleConsultation(patientId)}
            aria-label="Nouvelle consultation"
            style={{
              position: "fixed",
              bottom:
                "calc(var(--spacing-5) + env(safe-area-inset-bottom, 0px))",
              right: "var(--spacing-4)",
              width: 52,
              height: 52,
              borderRadius: "var(--radius-full)",
              border: "none",
              background: "var(--color-primary)",
              color: "var(--color-white)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "var(--shadow-lg)",
              cursor: "pointer",
            }}
          >
            <Plus size={22} />
          </button>
        )}
        {facture && (
          <ReglementModal
            facture={facture}
            patientNom={patientNom || "Patient"}
            onClose={() => setFacture(null)}
            onRegle={() => {
              setFacture(null);
              chargerFacturation();
            }}
          />
        )}
      </div>
    </div>
  );
};
