export const SectionCard = ({
  title,
  hint,
  action,
  children,
  gap = "var(--spacing-4)",
  bodyStyle,
}) => (
  <section
    style={{
      display: "flex",
      flexDirection: "column",
      minWidth: 0,
      border: "1px solid var(--color-border-subtle)",
      borderRadius: "var(--radius-lg)",
      background: "var(--color-white)",
    }}
  >
    <header
      style={{
        display: "flex",
        alignItems: "center",
        gap: "var(--spacing-2)",
        padding: "9px var(--spacing-4)",
        borderBottom: "1px solid var(--color-border-subtle)",
        background: "var(--color-surface)",
        minHeight: 38,
        boxSizing: "border-box",
        borderRadius: "var(--radius-lg) var(--radius-lg) 0 0",
      }}
    >
      <h3
        style={{
          margin: 0,
          fontSize: 11,
          fontWeight: 800,
          letterSpacing: "var(--tracking-caps)",
          textTransform: "uppercase",
          color: "var(--color-text-secondary)",
        }}
      >
        {title}
      </h3>
      {hint && (
        <span
          style={{
            fontSize: 11,
            fontWeight: 600,
            color: "var(--color-text-faint)",
          }}
        >
          {"· "}
          {hint}
        </span>
      )}
      <span
        style={{
          flex: 1,
        }}
      />
      {action}
    </header>
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap,
        padding: "var(--spacing-4)",
        minWidth: 0,
        ...bodyStyle,
      }}
    >
      {children}
    </div>
  </section>
);
