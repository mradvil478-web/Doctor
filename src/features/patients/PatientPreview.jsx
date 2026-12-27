import { useCallback, useEffect, useState } from "react";
import {
  Baby,
  Building2,
  Calendar,
  FolderOpen,
  LoaderCircle,
  Mail,
  MapPin,
  Pencil,
  Phone,
  RefreshCw,
  TriangleAlert,
  Users,
} from "lucide-react";
import { Avatar } from "../../components/ui/Avatar.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { Modal } from "../../components/ui/Modal.jsx";
import { useToast } from "../../components/ui/Toast.jsx";
import { getAllergiesPatient } from "../../services/antecedentsApi.js";
import { getPatient } from "../../services/patientsApi.js";
import {
  TRANCHES_AGE,
  decrireIdentitePatient,
  getAgeEnAnnees,
  getTrancheAge,
} from "../../utils/age.js";
import {
  COULEURS_GROUPE_SANGUIN,
  STATUTS_PATIENT,
  formatDate,
} from "../../utils/patientDisplay.js";

export function estPatientMineur(texte) {
  return getAgeEnAnnees(texte) < 18;
}

export const PreviewError = ({ message, onRetry }) => (
  <div
    className="ui-alert ui-alert--danger"
    style={{
      marginBottom: "var(--spacing-2)",
      flexShrink: 0,
    }}
  >
    <span className="ui-alert__icon">
      <TriangleAlert size={14} />
    </span>
    <div className="ui-alert__body">{message}</div>
    <button
      onClick={onRetry}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "var(--spacing-1)",
        padding: "0 var(--spacing-3)",
        height: "var(--btn-h-sm)",
        borderRadius: "var(--radius-sm)",
        border: "1px solid var(--color-danger)",
        background: "transparent",
        color: "var(--color-danger)",
        fontSize: "var(--text-sm)",
        fontWeight: 700,
        cursor: "pointer",
        fontFamily: "inherit",
        flexShrink: 0,
        whiteSpace: "nowrap",
      }}
    >
      <RefreshCw size={11} />
      Réessayer
    </button>
  </div>
);

const PreviewBadge = ({ color, bg, border, icon, children }) => (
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

export const PreviewStatutBadge = ({ statut }) => {
  // « Actif » est l'état par défaut : badge masqué. Seuls les statuts
  // informatifs (ex. Archivé) s'affichent.
  if (String(statut ?? "").toLowerCase() === "actif") {
    return null;
  }
  const item = STATUTS_PATIENT[statut];
  return item ? (
    <PreviewBadge color={item.color} bg={item.bg} border={item.border}>
      {item.label}
    </PreviewBadge>
  ) : (
    <span>{statut}</span>
  );
};

const PreviewGroupeSanguin = ({ groupe, rhesus }) => {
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
  const item = COULEURS_GROUPE_SANGUIN[groupe];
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
      }}
    >
      {groupe}
      {rhesus}
    </span>
  );
};

