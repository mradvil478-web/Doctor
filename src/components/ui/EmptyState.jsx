export const EmptyState = ({ icon, title, body, action, size = "md" }) => {
  const estSm = size === "sm";
  const objet = {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: estSm ? "var(--spacing-2)" : "var(--spacing-3)",
    textAlign: "center",
    color: "var(--color-text-muted)",
    padding: estSm
      ? "var(--spacing-6) var(--spacing-4)"
      : "var(--spacing-10) var(--spacing-6)",
  };
  const objet2 = {
    width: estSm ? 40 : 52,
    height: estSm ? 40 : 52,
    borderRadius: "var(--radius-2xl)",
    background: "var(--color-surface)",
    border: "1px solid var(--color-border)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "var(--color-text-faint)",
    flexShrink: 0,
  };
  const objet3 = {
    fontSize: "var(--text-lg)",
    fontWeight: 800,
    fontFamily: "var(--font-heading)",
    letterSpacing: "var(--tracking-tight)",
    color: "var(--color-text)",
    margin: 0,
  };
  const objet4 = {
    fontSize: "var(--text-base)",
    lineHeight: "var(--leading-relaxed)",
    maxWidth: 280,
    margin: 0,
  };
  const objet5 = {
    display: "inline-flex",
    alignItems: "center",
    gap: "var(--spacing-1)",
    marginTop: "var(--spacing-1)",
    height: "var(--btn-h-md)",
    padding: "0 var(--spacing-4)",
    borderRadius: "var(--radius-md)",
    border: "none",
    background: "var(--color-primary)",
    color: "var(--color-white)",
    fontSize: "var(--text-base)",
    fontWeight: 600,
    fontFamily: "inherit",
    cursor: "pointer",
    transition: "opacity var(--duration-fast) var(--ease-ui)",
  };
  return (
    <div style={objet}>
      <div style={objet2} aria-hidden="true">
        {icon}
      </div>
      <p style={objet3}>{title}</p>
      {body && <p style={objet4}>{body}</p>}
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          style={objet5}
          onMouseEnter={(event) => {
            event.currentTarget.style.opacity = "0.9";
          }}
          onMouseLeave={(event) => {
            event.currentTarget.style.opacity = "1";
          }}
        >
          {action.icon}
          {action.label}
        </button>
      )}
    </div>
  );
};
