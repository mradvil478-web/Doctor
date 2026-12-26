import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { Skeleton } from "./Skeleton.jsx";
import { Z_INDEX } from "./zIndex.js";
import { useIsMobile } from "../../hooks/useIsMobile.js";

const modalButtonBase = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "var(--spacing-1)",
  borderRadius: "var(--radius-md)",
  fontFamily: "inherit",
  fontWeight: 600,
  cursor: "pointer",
  whiteSpace: "nowrap",
  fontSize: "var(--text-base)",
  border: "none",
  flexShrink: 0,
  transition:
    "opacity var(--duration-fast) var(--ease-ui), background var(--duration-fast) var(--ease-ui)",
};

export const modalPrimaryButton = {
  ...modalButtonBase,
  height: "var(--btn-h-md)",
  padding: "0 var(--spacing-3)",
  background: "var(--color-primary)",
  color: "var(--color-white)",
};

export const modalSecondaryButton = {
  ...modalButtonBase,
  height: "var(--btn-h-md)",
  padding: "0 var(--spacing-3)",
  border: "1px solid var(--color-border)",
  background: "var(--color-white)",
  color: "var(--color-text-secondary)",
};

function useLockBodyScroll(valeur) {
  useEffect(() => {
    if (!valeur) {
      return;
    }
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, [valeur]);
}

function useEscapeKey(valeur, onEscape) {
  useEffect(() => {
    if (!valeur) {
      return;
    }
    const onKeydown = (event) => {
      if (event.key === "Escape") {
        onEscape();
      }
    };
    document.addEventListener("keydown", onKeydown);
    return () => document.removeEventListener("keydown", onKeydown);
  }, [valeur, onEscape]);
}

const FOCUSABLES =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Piège de focus : le focus entre dans le dialogue à l'ouverture, tourne en
 * boucle sur ses contrôles, et revient au déclencheur à la fermeture.
 * Sans cela, `Tab` repartait dans la page derrière la modale (WCAG 2.4.3).
 */
function useFocusTrap(actif, panneauRef) {
  useEffect(() => {
    if (!actif) {
      return;
    }
    const precedent = document.activeElement;
    const panneau = panneauRef.current;
    const cadre = requestAnimationFrame(() => {
      if (!panneau) {
        return;
      }
      // Priorité à un champ explicitement désigné (premier champ de saisie),
      // sinon au premier contrôle — jamais au bouton de fermeture en premier.
      const premier =
        panneau.querySelector("[data-modal-autofocus]") ??
        panneau.querySelector(FOCUSABLES);
      (premier ?? panneau).focus({ preventScroll: true });
    });
    const onKeydown = (event) => {
      if (event.key !== "Tab" || !panneau) {
        return;
      }
      const elements = [...panneau.querySelectorAll(FOCUSABLES)].filter(
        (element) =>
          !element.hidden &&
          element.getAttribute("aria-hidden") !== "true" &&
          (typeof element.checkVisibility === "function"
            ? element.checkVisibility({ checkOpacity: false })
            : true),
      );
      if (elements.length === 0) {
        event.preventDefault();
        panneau.focus({ preventScroll: true });
        return;
      }
      const premier = elements[0];
      const dernier = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === premier) {
        event.preventDefault();
        dernier.focus();
      } else if (!event.shiftKey && document.activeElement === dernier) {
        event.preventDefault();
        premier.focus();
      }
    };
    document.addEventListener("keydown", onKeydown, true);
    return () => {
      cancelAnimationFrame(cadre);
      document.removeEventListener("keydown", onKeydown, true);
      if (precedent instanceof HTMLElement) {
        precedent.focus({ preventScroll: true });
      }
    };
  }, [actif, panneauRef]);
}

const MODAL_WIDTHS = {
  sm: 480,
  md: 720,
  lg: 960,
  xl: 1200,
};

const MODAL_FADE_MS = 200;

const DRAWER_SLIDE_MS = 240;

