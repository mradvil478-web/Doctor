import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import {
  Check,
  ChevronDown,
  CircleAlert,
  Search,
  X,
} from "lucide-react";
import { Z_INDEX } from "./zIndex.js";

const SELECT_SEARCH_THRESHOLD = 8;

function useSelectOutsideClick(valeur, ouvert, onClose) {
  useEffect(() => {
    if (!ouvert) {
      return;
    }
    const onMousedown = (event) => {
      const target = event.target;
      for (const item of valeur) {
        if (item.current?.contains(target)) {
          return;
        }
      }
      onClose();
    };
    document.addEventListener("mousedown", onMousedown, true);
    return () => document.removeEventListener("mousedown", onMousedown, true);
  }, [valeur, ouvert, onClose]);
}

const SELECT_STYLE_ID = "ui-dropselect-v1-styles";

function injectSelectStyles() {
  if (
    typeof document === "undefined" ||
    document.getElementById(SELECT_STYLE_ID)
  ) {
    return;
  }
  const element = document.createElement("style");
  element.id = SELECT_STYLE_ID;
  element.textContent = `
    .ds-trigger {
      width: 100%;
      display: flex;
      align-items: center;
      border-radius: var(--radius-md);
      border: 1.5px solid var(--color-field-border);
      background: var(--color-white);
      font-family: inherit;
      cursor: pointer;
      text-align: left;
      transition:
        background var(--duration-fast) var(--ease-ui),
        border-color var(--duration-fast) var(--ease-ui);
    }
    .ds-trigger:hover:not(:disabled):not([data-error="true"]) {
      border-color: var(--color-text-muted);
    }
    .ds-trigger:focus-visible {
      outline: 2px solid var(--color-primary);
      outline-offset: 1px;
    }
    .ds-trigger:disabled {
      background: var(--color-surface);
      opacity: 0.6;
      cursor: not-allowed;
    }
    .ds-trigger[data-error="true"] {
      border-color: var(--color-danger) !important;
    }
    .ds-trigger[data-error="true"]:focus {
      border-color: var(--color-danger) !important;
    }
  `;
  document.head.appendChild(element);
}

injectSelectStyles();

