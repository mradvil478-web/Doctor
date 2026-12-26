import { CircleCheck, Lock, PenLine } from "lucide-react";
import { borderStyle } from "../consultationUtils.js";

// Pas de badge « Brouillon » : la visite est déjà structurée par ses
// onglets Consultation / Ordonnance. Le badge n'apparaît qu'après un
// enregistrement (« Enregistrée ») ou une finalisation (« Finalisée »).
// Un seul bouton d'action : Finaliser, qui enregistre puis finalise
// l'onglet courant (pas de bouton « Enregistrer » séparé).
const LIBELLE_FINAL = {
  consultation: "Finalisée",
  ordonnance: "Finalisée",
};

const LIBELLE_ENREGISTRE = {
  consultation: "Enregistrée",
  ordonnance: "Enregistrée",
};

export const FinalisationBar = ({
  tabId,
  status,
  onFinalize,
  isMobile,
  extraLeft,
  finalizeLabel,
  finalizeIcon,
  statusBadge,
  finalizing = false,
  saved = false,
}) => {
  const estFinal = status === "final";
  const statusBadge2 =
    statusBadge ??
    (estFinal
      ? {
          label: LIBELLE_FINAL[tabId] ?? "Finalisé",
          color: "#15803d",
          bg: "#f0fdf4",
          border: "#bbf7d0",
        }
      : saved
        ? {
            label: LIBELLE_ENREGISTRE[tabId] ?? "Enregistré",
            color: "var(--color-primary)",
            bg: "var(--color-primary-light)",
            border: "var(--color-primary-mid)",
          }
        : null);
  return (
    <div
      data-testid="tab-footer"
      style={{
        display: "flex",
        alignItems: "center",
        gap: "var(--spacing-2)",
        padding: isMobile
          ? "var(--spacing-3)"
          : "var(--spacing-3) var(--spacing-5)",
        borderTop: "1px solid var(--color-border-subtle)",
        flexShrink: 0,
        background: "var(--color-white)",
        flexWrap: "wrap",
      }}
    >
      {statusBadge2 && (
        <span
          title={
            estFinal
              ? "Document finalisé et verrouillé"
              : "Enregistré, pas encore finalisé"
          }
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
            padding: "3px 9px",
            borderRadius: "var(--radius-full)",
            fontSize: "var(--text-xs)",
            fontWeight: 700,
            letterSpacing: "0.01em",
            whiteSpace: "nowrap",
            background: statusBadge2.bg,
            color: statusBadge2.color,
            ...borderStyle(statusBadge2.border),
            flexShrink: 0,
          }}
        >
          {estFinal ? <Lock size={10} /> : <PenLine size={10} />}
          {statusBadge2.label}
        </span>
      )}
      {extraLeft}
      <span
        style={{
          flex: 1,
        }}
      />
      {!estFinal && (
        <button
          type="button"
          onClick={onFinalize}
          disabled={finalizing}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "var(--spacing-2)",
            height: "var(--btn-h-md)",
            padding: "0 var(--spacing-4)",
            borderRadius: "var(--radius-md)",
            border: "none",
            background: finalizing
              ? "var(--color-border)"
              : "var(--color-primary)",
            color: "var(--color-white)",
            fontFamily: "inherit",
            fontWeight: 700,
            fontSize: "var(--text-base)",
            cursor: finalizing ? "not-allowed" : "pointer",
            opacity: finalizing ? 0.7 : 1,
          }}
        >
          {finalizeIcon ?? <CircleCheck size={14} />}
          {finalizing ? "Enregistrement…" : (finalizeLabel ?? "Finaliser")}
        </button>
      )}
    </div>
  );
};
