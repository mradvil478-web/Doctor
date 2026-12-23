import { useMemo, useState } from "react";
import {
  CalendarClock,
  History,
  Pill,
  RotateCcw,
  Stethoscope,
} from "lucide-react";
import { Button } from "../../components/ui/Button.jsx";
import { EmptyState } from "../../components/ui/EmptyState.jsx";
import { Skeleton } from "../../components/ui/Skeleton.jsx";
import { getNomPrescripteur } from "../../services/ordonnancesApi.js";
import { formatDate } from "../../utils/patientDisplay.js";

// Onglet « Historique » du dossier patient : une seule timeline
// chronologique (récente → ancienne) fusionnant consultations,
// ordonnances et rendez-vous du patient, avec filtres par type.

const META_TYPES = {
  consultation: {
    label: "Consultation",
    icon: Stethoscope,
    color: "var(--color-primary)",
    bg: "var(--color-primary-light)",
  },
  ordonnance: {
    label: "Ordonnance",
    icon: Pill,
    color: "#7c3aed",
    bg: "#f5f3ff",
  },
  rdv: {
    label: "Rendez-vous",
    icon: CalendarClock,
    color: "#2563eb",
    bg: "#eff6ff",
  },
};

const LABELS_TYPE_RDV = {
  suivi: "Suivi",
  standard: "Consultation",
  controle: "Contrôle",
  contrôle: "Contrôle",
  urgence: "Urgence",
  vaccin: "Vaccination",
  bilan: "Bilan",
};

const BADGE_VERT = {
  color: "#15803d",
  bg: "#f0fdf4",
  border: "#bbf7d0",
};
const BADGE_AMBRE = {
  color: "#a16207",
  bg: "#fefce8",
  border: "#fde68a",
};
const BADGE_BLEU = {
  color: "#1d4ed8",
  bg: "#eff6ff",
  border: "#bfdbfe",
};
const BADGE_VIOLET = {
  color: "#6d28d9",
  bg: "#f5f3ff",
  border: "#ddd6fe",
};
const BADGE_ROUGE = {
  color: "#b91c1c",
  bg: "#fef2f2",
  border: "#fecaca",
};
const BADGE_GRIS = {
  color: "var(--color-text-muted)",
  bg: "var(--color-surface)",
  border: "var(--color-border-subtle)",
};

const horodatageValeur = (valeur) => {
  if (!valeur) {
    return 0;
  }
  const temps = new Date(valeur).getTime();
  return Number.isNaN(temps) ? 0 : temps;
};

const texteMedecin = (ligne) =>
  [ligne.medecin_titre, ligne.medecin_prenom, ligne.medecin_nom]
    .filter(Boolean)
    .join(" ")
    .trim() || null;

function evenementConsultation(consultation) {
  const medecin = texteMedecin(consultation);
  const ligneMedecin = medecin
    ? consultation.nom_specialite
      ? `${medecin} · ${consultation.nom_specialite}`
      : medecin
    : (consultation.nom_specialite ?? null);
  return {
    id: `consultation-${consultation.consultation_id}`,
    type: "consultation",
    horodatage:
      consultation.date_consultation ?? consultation.date_creation ?? null,
    heure: null,
    titre:
      consultation.motif_libelle ?? consultation.motif ?? "Consultation",
    numero:
      consultation.numero_consultation ?? consultation.numero_visite ?? null,
    lignes: [
      consultation.diagnostic_libelle ?? consultation.diagnostic ?? null,
      ligneMedecin,
    ].filter(Boolean),
    statut: consultation.statut ?? null,
    estPsychotrope: false,
    estAVenir: false,
  };
}

function evenementOrdonnance(ordonnance) {
  const prescripteur = getNomPrescripteur(ordonnance);
  return {
    id: `ordonnance-${ordonnance.ordonnance_id ?? ordonnance.prescription_id}`,
    type: "ordonnance",
    horodatage:
      ordonnance.date_creation ?? ordonnance.date_prescription ?? null,
    heure: null,
    titre: ordonnance.numero_ordonnance
      ? `Ordonnance ${ordonnance.numero_ordonnance}`
      : "Ordonnance",
    numero: null,
    lignes: [prescripteur].filter(Boolean),
    statut: ordonnance.statut ?? null,
    estPsychotrope:
      !!ordonnance.contient_psychotrope ||
      ordonnance.classification_maximale === "psychotrope",
    estAVenir: false,
  };
}