export const Select = ({
  value,
  onChange,
  options,
  placeholder = "Sélectionner…",
  disabled = false,
  hasError = false,
  isMobile = false,
  icon,
  id,
  compact = false,
  ariaLabel,
  label,
  error,
  required = false,
  style,
}) => {
  const autoId = useId();
  const triggerId = id ?? `select-${autoId}`;
  const labelId = `${triggerId}-label`;
  const errorId = `${triggerId}-error`;
  const [ariaExpanded, setAriaExpanded] = useState(false);
  const [indexActif, setIndexActif] = useState(-1);
  const [recherche, setRecherche] = useState("");
  const boutonRef = useRef(null);
  const conteneurRef = useRef(null);
  const inputRef = useRef(null);
  const valeurRef = useRef([]);
  const aOptions = options.length > SELECT_SEARCH_THRESHOLD;
  const hasError2 = hasError || !!error;
  const optionsFiltrees = useMemo(() => {
    if (!recherche.trim()) {
      return options;
    }
    const recherche2 = recherche.toLowerCase();
    return options.filter((option) => {
      return (
        option.label.toLowerCase().includes(recherche2) ||
        option.sublabel?.toLowerCase().includes(recherche2) ||
        option.value.toLowerCase().includes(recherche2)
      );
    });
  }, [options, recherche]);
  const option = options.find((option) => option.value === value);
  const index = optionsFiltrees.findIndex(
    (optionsFiltree) => optionsFiltree.value === value,
  );
  const [position, setPosition] = useState({
    top: 0,
    left: 0,
    width: 0,
    direction: "down",
  });
  const calculerPosition = useCallback(() => {
    if (!boutonRef.current) {
      return;
    }
    const rect = boutonRef.current.getBoundingClientRect();
    const calcul = window.innerHeight - rect.bottom;
    const top2 = rect.top;
    const hauteurEstimee = Math.min(
      optionsFiltrees.length * 36 + (aOptions ? 44 : 8) + 8,
      280,
    );
    const condition = calcul < hauteurEstimee && top2 > calcul;
    setPosition({
      top: condition ? rect.top - hauteurEstimee - 4 : rect.bottom + 4,
      left: rect.left,
      width: rect.width,
      direction: condition ? "up" : "down",
    });
  }, [optionsFiltrees.length, aOptions]);
  const ouvrir = useCallback(() => {
    if (!disabled) {
      calculerPosition();
      setAriaExpanded(true);
      setRecherche("");
      setIndexActif(index >= 0 ? index : 0);
      requestAnimationFrame(() => {
        if (aOptions) {
          inputRef.current?.focus();
        }
      });
    }
  }, [disabled, calculerPosition, index, aOptions]);
  const handleClose = useCallback(() => {
    setAriaExpanded(false);
    setRecherche("");
    boutonRef.current?.focus();
  }, []);
  const choisir = useCallback(
    (valeur) => {
      if (!valeur.disabled) {
        onChange(valeur.value);
        handleClose();
      }
    },
    [onChange, handleClose],
  );
  useSelectOutsideClick([boutonRef, conteneurRef], ariaExpanded, handleClose);
  useEffect(() => {
    if (!ariaExpanded) {
      return;
    }
    const onScroll = () => calculerPosition();
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onScroll);
    };
  }, [ariaExpanded, calculerPosition]);
  useEffect(() => {
    if (!(!ariaExpanded || indexActif < 0)) {
      valeurRef.current[indexActif]?.scrollIntoView?.({
        block: "nearest",
      });
    }
  }, [indexActif, ariaExpanded]);
  const handleKeyDown = useCallback(
    (event) => {
      if (!ariaExpanded) {
        if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
          event.preventDefault();
          ouvrir();
        }
        return;
      }
      switch (event.key) {
        case "ArrowDown":
          event.preventDefault();
          setIndexActif((prev) => {
            let calcul = prev + 1;
            for (
              ;
              calcul < optionsFiltrees.length &&
              optionsFiltrees[calcul].disabled;
            ) {
              calcul++;
            }
            return calcul < optionsFiltrees.length ? calcul : prev;
          });
          break;
        case "ArrowUp":
          event.preventDefault();
          setIndexActif((prev) => {
            let calcul = prev - 1;
            for (; calcul >= 0 && optionsFiltrees[calcul].disabled;) {
              calcul--;
            }
            return calcul >= 0 ? calcul : prev;
          });
          break;
        case "Home":
          event.preventDefault();
          setIndexActif(0);
          break;
        case "End":
          event.preventDefault();
          setIndexActif(optionsFiltrees.length - 1);
          break;
        case "Enter":
        case " ":
          event.preventDefault();
          if (indexActif >= 0 && indexActif < optionsFiltrees.length) {
            choisir(optionsFiltrees[indexActif]);
          }
          break;
        case "Escape":
          event.preventDefault();
          handleClose();
          break;
        case "Tab":
          handleClose();
          break;
      }
    },
    [ariaExpanded, ouvrir, handleClose, optionsFiltrees, indexActif, choisir],
  );
  const hauteur = compact ? "var(--btn-h-md)" : "var(--field-h)";
  const taillePolice = compact
    ? "var(--text-base)"
    : isMobile
      ? "16px"
      : "var(--text-md)";
  const padding = compact ? "0 var(--spacing-2)" : "0 var(--spacing-3)";
  return (
    <div style={style}>
      {label && (
        <label
          htmlFor={triggerId}
          id={labelId}
          className="field-label"
          style={hasError2 ? { color: "var(--color-danger)" } : undefined}
        >
          {label}
          {required && (
            <span className="field-label__required" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      <button
        ref={boutonRef}
        type="button"
        role="combobox"
        aria-expanded={ariaExpanded}
        aria-haspopup="listbox"
        id={triggerId}
        aria-required={required}
        aria-invalid={hasError2 ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        aria-label={ariaLabel ?? (label ? undefined : placeholder)}
        disabled={disabled}
        data-error={hasError2 ? "true" : undefined}
        className="ds-trigger"
        onClick={() => (ariaExpanded ? handleClose() : ouvrir())}
        onKeyDown={handleKeyDown}
        style={{
          height: hauteur,
          padding,
          gap: "var(--spacing-2)",
          color: option ? "var(--color-text)" : "var(--color-text-faint)",
          fontSize: taillePolice,
          fontWeight: option ? 600 : 400,
        }}
      >
        {icon && (
          <span
            style={{
              color: "var(--color-text-muted)",
              flexShrink: 0,
              display: "flex",
            }}
          >
            {icon}
          </span>
        )}
        <span
          style={{
            flex: 1,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {option ? option.label : placeholder}
        </span>
        <ChevronDown
          size={compact ? 12 : 14}
          style={{
            flexShrink: 0,
            color: "var(--color-text-muted)",
            transform: ariaExpanded ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform var(--duration-fast) var(--ease-ui)",
          }}
        />
      </button>
      {error && (
        <div id={errorId} className="field-error">
          <CircleAlert size={12} style={{ flexShrink: 0, marginTop: 1 }} />
          {error}
        </div>
      )}
      {ariaExpanded &&
        createPortal(
          <div
            ref={conteneurRef}
            role="listbox"
            aria-activedescendant={
              indexActif >= 0
                ? `ds-opt-${optionsFiltrees[indexActif]?.value}`
                : undefined
            }
            style={{
              position: "fixed",
              top: position.top,
              left: position.left,
              width: position.width,
              zIndex: Z_INDEX.popover,
              background: "var(--color-white)",
              border: "1.5px solid var(--color-border)",
              borderRadius: "var(--radius-lg)",
              boxShadow: "var(--shadow-lg)",
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              maxHeight: 280,
              animation: "anim-fade-in 0.12s var(--ease-spring) both",
            }}
          >
            {aOptions && (
              <div
                style={{
                  padding: "var(--spacing-2)",
                  borderBottom: "1px solid var(--color-border-subtle)",
                  flexShrink: 0,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "var(--spacing-2)",
                    padding: "0 var(--spacing-2)",
                    height: 28,
                    borderRadius: "var(--radius-sm)",
                    border: "1px solid var(--color-border)",
                    background: "var(--color-surface)",
                  }}
                >
                  <Search
                    size={11}
                    style={{
                      color: "var(--color-text-muted)",
                      flexShrink: 0,
                    }}
                  />
                  <input
                    ref={inputRef}
                    type="text"
                    value={recherche}
                    onChange={(event) => {
                      setRecherche(event.target.value);
                      setIndexActif(0);
                    }}
                    onKeyDown={handleKeyDown}
                    placeholder="Filtrer…"
                    style={{
                      flex: 1,
                      border: "none",
                      background: "transparent",
                      outline: "none",
                      fontSize: "var(--text-sm)",
                      fontFamily: "inherit",
                      color: "var(--color-text)",
                      minWidth: 0,
                    }}
                  />
                  {recherche && (
                    <button
                      type="button"
                      onClick={() => {
                        setRecherche("");
                        inputRef.current?.focus();
                      }}
                      style={{
                        width: 16,
                        height: 16,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        border: "none",
                        background: "transparent",
                        cursor: "pointer",
                        color: "var(--color-text-muted)",
                        borderRadius: "var(--radius-xs)",
                        flexShrink: 0,
                      }}
                    >
                      <X size={10} />
                    </button>
                  )}
                </div>
              </div>
            )}
            <div
              className="scroll-thin-auto"
              style={{
                flex: 1,
                overflowY: "auto",
                padding: "var(--spacing-1)",
                minHeight: 0,
              }}
            >
              {optionsFiltrees.length === 0 ? (
                <div
                  style={{
                    padding: "var(--spacing-4)",
                    textAlign: "center",
                    fontSize: "var(--text-sm)",
                    color: "var(--color-text-faint)",
                    fontWeight: 500,
                  }}
                >
                  Aucun résultat
                </div>
              ) : (
                optionsFiltrees.map((optionsFiltree, index) => {
                  const ariaSelected = optionsFiltree.value === value;
                  const condition = index === indexActif;
                  return (
                    <div
                      key={optionsFiltree.value}
                      id={`ds-opt-${optionsFiltree.value}`}
                      ref={(valeur) => {
                        valeurRef.current[index] = valeur;
                      }}
                      role="option"
                      aria-selected={ariaSelected}
                      onClick={() => choisir(optionsFiltree)}
                      onMouseEnter={() => setIndexActif(index)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "var(--spacing-2)",
                        padding: `${isMobile ? "10px" : "7px"} var(--spacing-3)`,
                        borderRadius: "var(--radius-md)",
                        fontSize: "var(--text-base)",
                        fontWeight: ariaSelected ? 700 : 500,
                        color: optionsFiltree.disabled
                          ? "var(--color-text-disabled)"
                          : ariaSelected
                            ? "var(--color-primary)"
                            : "var(--color-text-secondary)",
                        background: condition
                          ? ariaSelected
                            ? "var(--color-primary-light)"
                            : "var(--color-surface-hover)"
                          : "transparent",
                        cursor: optionsFiltree.disabled
                          ? "not-allowed"
                          : "pointer",
                        minHeight: isMobile
                          ? "var(--touch-target)"
                          : "var(--btn-h-md)",
                        transition:
                          "background var(--duration-fast) var(--ease-ui)",
                      }}
                    >
                      <div
                        style={{
                          flex: 1,
                          minWidth: 0,
                        }}
                      >
                        <div
                          style={{
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {optionsFiltree.label}
                        </div>
                        {optionsFiltree.sublabel && (
                          <div
                            style={{
                              fontSize: "var(--text-xs)",
                              color: "var(--color-text-faint)",
                              marginTop: 1,
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {optionsFiltree.sublabel}
                          </div>
                        )}
                      </div>
                      {ariaSelected && (
                        <Check
                          size={13}
                          style={{
                            color: "var(--color-primary)",
                            flexShrink: 0,
                          }}
                        />
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
};