export const Modal = ({
  children,
  onClose,
  variant = "center",
  isOpen,
  size = "md",
  maxWidth,
  height = "min(88vh, 860px)",
  width = 520,
  side = "right",
  title,
  subtitle,
  icon,
  iconBare = false,
  headerActions,
  headerLoading = false,
  hideHeader = false,
  footer,
  footerAlign = "end",
  bodyPadding = true,
  bodyClassName,
  as = "div",
  onSubmit,
  closeOnBackdrop = true,
  closeOnEscape = true,
  disableClose = false,
  hideCloseButton = false,
  ariaLabel,
  isMobile,
  zIndex,
}) => {
  const isMobile2 = useIsMobile();
  const isMobile3 = isMobile ?? isMobile2;
  const DRAWER_SLIDE_MS2 =
    variant === "drawer" ? DRAWER_SLIDE_MS : MODAL_FADE_MS;
  const [valeur, setValeur] = useState(isOpen === true);
  const [fermeture, setFermeture] = useState(false);
  const timerRef = useRef(null);
  const panneauRef = useRef(null);
  const titreId = useId();
  useEffect(() => {
    if (isOpen !== undefined) {
      if (isOpen) {
        if (timerRef.current) {
          clearTimeout(timerRef.current);
        }
        setFermeture(false);
        setValeur(true);
      } else {
        if (valeur) {
          setFermeture(true);
          timerRef.current = setTimeout(() => {
            setValeur(false);
            setFermeture(false);
          }, DRAWER_SLIDE_MS2);
        }
      }
      return () => {
        if (timerRef.current) {
          clearTimeout(timerRef.current);
        }
      };
    }
  }, [isOpen]);
  useEffect(() => {
    if (isOpen !== undefined) {
      return;
    }
    const frame = requestAnimationFrame(() => setValeur(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  useEffect(
    () => () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    },
    [],
  );
  const nonFermeture = valeur && !fermeture;
  const handleClick = useCallback(() => {
    if (!disableClose) {
      if (isOpen !== undefined) {
        onClose();
        return;
      }
      setFermeture(true);
      timerRef.current = setTimeout(() => {
        onClose();
      }, DRAWER_SLIDE_MS2);
    }
  }, [disableClose, isOpen, onClose, DRAWER_SLIDE_MS2]);
  const valeurRef = useRef(valeur);
  useEffect(() => {
    if (isOpen === false && valeurRef.current && !valeur) {
      onClose();
    }
    valeurRef.current = valeur;
  }, [valeur, isOpen, onClose]);
  useLockBodyScroll(valeur && nonFermeture);
  useEscapeKey(closeOnEscape && nonFermeture, handleClick);
  useFocusTrap(valeur && nonFermeture, panneauRef);
  if (!valeur) {
    return null;
  }
  const maxWidth2 = maxWidth ?? MODAL_WIDTHS[size];
  const hauteurEntete = variant === "drawer" ? 52 : 40;
  const panneauStyle =
    variant === "drawer"
      ? {
          position: "fixed",
          top: 0,
          bottom: 0,
          [side]: 0,
          width: isMobile3 ? "100vw" : `${width}px`,
          zIndex: zIndex ?? Z_INDEX.modal,
          background: "var(--color-white)",
          [side === "right" ? "borderLeft" : "borderRight"]: isMobile3
            ? "none"
            : "1px solid var(--color-border)",
          boxShadow: "var(--shadow-xl)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          transform: fermeture
            ? `translateX(${side === "right" ? "100%" : "-100%"})`
            : "translateX(0)",
          transition: `transform ${DRAWER_SLIDE_MS2}ms cubic-bezier(0.32,0,0.15,1)`,
        }
      : {
          position: "fixed",
          zIndex: zIndex ?? Z_INDEX.modal,
          display: "flex",
          flexDirection: "column",
          background: "var(--color-white)",
          overflow: "hidden",
          ...(isMobile3
            ? {
                inset: 0,
                width: "100vw",
                height: isMobile3 ? "100dvh" : height,
              }
            : {
                top: "50%",
                left: "50%",
                width: "92vw",
                maxWidth: maxWidth2,
                height,
                borderRadius: "var(--radius-xl)",
                boxShadow: "var(--shadow-2xl)",
                border: "1px solid var(--color-border)",
              }),
          transform: isMobile3
            ? fermeture
              ? "translateY(100%)"
              : "translateY(0)"
            : fermeture
              ? "translate(-50%, -50%) scale(0.97)"
              : "translate(-50%, -50%) scale(1)",
          opacity: isMobile3 || nonFermeture ? 1 : 0,
          transition: `transform ${DRAWER_SLIDE_MS2}ms var(--ease-spring), opacity ${DRAWER_SLIDE_MS2}ms var(--ease-ui)`,
        };
  const paddingEntete = isMobile3
    ? "var(--spacing-4) var(--spacing-3)"
    : "var(--spacing-4) var(--spacing-5)";
  const paddingCorps = bodyPadding
    ? isMobile3
      ? "var(--spacing-3)"
      : "var(--spacing-5)"
    : 0;
  const padding = isMobile3
    ? "var(--spacing-3)"
    : "var(--spacing-3) var(--spacing-5)";
  const tailleBoutonFermer = isMobile3 ? "var(--touch-target)" : 32;
  const contenu =
    as === "form" ? (
      <form
        onSubmit={onSubmit}
        style={{
          flex: 1,
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div
          className={bodyClassName ?? "scroll-thin-auto"}
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: "auto",
            padding: paddingCorps,
          }}
        >
          {children}
        </div>
        {footer && (
          <ModalFooter align={footerAlign} padding={padding}>
            {footer}
          </ModalFooter>
        )}
      </form>
    ) : (
      <>
        <div
          className={bodyClassName ?? "scroll-thin-auto"}
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: "auto",
            padding: paddingCorps,
          }}
        >
          {children}
        </div>
        {footer && (
          <ModalFooter align={footerAlign} padding={padding}>
            {footer}
          </ModalFooter>
        )}
      </>
    );
  return createPortal(
    <>
      <div
        onClick={closeOnBackdrop ? handleClick : undefined}
        aria-hidden="true"
        style={{
          position: "fixed",
          inset: 0,
          zIndex: zIndex ? zIndex - 1 : Z_INDEX.overlay,
          background:
            variant === "drawer" && fermeture
              ? "transparent"
              : "var(--color-overlay)",
          opacity: variant === "center" ? (nonFermeture ? 1 : 0) : 1,
          transition:
            variant === "drawer"
              ? `background ${DRAWER_SLIDE_MS2}ms var(--ease-ui)`
              : `opacity ${DRAWER_SLIDE_MS2}ms var(--ease-ui)`,
          pointerEvents: variant === "drawer" && fermeture ? "none" : "auto",
        }}
      />
      <div
        ref={panneauRef}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        aria-labelledby={
          !ariaLabel && title && !hideHeader ? titreId : undefined
        }
        aria-label={
          !ariaLabel && title && !hideHeader
            ? undefined
            : (ariaLabel ??
              (typeof title == "string" ? title : "Dialogue"))
        }
        style={panneauStyle}
      >
        {!hideHeader && (
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: "var(--spacing-3)",
              padding: paddingEntete,
              borderBottom: "1px solid var(--color-border-subtle)",
              flexShrink: 0,
              background: "var(--color-white)",
            }}
          >
            {headerLoading ? (
              <div
                style={{
                  flex: 1,
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--spacing-3)",
                  minHeight: hauteurEntete,
                }}
              >
                <Skeleton
                  variant="avatar"
                  width={hauteurEntete}
                  height={hauteurEntete}
                  subtle
                />
                <div
                  style={{
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    gap: "var(--spacing-2)",
                  }}
                >
                  <Skeleton variant="text" width="55%" height={15} subtle />
                  <Skeleton variant="text" width="35%" height={11} subtle />
                </div>
              </div>
            ) : (
              <>
                {icon && (
                  <div
                    style={{
                      width: hauteurEntete,
                      height: hauteurEntete,
                      borderRadius: iconBare ? "50%" : "var(--radius-md)",
                      background: iconBare
                        ? "transparent"
                        : "var(--color-primary-light)",
                      color: "var(--color-primary)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                      overflow: "hidden",
                    }}
                  >
                    {icon}
                  </div>
                )}
                <div
                  style={{
                    flex: 1,
                    minWidth: 0,
                  }}
                >
                  {title && (
                    <div
                      id={titreId}
                      style={{
                        fontSize: 18,
                        fontWeight: 800,
                        fontFamily: "var(--font-heading)",
                        letterSpacing: "var(--tracking-tight)",
                        color: "var(--color-text)",
                        lineHeight: "var(--leading-tight)",
                        display: "flex",
                        alignItems: "center",
                        gap: "var(--spacing-2)",
                        flexWrap: "wrap",
                      }}
                    >
                      {title}
                    </div>
                  )}
                  {subtitle && (
                    <div
                      style={{
                        fontSize: "var(--text-sm)",
                        color: "var(--color-text-muted)",
                        marginTop: 3,
                      }}
                    >
                      {subtitle}
                    </div>
                  )}
                </div>
              </>
            )}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "var(--spacing-2)",
                flexShrink: 0,
              }}
            >
              {!headerLoading && headerActions}
              {!hideCloseButton && (
                <button
                  type="button"
                  onClick={handleClick}
                  aria-label="Fermer"
                  disabled={disableClose}
                  style={{
                    width: tailleBoutonFermer,
                    height: tailleBoutonFermer,
                    minWidth: tailleBoutonFermer,
                    borderRadius: "var(--radius-md)",
                    border: "1px solid var(--color-border)",
                    background: "var(--color-surface)",
                    color: "var(--color-text-muted)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: disableClose ? "not-allowed" : "pointer",
                    flexShrink: 0,
                    opacity: disableClose ? 0.5 : 1,
                    transition:
                      "background var(--duration-fast) var(--ease-ui)",
                  }}
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>
        )}
        {contenu}
      </div>
    </>,
    document.body,
  );
};

const ModalFooter = ({ align, padding, children }) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      justifyContent: align === "between" ? "space-between" : "flex-end",
      gap: "var(--spacing-2)",
      padding,
      borderTop: "1px solid var(--color-border-subtle)",
      flexShrink: 0,
      background: "var(--color-surface-raised)",
    }}
  >
    {children}
  </div>
);
