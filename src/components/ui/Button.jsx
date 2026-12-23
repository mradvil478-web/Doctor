import { LoaderCircle } from "lucide-react";

const BUTTON_SIZES = {
  sm: {
    height: "var(--btn-h-sm)",
    fontSize: "var(--text-sm)",
    padX: "var(--spacing-3)",
    iconSize: 12,
    gap: "var(--spacing-1)",
  },
  md: {
    height: "var(--btn-h-md)",
    fontSize: "var(--text-base)",
    padX: "var(--spacing-4)",
    iconSize: 14,
    gap: "var(--spacing-1)",
  },
  lg: {
    height: "var(--btn-h-lg)",
    fontSize: "var(--text-md)",
    padX: "var(--spacing-5)",
    iconSize: 16,
    gap: "var(--spacing-2)",
  },
};

const BUTTON_VARIANTS = {
  primary: "ui-btn--primary",
  secondary: "ui-btn--secondary",
  danger: "ui-btn--danger",
  ghost: "ui-btn--ghost",
};

export const Button = ({
  variant = "primary",
  size = "md",
  loading = false,
  loadingLabel,
  icon,
  iconPosition = "left",
  fullWidth = false,
  disabled = false,
  children,
  style,
  className,
  type = "button",
  ...reste
}) => {
  const item = BUTTON_SIZES[size];
  const disabled2 = disabled || loading;
  const objet = {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: item.gap,
    height: item.height,
    padding: `0 ${item.padX}`,
    fontFamily: "inherit",
    fontSize: item.fontSize,
    cursor: disabled2 ? "not-allowed" : "pointer",
    whiteSpace: "nowrap",
    flexShrink: 0,
    width: fullWidth ? "100%" : undefined,
    opacity: disabled2 ? 0.6 : 1,
    transition: "opacity var(--duration-fast) var(--ease-ui)",
    ...style,
  };
  return (
    <button
      type={type}
      disabled={disabled2}
      className={`ui-btn ${BUTTON_VARIANTS[variant]}${className ? ` ${className}` : ""}`}
      {...reste}
      style={objet}
    >
      {loading ? (
        <>
          <LoaderCircle size={item.iconSize} className="u-spin" />
          {loadingLabel ?? children}
        </>
      ) : (
        <>
          {icon && iconPosition === "left" && icon}
          {children}
          {icon && iconPosition === "right" && icon}
        </>
      )}
    </button>
  );
};
