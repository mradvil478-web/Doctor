import { Minus, Square, SquareCheckBig } from "lucide-react";

const CHECKBOX_SIZES = {
  sm: 14,
  md: 16,
  lg: 20,
};

export const Checkbox = ({
  checked,
  onChange,
  indeterminate = false,
  disabled = false,
  size = "md",
  label,
  hint,
  ariaLabel,
  style,
}) => {
  const item = CHECKBOX_SIZES[size];
  const indeterminate2 = indeterminate || checked;
  const basculer = () => {
    if (!disabled) {
      onChange(!checked);
    }
  };
  const handleKeyDown = (event) => {
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      if (!disabled) {
        onChange(!checked);
      }
    }
  };
  const contenu = (
    <button
      type="button"
      role="checkbox"
      aria-checked={indeterminate ? "mixed" : checked}
      aria-label={ariaLabel}
      aria-disabled={disabled}
      disabled={disabled}
      onClick={(event) => {
        event.stopPropagation();
        basculer();
      }}
      onKeyDown={handleKeyDown}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: item + 4,
        height: item + 4,
        padding: 0,
        border: "none",
        background: "transparent",
        borderRadius: "var(--radius-sm)",
        outline: "none",
        boxShadow: "none",
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.5 : 1,
        color: indeterminate2
          ? "var(--color-primary)"
          : "var(--color-text-muted)",
        transition: "color var(--duration-fast) var(--ease-ui)",
        flexShrink: 0,
      }}
    >
      {indeterminate ? (
        <Minus size={item} />
      ) : checked ? (
        <SquareCheckBig size={item} />
      ) : (
        <Square size={item} />
      )}
    </button>
  );
  return !label && !hint ? (
    <div style={style}>{contenu}</div>
  ) : (
    <div
      style={{
        display: "flex",
        alignItems: hint ? "flex-start" : "center",
        gap: "var(--spacing-2)",
        cursor: disabled ? "not-allowed" : "pointer",
        ...style,
      }}
      onClick={disabled ? undefined : basculer}
    >
      {contenu}
      {(label || hint) && (
        <div
          style={{
            minWidth: 0,
          }}
        >
          {label && (
            <div
              style={{
                fontSize: size === "sm" ? "var(--text-sm)" : "var(--text-base)",
                fontWeight: 600,
                color: disabled
                  ? "var(--color-text-muted)"
                  : "var(--color-text)",
                lineHeight: "var(--leading-tight)",
                userSelect: "none",
              }}
            >
              {label}
            </div>
          )}
          {hint && (
            <div
              style={{
                fontSize: "var(--text-xs)",
                color: "var(--color-text-muted)",
                marginTop: 2,
                lineHeight: "var(--leading-snug)",
                userSelect: "none",
              }}
            >
              {hint}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
