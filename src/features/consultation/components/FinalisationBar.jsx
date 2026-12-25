import { CircleCheck, Lock, PenLine, Save } from "lucide-react";
import { borderStyle } from "../consultationUtils.js";

const LIBELLES_STATUT_ONGLET = {
  consultation: {
    draft: "Brouillon",
    final: "Finalisée",
  },
  ordonnance: {
    draft: "Brouillon",
    final: "Finalisée",
  },
};

const LIBELLES_ENREGISTRE = {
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
  onSave,
  saveLabel,
  saving = false,
  saved = false,
}) => {
  const estFinal = status === "final";
  const item = LIBELLES_STATUT_ONGLET[tabId] ?? {
    draft: "Non finalisé",
    final: "Finalisé",
  };
  const item2 = LIBELLES_ENREGISTRE[tabId] ?? "Enregistré";
  const statusBadge2 =
    statusBadge ??
    (estFinal
      ? {
          label: item.final,
          color: "#15803d",
          bg: "#f0fdf4",
          border: "#bbf7d0",
        }
      : saved
        ? {
            label: item2,
            color: "var(--color-primary)",
            bg: "var(--color-primary-light)",
            border: "var(--color-primary-mid)",
          }
        : {
            label: item.draft,
            color: "#a16207",
            bg: "#fefce8",
            border: "#fde68a",
          });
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
      <span
        title={
          estFinal
            ? "Document finalisé et verrouillé"
            : saved
              ? "Enregistré, pas encore finalisé"
              : "Pas encore enregistré"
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
      {extraLeft}
      <span
        style={{
          flex: 1,
        }}
      />
      {!estFinal && onSave && (
        <button
          type="button"
          onClick={onSave}
          disabled={saving || finalizing}
          title="Enregistrer le contenu de cet onglet sans finaliser ni imprimer"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "var(--spacing-2)",
            height: "var(--btn-h-md)",
            padding: "0 var(--spacing-4)",
            borderRadius: "var(--radius-md)",
            border: "1px solid var(--color-border-strong)",
            background: "var(--color-white)",
            color: "var(--color-text)",
            fontFamily: "inherit",
            fontWeight: 700,
            fontSize: "var(--text-base)",
            cursor: saving || finalizing ? "not-allowed" : "pointer",
            opacity: saving || finalizing ? 0.6 : 1,
          }}
        >
          <Save size={14} />
          {saving ? "Enregistrement…" : (saveLabel ?? "Enregistrer")}
        </button>
      )}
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
