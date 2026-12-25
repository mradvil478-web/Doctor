import { borderStyle } from "../consultationUtils.js";
import {
  COULEURS_GROUPE_SANGUIN,
  STATUTS_PATIENT,
} from "../../../utils/patientDisplay.js";

export const Badge = ({ color, bg, border, icon, children }) => (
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
      ...borderStyle(border),
      whiteSpace: "nowrap",
      lineHeight: 1.5,
    }}
  >
    {icon}
    {children}
  </span>
);

export const StatutBadge = ({ statut }) => {
  // « Actif » est l'état par défaut : badge masqué. Seuls les statuts
  // informatifs (ex. Archivé) s'affichent.
  if (String(statut ?? "").toLowerCase() === "actif") {
    return null;
  }
  const item = STATUTS_PATIENT[statut];
  return item ? (
    <Badge color={item.color} bg={item.bg} border={item.border}>
      {item.label}
    </Badge>
  ) : (
    <span>{statut}</span>
  );
};

export const GroupeSanguinBadge = ({ groupe, rhesus }) => {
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
        ...borderStyle(item.border),
      }}
    >
      {groupe}
      {rhesus}
    </span>
  );
};

export const ChampLabel = ({ children }) => (
  <label
    style={{
      display: "block",
      fontSize: "var(--text-sm)",
      fontWeight: 700,
      color: "var(--color-text-secondary)",
      marginBottom: "var(--spacing-1)",
    }}
  >
    {children}
  </label>
);
