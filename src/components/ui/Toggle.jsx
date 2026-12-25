const TOGGLE_SIZES = {
  sm: {
    trackW: 32,
    trackH: 18,
    thumbSz: 12,
    thumbOff: 3,
  },
  md: {
    trackW: 42,
    trackH: 24,
    thumbSz: 16,
    thumbOff: 4,
  },
  lg: {
    trackW: 52,
    trackH: 30,
    thumbSz: 22,
    thumbOff: 4,
  },
};

const TOGGLE_STYLE_ID = "ui-toggle-v1-styles";

function injectToggleStyles() {
  if (
    typeof document === "undefined" ||
    document.getElementById(TOGGLE_STYLE_ID)
  ) {
    return;
  }
  const element = document.createElement("style");
  element.id = TOGGLE_STYLE_ID;
  element.textContent = `
    .ui-toggle-track {
      display:        inline-flex;
      align-items:    center;
      border-radius:  9999px;
      cursor:         pointer;
      flex-shrink:    0;
      outline:        none !important;
      box-shadow:     none !important;
      border:         none;
      padding:        0;
      background:     var(--color-border-strong);
      transition:     background var(--duration-normal) var(--ease-ui);
      position:       relative;
    }
    .ui-toggle-track:focus {
      outline: none !important;
      box-shadow: none !important;
    }
    .ui-toggle-track[aria-checked="true"] {
      background: var(--color-primary);
    }
    .ui-toggle-track:disabled,
    .ui-toggle-track[data-disabled="true"] {
      opacity: 0.5;
      cursor:  not-allowed;
    }
    .ui-toggle-thumb {
      border-radius:  9999px;
      background:     var(--color-white);
      box-shadow:     var(--shadow-toggle-thumb);
      position:       absolute;
      top:            50%;
      transform:      translateY(-50%);
      transition:     left var(--duration-normal) var(--ease-spring);
      pointer-events: none;
    }
  `;
  document.head.appendChild(element);
}

injectToggleStyles();

export const Toggle = ({
  checked,
  onChange,
  disabled = false,
  size = "md",
  label,
  hint,
  ariaLabel,
  style,
}) => {
  const item = TOGGLE_SIZES[size];
  const thumbOff = checked
    ? item.trackW - item.thumbSz - item.thumbOff
    : item.thumbOff;
  const handleClick = () => {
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
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      aria-disabled={disabled}
      data-disabled={disabled}
      disabled={disabled}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className="ui-toggle-track"
      style={{
        width: item.trackW,
        height: item.trackH,
      }}
    >
      <span
        className="ui-toggle-thumb"
        style={{
          width: item.thumbSz,
          height: item.thumbSz,
          left: thumbOff,
        }}
      />
    </button>
  );
  return !label && !hint ? (
    <div style={style}>{contenu}</div>
  ) : (
    <div
      style={{
        display: "flex",
        alignItems: hint ? "flex-start" : "center",
        gap: "var(--spacing-3)",
        cursor: disabled ? "not-allowed" : "pointer",
        ...style,
      }}
      onClick={disabled ? undefined : handleClick}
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
                  : checked
                    ? "var(--color-text)"
                    : "var(--color-text-secondary)",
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
