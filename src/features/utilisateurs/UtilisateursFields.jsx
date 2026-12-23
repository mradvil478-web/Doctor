import { useState } from "react";
import {
  ChevronRight,
  CircleCheck,
  CircleX,
  Lock,
  RefreshCw,
  Stethoscope,
  TriangleAlert,
  User,
} from "lucide-react";
import { LIBELLES_ROLE, STATUTS_UTILISATEUR } from "./utilisateursUtils.js";

export const UtilisateurStatutBadge = ({ statut }) => {
  const item = STATUTS_UTILISATEUR[statut];
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 3,
        padding: "2px 8px",
        borderRadius: "var(--radius-full)",
        fontSize: "var(--text-xs)",
        fontWeight: 700,
        color: item.color,
        background: item.bg,
        whiteSpace: "nowrap",
      }}
    >
      {statut === "actif" && <CircleCheck size={9} />}
      {statut === "inactif" && <CircleX size={9} />}
      {statut === "bloque" && <Lock size={9} />}
      {item.label}
    </span>
  );
};

export const RoleBadge = ({ role, estProprietaire }) => (
  <span
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 3,
      padding: "2px 8px",
      borderRadius: "var(--radius-full)",
      fontSize: "var(--text-xs)",
      fontWeight: 700,
      color:
        role === "medecin"
          ? "var(--color-primary)"
          : "var(--color-text-secondary)",
      background:
        role === "medecin"
          ? "var(--color-primary-light)"
          : "var(--color-surface)",
      border: `1px solid ${role === "medecin" ? "var(--color-primary-xl)" : "var(--color-border)"}`,
      whiteSpace: "nowrap",
    }}
  >
    {role === "medecin" ? <Stethoscope size={9} /> : <User size={9} />}
    {estProprietaire ? "Propriétaire" : LIBELLES_ROLE[role]}
  </span>
);

export const ErrorAlert = ({ message, onRetry }) => (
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
    {onRetry && (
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
    )}
  </div>
);

export const InfoRow = ({ label, value, icon }) => (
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

export const FormField = ({ label, required, error, hint, children }) => (
  <div
    style={{
      display: "flex",
      flexDirection: "column",
      gap: "var(--spacing-1)",
    }}
  >
    <label
      style={{
        fontSize: "var(--text-base)",
        fontWeight: 600,
        color: error ? "var(--color-danger)" : "var(--color-text-secondary)",
        display: "flex",
        alignItems: "center",
        gap: 4,
      }}
    >
      {label}
      {required && (
        <span
          style={{
            color: "var(--color-danger)",
            fontWeight: 800,
          }}
        >
          *
        </span>
      )}
    </label>
    {children}
    {hint && !error && (
      <span
        style={{
          fontSize: "var(--text-xs)",
          color: "var(--color-text-faint)",
        }}
      >
        {hint}
      </span>
    )}
    {error && (
      <span
        style={{
          fontSize: "var(--text-xs)",
          color: "var(--color-danger)",
          fontWeight: 600,
        }}
      >
        {error}
      </span>
    )}
  </div>
);

export const getUserInputStyle = (valeur = false, desactive = false) => ({
  width: "100%",
  padding: "10px var(--spacing-3)",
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

export function ActionTile({
  color,
  bg,
  border,
  icon,
  label,
  sublabel,
  onClick,
  disabled = false,
}) {
  const [survol, setSurvol] = useState(false);
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      onMouseEnter={() => setSurvol(true)}
      onMouseLeave={() => setSurvol(false)}
      style={{
        display: "flex",
        alignItems: "center",
        gap: "var(--spacing-3)",
        padding: "var(--spacing-3) var(--spacing-4)",
        borderRadius: "var(--radius-lg)",
        width: "100%",
        textAlign: "left",
        border: `1.5px solid ${survol && !disabled ? border : "var(--color-border-subtle)"}`,
        background: survol && !disabled ? bg : "var(--color-white)",
        color,
        fontSize: "var(--text-base)",
        fontWeight: 600,
        cursor: disabled ? "not-allowed" : "pointer",
        fontFamily: "inherit",
        opacity: disabled ? 0.5 : 1,
        minHeight: 52,
        transition: "all var(--duration-fast) var(--ease-ui)",
      }}
    >
      <div
        style={{
          width: 36,
          height: 36,
          borderRadius: "var(--radius-md)",
          background: bg,
          border: `1px solid ${border}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          transition: "transform var(--duration-fast) var(--ease-ui)",
          transform: survol && !disabled ? "scale(1.05)" : "scale(1)",
        }}
      >
        {icon}
      </div>
      <div
        style={{
          flex: 1,
          minWidth: 0,
        }}
      >
        <div
          style={{
            fontWeight: 700,
            lineHeight: "var(--leading-tight)",
          }}
        >
          {label}
        </div>
        {sublabel && (
          <div
            style={{
              fontSize: "var(--text-xs)",
              fontWeight: 500,
              color: "var(--color-text-muted)",
              marginTop: 2,
              lineHeight: "var(--leading-snug)",
            }}
          >
            {sublabel}
          </div>
        )}
      </div>
      <ChevronRight
        size={14}
        style={{
          color: "var(--color-text-faint)",
          flexShrink: 0,
          opacity: survol && !disabled ? 1 : 0.4,
          transform: survol && !disabled ? "translateX(2px)" : "translateX(0)",
          transition: "all var(--duration-fast) var(--ease-ui)",
        }}
      />
    </button>
  );
}

export const SectionDivider = ({ label }) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      gap: "var(--spacing-2)",
      padding: "var(--spacing-1) 0",
    }}
  >
    <div
      style={{
        flex: 1,
        height: 1,
        background: "var(--color-border-subtle)",
      }}
    />
    {label && (
      <span
        style={{
          fontSize: "var(--text-xs)",
          fontWeight: 700,
          color: "var(--color-text-faint)",
          textTransform: "uppercase",
          letterSpacing: "0.08em",
          flexShrink: 0,
        }}
      >
        {label}
      </span>
    )}
    <div
      style={{
        flex: 1,
        height: 1,
        background: "var(--color-border-subtle)",
      }}
    />
  </div>
);