const PreviewInfoRow = ({ label, value, icon }) => (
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

const PREVIEW_WIDTH = 520;

export const PatientPreview = ({
  patientId,
  isOpen,
  onClose,
  onDossier,
  onUpdated,
  onEdit,
  isMobile = false,
}) => {
  const toast = useToast();
  const [patient, setPatient] = useState(null);
  const [headerLoading, setHeaderLoading] = useState(false);
  const [allergies, setAllergies] = useState([]);
  const [chargementAllergies, setChargementAllergies] = useState(false);
  useEffect(() => {
    if (isOpen) {
      setPatient(null);
      setAllergies([]);
    }
  }, [patientId, isOpen]);
  const chargerPatient = useCallback(() => {
    if (!patientId || !isOpen) {
      return;
    }
    let annule = false;
    setHeaderLoading(true);
    getPatient(patientId)
      .then((resultat) => {
        if (!annule) {
          setPatient(resultat);
        }
      })
      .catch(() => {
        if (!annule) {
          toast.error("Erreur", "Impossible de charger le patient");
        }
      })
      .finally(() => {
        if (!annule) {
          setHeaderLoading(false);
        }
      });
    return () => {
      annule = true;
    };
  }, [patientId, isOpen, toast]);
  useEffect(() => {
    chargerPatient();
  }, [chargerPatient]);
  const chargerAllergies = useCallback(() => {
    if (!patientId || !isOpen) {
      return;
    }
    let annule = false;
    setChargementAllergies(true);
    getAllergiesPatient(patientId)
      .then((resultat) => {
        if (!annule) {
          setAllergies(resultat);
        }
      })
      .catch(() => {
        if (!annule) {
          toast.error("Erreur", "Impossible de charger les allergies");
        }
      })
      .finally(() => {
        if (!annule) {
          setChargementAllergies(false);
        }
      });
    return () => {
      annule = true;
    };
  }, [patientId, isOpen, toast]);
  useEffect(() => {
    chargerAllergies();
  }, [chargerAllergies]);
  const handleClick = useCallback(() => {
    if (patient) {
      onEdit?.(patient);
    }
  }, [patient, onEdit]);
  const patient2 = patient;
  const identite = patient2
    ? decrireIdentitePatient(patient2)
    : { resume: "", detail: "" };
  const trancheAge = patient2
    ? getTrancheAge(patient2.date_naissance)
    : "adulte";
  const item = TRANCHES_AGE[trancheAge];
  const resultat2 = patient2
    ? estPatientMineur(patient2.date_naissance)
    : false;
  const estNouveauNe = trancheAge === "nouveau-ne";
  const nomComplet = patient2 ? `${patient2.nom} ${patient2.prenom}` : "";
  const allergiesFiltres = allergies.filter((allergie) => allergie.active);
  const allergiesFiltres2 = allergiesFiltres.filter(
    (allergie) =>
      allergie.severite === "anaphylaxie" || allergie.severite === "severe",
  );
  const handleClick2 = () => {
    if (patientId) {
      onClose();
      onDossier(patientId);
    }
  };
  const contenu = patient2 ? (
    <>
      {patient2.nom} {patient2.prenom}
      {resultat2 && (
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 3,
          }}
        >
          {estNouveauNe && (
            <span
              style={{
                display: "inline-block",
                width: 6,
                height: 6,
                borderRadius: "var(--radius-full)",
                background: "var(--color-danger)",
                flexShrink: 0,
              }}
            />
          )}
          <Baby
            size={14}
            style={{
              color: estNouveauNe ? "var(--color-danger)" : "var(--color-warn)",
            }}
          />
        </span>
      )}
    </>
  ) : undefined;
  const subtitle = patient2 ? (
    <>
      <div
        style={{
          fontFamily: "var(--font-mono)",
        }}
      >
        {patient2.numero_dossier}
      </div>
      <div
        style={{
          display: "flex",
          gap: "var(--spacing-2)",
          flexWrap: "wrap",
          marginTop: "var(--spacing-2)",
          alignItems: "center",
        }}
      >
        <PreviewStatutBadge statut={patient2.statut} />
        <PreviewGroupeSanguin
          groupe={patient2.groupe_sanguin}
          rhesus={patient2.rhesus}
        />
        <PreviewBadge color={item.color} bg={item.bg} border={item.border}>
          <span title={identite.detail}>{identite.resume}</span>
        </PreviewBadge>
      </div>
      {!chargementAllergies && allergiesFiltres.length > 0 && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            marginTop: "var(--spacing-2)",
            padding: "4px 10px",
            borderRadius: "var(--radius-md)",
            border: `1px solid ${allergiesFiltres2.length > 0 ? "var(--color-danger-border)" : "var(--color-warn-border)"}`,
            fontFamily: "inherit",
            width: "fit-content",
            background:
              allergiesFiltres2.length > 0
                ? "var(--color-danger-bg)"
                : "var(--color-warn-bg)",
          }}
        >
          <TriangleAlert
            size={13}
            style={{
              color:
                allergiesFiltres2.length > 0
                  ? "var(--color-danger)"
                  : "var(--color-warn)",
              flexShrink: 0,
            }}
          />
          <span
            style={{
              fontSize: "var(--text-sm)",
              fontWeight: 700,
              color:
                allergiesFiltres2.length > 0
                  ? "var(--color-danger)"
                  : "var(--color-warn)",
            }}
          >
            {allergiesFiltres.length}
            {" allergie"}
            {allergiesFiltres.length > 1 ? "s" : ""}
            {allergiesFiltres2.length > 0 ? " — sévère" : ""}
          </span>
        </div>
      )}
    </>
  ) : undefined;
  return (
    <Modal
      variant="drawer"
      width={PREVIEW_WIDTH}
      isOpen={isOpen}
      onClose={onClose}
      isMobile={isMobile}
      title={contenu}
      subtitle={subtitle}
      icon={
        patient2 ? (
          <Avatar
            seed={patient2.patient_id}
            name={nomComplet}
            src={patient2.photo}
            size={52}
            alt={`Photo de ${nomComplet}`}
          />
        ) : undefined
      }
      iconBare
      headerLoading={headerLoading || !patient2}
      ariaLabel={patient2 ? `Dossier de ${nomComplet}` : "Détail patient"}
      bodyPadding={false}
      footerAlign="between"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Fermer
          </Button>
          {patient2 && (
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "var(--spacing-2)",
              }}
            >
              <Button
                variant="secondary"
                icon={<Pencil size={13} />}
                onClick={handleClick}
              >
                Modifier
              </Button>
              <Button
                variant="primary"
                icon={<FolderOpen size={13} />}
                onClick={handleClick2}
              >
                {isMobile ? "Dossier" : "Ouvrir le dossier"}
              </Button>
            </div>
          )}
        </>
      }
    >
      <div
        style={{
          padding: isMobile
            ? "var(--spacing-3)"
            : "var(--spacing-4) var(--spacing-5)",
        }}
      >
        {headerLoading && (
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
              Chargement…
            </p>
          </div>
        )}
        {!headerLoading && patient2 && (
          <div>
            <PreviewInfoRow
              label={
                patient2.sexe === "F"
                  ? "Née le"
                  : patient2.sexe === "M"
                    ? "Né le"
                    : "Naissance le"
              }
              value={`${formatDate(patient2.date_naissance)} (${identite.ageLong})`}
              icon={<Calendar size={13} />}
            />
            <PreviewInfoRow
              label="Téléphone"
              value={patient2.telephone ?? "—"}
              icon={<Phone size={13} />}
            />
            <PreviewInfoRow
              label="Email"
              value={patient2.email ?? "—"}
              icon={<Mail size={13} />}
            />
            <PreviewInfoRow
              label="Adresse"
              value={patient2.adresse ?? "—"}
              icon={<MapPin size={13} />}
            />
            <PreviewInfoRow
              label="Profession"
              value={patient2.profession ?? "—"}
              icon={<Building2 size={13} />}
            />
            <PreviewInfoRow
              label="Situation familiale"
              value={patient2.situation_familiale ?? "—"}
              icon={<Users size={13} />}
            />
            {patient2.contact_urgence_nom && (
              <PreviewInfoRow
                label="Contact urgence"
                value={[
                  patient2.contact_urgence_nom,
                  patient2.contact_urgence_telephone,
                ]
                  .filter(Boolean)
                  .join(" — ")}
                icon={<Phone size={13} />}
              />
            )}
            {patient2.notes_administratives && (
              <div
                style={{
                  marginTop: "var(--spacing-4)",
                }}
              >
                <div
                  style={{
                    fontSize: "var(--text-xs)",
                    fontWeight: 800,
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                    color: "var(--color-text-faint)",
                    marginBottom: "var(--spacing-2)",
                  }}
                >
                  Notes administratives
                </div>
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
                  {patient2.notes_administratives}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};