function evenementRdv(rdv) {
  const date = rdv.date_rdv ?? null;
  const heure = rdv.heure_debut ?? null;
  const horodatage = date ? (heure ? `${date}T${heure}:00` : date) : null;
  const aujourdhui = new Date();
  aujourdhui.setHours(0, 0, 0, 0);
  const labelType =
    LABELS_TYPE_RDV[String(rdv.type_rdv ?? "").toLowerCase()] ??
    (rdv.type_rdv ? String(rdv.type_rdv) : null);
  return {
    id: `rdv-${rdv.rdv_id}`,
    type: "rdv",
    horodatage,
    heure,
    titre: rdv.motif ?? labelType ?? "Rendez-vous",
    numero: rdv.numero_rdv ?? null,
    lignes: [labelType, rdv.notes_rdv ?? null].filter(Boolean),
    statut: rdv.statut ?? null,
    estPsychotrope: false,
    estAVenir:
      String(rdv.statut ?? "").toLowerCase() === "planifie" &&
      horodatageValeur(horodatage) >= aujourdhui.getTime(),
  };
}

export function construireEvenementsHistorique({
  consultations = [],
  ordonnances = [],
  rdvs = [],
} = {}) {
  const evenements = [
    ...(consultations ?? []).map(evenementConsultation),
    ...(ordonnances ?? []).map(evenementOrdonnance),
    ...(rdvs ?? []).map(evenementRdv),
  ];
  evenements.sort(
    (a, b) => horodatageValeur(b.horodatage) - horodatageValeur(a.horodatage),
  );
  return evenements;
}

function badgePourEvenement(evenement) {
  const statut = String(evenement.statut ?? "").toLowerCase();
  if (evenement.type === "rdv" && evenement.estAVenir) {
    return { label: "À venir", ...BADGE_BLEU };
  }
  if (evenement.type === "rdv") {
    if (statut === "termine") return { label: "Terminé", ...BADGE_VERT };
    if (statut === "en_salle") return { label: "En salle", ...BADGE_VIOLET };
    if (statut === "en_cours") return { label: "En cours", ...BADGE_BLEU };
    if (statut === "annule") return { label: "Annulé", ...BADGE_ROUGE };
    if (statut === "absent") return { label: "Absent", ...BADGE_GRIS };
    return { label: "Planifié", ...BADGE_BLEU };
  }
  if (statut === "annulee" || statut === "annule") {
    return { label: "Annulée", ...BADGE_ROUGE };
  }
  if (statut === "brouillon") {
    return { label: "Brouillon", ...BADGE_AMBRE };
  }
  if (statut === "en_cours") {
    return { label: "En cours", ...BADGE_BLEU };
  }
  if (
    statut === "finalisee" ||
    statut === "active" ||
    statut === "verrouilee" ||
    statut === "terminee" ||
    statut === "validee"
  ) {
    return { label: "Finalisée", ...BADGE_VERT };
  }
  return {
    label: statut ? statut.charAt(0).toUpperCase() + statut.slice(1) : "—",
    ...BADGE_GRIS,
  };
}

const HistoriqueBadge = ({ color, bg, border, children }) => (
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
    {children}
  </span>
);

const EvenementTimeline = ({ evenement }) => {
  const meta = META_TYPES[evenement.type];
  const Icon = meta.icon;
  const badge = badgePourEvenement(evenement);
  const dateLabel = [
    formatDate(evenement.horodatage),
    evenement.heure,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <div
      style={{
        position: "relative",
        paddingLeft: 52,
      }}
    >
      <span
        style={{
          position: "absolute",
          left: 0,
          top: 2,
          width: 40,
          height: 40,
          borderRadius: "50%",
          background: meta.bg,
          color: meta.color,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: "0 0 0 3px var(--color-white)",
          zIndex: 1,
        }}
      >
        <Icon size={18} />
      </span>
      <div
        style={{
          background: "var(--color-white)",
          border: "1px solid var(--color-border-subtle)",
          borderRadius: "var(--radius-lg)",
          padding: "var(--spacing-3) var(--spacing-4)",
          display: "flex",
          flexDirection: "column",
          gap: 4,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: "var(--spacing-2)",
          }}
        >
          <span
            style={{
              fontWeight: 700,
              fontSize: "var(--text-base)",
              color: "var(--color-text)",
              lineHeight: "var(--leading-snug)",
            }}
          >
            {evenement.titre}
          </span>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              flexShrink: 0,
            }}
          >
            {evenement.estPsychotrope && (
              <HistoriqueBadge {...BADGE_VIOLET}>Psychotrope</HistoriqueBadge>
            )}
            <HistoriqueBadge {...badge}>{badge.label}</HistoriqueBadge>
          </span>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "var(--spacing-2)",
            flexWrap: "wrap",
            fontSize: "var(--text-sm)",
            color: "var(--color-text-muted)",
          }}
        >
          <span>{dateLabel}</span>
          <span
            style={{
              fontWeight: 700,
              color: meta.color,
            }}
          >
            {meta.label}
          </span>
          {evenement.numero && (
            <span style={{ fontFamily: "var(--font-mono)" }}>
              {evenement.numero}
            </span>
          )}
        </div>
        {evenement.lignes.map((ligne) => (
          <p
            key={ligne}
            style={{
              fontSize: "var(--text-sm)",
              color: "var(--color-text-secondary)",
              lineHeight: "var(--leading-normal)",
            }}
          >
            {ligne}
          </p>
        ))}
      </div>
    </div>
  );
};

