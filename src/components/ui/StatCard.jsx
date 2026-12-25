import { Tooltip } from "./Tooltip.jsx";

export const StatCard = ({
  label,
  value,
  sub,
  color = "var(--color-text)",
  icon,
  warn,
  muted,
  compact,
  tooltip,
}) => {
  const tooltip2 = tooltip ?? (compact && sub ? sub : undefined);
  const contenu = (
    <div
      style={{
        padding: compact ? "10px 12px" : "12px 14px",
        borderRadius: "var(--radius-lg)",
        display: "flex",
        flexDirection: compact ? "row" : "column",
        alignItems: compact ? "center" : undefined,
        gap: compact ? 10 : 3,
        border: `1px solid ${warn ? "var(--color-warn)" : "var(--color-border)"}`,
        background: warn ? "var(--color-warn-bg)" : "var(--color-white)",
        opacity: muted ? 0.75 : 1,
        minWidth: 0,
        cursor: tooltip2 ? "default" : undefined,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          flexShrink: compact ? 0 : undefined,
        }}
      >
        <span
          style={{
            color,
            opacity: 0.7,
            flexShrink: 0,
          }}
        >
          {icon}
        </span>
        {!compact && (
          <span
            style={{
              fontSize: "var(--text-xs)",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              color: "var(--color-text-muted)",
            }}
          >
            {label}
          </span>
        )}
      </div>
      <div
        style={{
          minWidth: 0,
        }}
      >
        <div
          style={{
            fontSize: compact ? 19 : 24,
            fontWeight: 800,
            color,
            lineHeight: 1,
            fontFamily: "var(--font-heading)",
            letterSpacing: "var(--tracking-tight)",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {value}
        </div>
        {!compact && sub && (
          <div
            style={{
              fontSize: "var(--text-xs)",
              color: "var(--color-text-faint)",
              marginTop: 2,
            }}
          >
            {sub}
          </div>
        )}
        {compact && (
          <div
            style={{
              fontSize: "var(--text-xs)",
              color: "var(--color-text-muted)",
              fontWeight: 600,
              marginTop: 1,
            }}
          >
            {label}
          </div>
        )}
      </div>
    </div>
  );
  return tooltip2 ? (
    <Tooltip
      content={tooltip2}
      placement="top"
      delay={400}
      maxWidth={260}
      style={{
        display: "block",
        width: "100%",
      }}
    >
      {contenu}
    </Tooltip>
  ) : (
    contenu
  );
};
