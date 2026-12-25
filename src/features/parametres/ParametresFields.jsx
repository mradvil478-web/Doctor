import { getParametreInputStyle } from "./parametresUtils.js";

export const ParametreSection = ({
  title,
  description,
  icon,
  action,
  children,
  isMobile,
}) => (
  <section
    style={{
      background: "var(--color-white)",
      border: "1px solid var(--color-border-subtle)",
      borderRadius: "var(--radius-xl)",
      boxShadow: "var(--shadow-xs)",
      padding: isMobile ? "var(--spacing-3)" : "var(--spacing-4)",
      marginBottom: "var(--spacing-3)",
    }}
  >
    <header
      style={{
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "space-between",
        gap: "var(--spacing-3)",
        marginBottom: "var(--spacing-3)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          gap: "var(--spacing-2)",
          minWidth: 0,
        }}
      >
        <span
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 30,
            height: 30,
            borderRadius: "var(--radius-md)",
            background: "var(--color-primary-light)",
            color: "var(--color-primary)",
            flexShrink: 0,
          }}
          aria-hidden="true"
        >
          {icon}
        </span>
        <div
          style={{
            minWidth: 0,
          }}
        >
          <h2
            style={{
              margin: 0,
              fontSize: "var(--text-md)",
              fontWeight: 700,
              color: "var(--color-text)",
              lineHeight: "var(--leading-tight)",
            }}
          >
            {title}
          </h2>
          {description && (
            <p
              style={{
                margin: "2px 0 0",
                fontSize: "var(--text-sm)",
                color: "var(--color-text-muted)",
                lineHeight: "var(--leading-snug)",
              }}
            >
              {description}
            </p>
          )}
        </div>
      </div>
      {action}
    </header>
    {children}
  </section>
);

export const ParametreField = ({
  label,
  htmlFor,
  hint,
  error,
  required,
  children,
  style,
}) => (
  <div
    style={{
      display: "flex",
      flexDirection: "column",
      gap: "var(--spacing-1)",
      minWidth: 0,
      ...style,
    }}
  >
    <label
      htmlFor={htmlFor}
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
          aria-hidden="true"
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
        role="alert"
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

export const TextInput = ({
  id,
  value,
  onChange,
  type = "text",
  placeholder,
  disabled,
  hasError,
  icon,
}) => (
  <div
    style={{
      position: "relative",
      display: "flex",
      alignItems: "center",
    }}
  >
    {icon && (
      <span
        style={{
          position: "absolute",
          left: 10,
          display: "flex",
          color: "var(--color-text-faint)",
          pointerEvents: "none",
        }}
        aria-hidden="true"
      >
        {icon}
      </span>
    )}
    <input
      id={id}
      type={type}
      value={value}
      disabled={disabled}
      placeholder={placeholder}
      onChange={(event) => onChange(event.target.value)}
      style={{
        ...getParametreInputStyle(hasError, disabled),
        paddingLeft: icon ? 32 : "var(--spacing-3)",
      }}
    />
  </div>
);

export const TextArea = ({
  id,
  value,
  onChange,
  rows = 3,
  placeholder,
  disabled,
  hasError,
}) => (
  <textarea
    id={id}
    value={value}
    rows={rows}
    disabled={disabled}
    placeholder={placeholder}
    onChange={(event) => onChange(event.target.value)}
    style={{
      ...getParametreInputStyle(hasError, disabled),
      resize: "vertical",
      lineHeight: "var(--leading-normal)",
      minHeight: 72,
    }}
  />
);

export const NumberInput = ({
  id,
  value,
  onChange,
  min,
  max,
  step = 1,
  suffix,
  disabled,
  hasError,
}) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      gap: "var(--spacing-2)",
    }}
  >
    <input
      id={id}
      type="number"
      value={Number.isFinite(value) ? value : ""}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      onChange={(event) => {
        const saisie =
          event.target.value === "" ? 0 : Number(event.target.value);
        onChange(Number.isFinite(saisie) ? saisie : 0);
      }}
      style={{
        ...getParametreInputStyle(hasError, disabled),
        width: 110,
        fontFamily: "var(--font-mono)",
      }}
    />
    {suffix && (
      <span
        style={{
          fontSize: "var(--text-sm)",
          color: "var(--color-text-muted)",
        }}
      >
        {suffix}
      </span>
    )}
  </div>
);

export const FieldGrid = ({ isMobile, children }) => (
  <div
    style={{
      display: "grid",
      gridTemplateColumns: isMobile ? "1fr" : "repeat(2, minmax(0, 1fr))",
      gap: "var(--spacing-3)",
    }}
  >
    {children}
  </div>
);