export const HistoriqueTab = ({
  evenements,
  chargement,
  erreur,
  onReessayer,
}) => {
  const [filtre, setFiltre] = useState("tous");
  const compteurs = useMemo(() => {
    const compte = { tous: evenements.length, consultation: 0, ordonnance: 0, rdv: 0 };
    for (const evenement of evenements) {
      compte[evenement.type] = (compte[evenement.type] ?? 0) + 1;
    }
    return compte;
  }, [evenements]);
  const filtres = useMemo(
    () => [
      { id: "tous", label: "Tous", icon: History },
      { id: "consultation", label: "Consultations", icon: Stethoscope },
      { id: "ordonnance", label: "Ordonnances", icon: Pill },
      { id: "rdv", label: "Rendez-vous", icon: CalendarClock },
    ],
    [],
  );
  const evenementsFiltres = useMemo(
    () =>
      filtre === "tous"
        ? evenements
        : evenements.filter((evenement) => evenement.type === filtre),
    [evenements, filtre],
  );

  if (chargement) {
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "var(--spacing-2)",
        }}
      >
        {[0, 1, 2, 3].map((item) => (
          <Skeleton key={item} variant="text" width="100%" height={76} subtle />
        ))}
      </div>
    );
  }

  if (erreur) {
    return (
      <EmptyState
        icon={<History size={22} />}
        title="Historique inchargeable"
        body="Impossible de charger l'historique de ce patient."
        size="sm"
        action={
          <Button
            variant="secondary"
            size="sm"
            icon={<RotateCcw size={13} />}
            onClick={onReessayer}
          >
            Réessayer
          </Button>
        }
      />
    );
  }

  if (evenements.length === 0) {
    return (
      <EmptyState
        icon={<History size={22} />}
        title="Aucun événement"
        body="Aucune consultation, ordonnance ou rendez-vous pour ce patient."
        size="sm"
      />
    );
  }

  let anneePrecedente = null;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "var(--spacing-4)",
      }}
    >
      <div
        style={{
          display: "flex",
          gap: "var(--spacing-2)",
          flexWrap: "wrap",
        }}
      >
        {filtres.map((item) => {
          const actif = filtre === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setFiltre(item.id)}
              aria-pressed={actif}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "6px 12px",
                borderRadius: "var(--radius-full)",
                border: actif
                  ? "1px solid var(--color-primary)"
                  : "1px solid var(--color-border)",
                background: actif
                  ? "var(--color-primary)"
                  : "var(--color-white)",
                color: actif
                  ? "var(--color-white)"
                  : "var(--color-text-secondary)",
                fontSize: "var(--text-sm)",
                fontWeight: 700,
                fontFamily: "inherit",
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              <Icon size={14} />
              {item.label}
              <span
                style={{
                  background: actif
                    ? "rgba(255,255,255,0.25)"
                    : "var(--color-surface)",
                  padding: "0 6px",
                  borderRadius: "var(--radius-full)",
                  fontSize: 11,
                  lineHeight: "18px",
                }}
              >
                {compteurs[item.id] ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      {evenementsFiltres.length === 0 ? (
        <p
          style={{
            textAlign: "center",
            color: "var(--color-text-muted)",
            fontSize: "var(--text-base)",
            padding: "var(--spacing-6) 0",
          }}
        >
          Aucun événement de ce type pour ce patient.
        </p>
      ) : (
        <div
          style={{
            position: "relative",
          }}
        >
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              left: 19,
              top: 8,
              bottom: 8,
              width: 2,
              borderRadius: 2,
              background: "var(--color-border-subtle)",
            }}
          />
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "var(--spacing-4)",
            }}
          >
            {evenementsFiltres.map((evenement) => {
              const temps = horodatageValeur(evenement.horodatage);
              const annee = temps ? new Date(temps).getFullYear() : null;
              const separateur =
                annee !== null && annee !== anneePrecedente;
              anneePrecedente = annee;
              return (
                <div
                  key={evenement.id}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "var(--spacing-4)",
                  }}
                >
                  {separateur && (
                    <div
                      style={{
                        paddingLeft: 52,
                        display: "flex",
                        alignItems: "center",
                        gap: "var(--spacing-3)",
                      }}
                    >
                      <span
                        style={{
                          fontFamily: "var(--font-mono)",
                          fontWeight: 800,
                          fontSize: "var(--text-base)",
                          color: "var(--color-primary)",
                        }}
                      >
                        {annee}
                      </span>
                      <span
                        style={{
                          flex: 1,
                          height: 1,
                          background: "var(--color-border-subtle)",
                        }}
                      />
                    </div>
                  )}
                  <EvenementTimeline evenement={evenement} />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
