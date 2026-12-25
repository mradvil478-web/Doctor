import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import {
  CircleCheckBig,
  CircleX,
  Info,
  TriangleAlert,
  Volume2,
  X,
} from "lucide-react";
import { Z_INDEX } from "./zIndex.js";
import { useIsMobile } from "../../hooks/useIsMobile.js";

const TOAST_EXIT_MS = 300;

const ToastContext = createContext(null);

export const useToast = () => {
  const contexte = useContext(ToastContext);
  if (!contexte) {
    throw new Error("useToast must be used inside <ToastProvider>");
  }
  return contexte;
};

const getPositionStyle = (valeur, isMobile) => {
  if (isMobile) {
    return {
      bottom: "env(safe-area-inset-bottom, 16px)",
      left: 16,
      right: 16,
      transform: "none",
    };
  }
  switch (valeur) {
    case "top-right":
      return {
        top: 16,
        right: 16,
      };
    case "top-left":
      return {
        top: 16,
        left: 16,
      };
    case "top-center":
      return {
        top: 16,
        left: "50%",
        transform: "translateX(-50%)",
      };
    case "bottom-right":
      return {
        bottom: 16,
        right: 16,
      };
    case "bottom-left":
      return {
        bottom: 16,
        left: 16,
      };
    case "bottom-center":
      return {
        bottom: 16,
        left: "50%",
        transform: "translateX(-50%)",
      };
  }
};

function getHiddenTransform(texte, isMobile) {
  return isMobile
    ? "translateY(120%)"
    : texte.startsWith("bottom")
      ? "translateY(40px)"
      : "translateX(40px)";
}

const TOAST_VARIANTS = {
  success: {
    icon: <CircleCheckBig size={18} />,
    iconBg: "var(--color-success-tint)",
    iconColor: "var(--color-success)",
  },
  error: {
    icon: <CircleX size={18} />,
    iconBg: "var(--color-danger-tint)",
    iconColor: "var(--color-danger)",
  },
  warning: {
    icon: <TriangleAlert size={18} />,
    iconBg: "var(--color-warn-tint)",
    iconColor: "var(--color-warn)",
  },
  info: {
    icon: <Info size={18} />,
    iconBg: "var(--color-info-tint)",
    iconColor: "var(--color-primary-mid)",
  },
};

const ToastIconButton = ({ onClick, ariaLabel, children, size = 24 }) => {
  const [survol, setSurvol] = useState(false);
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      onMouseEnter={() => setSurvol(true)}
      onMouseLeave={() => setSurvol(false)}
      style={{
        width: size,
        height: size,
        borderRadius: "var(--radius-sm)",
        background: survol
          ? "var(--color-sidebar-highlight)"
          : "var(--color-on-dark-10)",
        border: "none",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: "pointer",
        flexShrink: 0,
        transition: "background 150ms ease",
      }}
    >
      {children}
    </button>
  );
};

const ToastActionButton = ({ action, accentColor, onClick }) => {
  const [survol, setSurvol] = useState(false);
  const estSecondary = action.variant === "secondary";
  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => setSurvol(true)}
      onMouseLeave={() => setSurvol(false)}
      style={{
        padding: "4px 10px",
        borderRadius: "var(--radius-sm)",
        border: estSecondary ? "1px solid var(--color-on-dark-12)" : "none",
        background: estSecondary
          ? survol
            ? "var(--color-on-dark-14)"
            : "var(--color-on-dark-08)"
          : accentColor,
        color: "var(--color-white)",
        fontSize: "var(--text-sm)",
        fontWeight: 600,
        cursor: "pointer",
        fontFamily: "inherit",
        transition: "background 150ms ease",
        minHeight: 36,
      }}
    >
      {action.label}
    </button>
  );
};

const AnnounceToast = ({ item, visible, isMobile, position, onDismiss }) => {
  const isManual = item.meta?.isManual ?? false;
  const fondIcone = isManual
    ? "var(--color-info-tint)"
    : "var(--color-success-tint)";
  const couleurIcone = isManual
    ? "var(--color-primary-mid)"
    : "var(--color-success)";
  const sousTitre = isManual ? "Appel manuel" : "Appel automatique";
  return (
    <div
      role="status"
      aria-live="assertive"
      style={{
        display: "flex",
        alignItems: "center",
        gap: "var(--spacing-3)",
        padding: "12px var(--spacing-4)",
        borderRadius: "var(--radius-lg)",
        background: "var(--color-sidebar-bg)",
        color: "var(--color-white)",
        border: "1px solid var(--color-sidebar-border)",
        boxShadow: "var(--shadow-2xl)",
        opacity: visible ? 1 : 0,
        transform: visible
          ? "translateX(0)"
          : getHiddenTransform(position, isMobile),
        transition: `opacity ${TOAST_EXIT_MS}ms var(--ease-ui), transform ${TOAST_EXIT_MS}ms var(--ease-ui)`,
        minWidth: isMobile ? 0 : 280,
        maxWidth: isMobile ? "100%" : 360,
        width: isMobile ? "100%" : undefined,
        pointerEvents: "auto",
      }}
    >
      <div
        style={{
          width: 36,
          height: 36,
          borderRadius: "var(--radius-md)",
          flexShrink: 0,
          background: fondIcone,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Volume2 size={18} color={couleurIcone} />
      </div>
      <div
        style={{
          flex: 1,
          minWidth: 0,
        }}
      >
        <div
          style={{
            fontSize: "var(--text-sm)",
            color: "var(--color-sidebar-text-faint)",
            marginBottom: 2,
          }}
        >
          {sousTitre}
        </div>
        <div
          style={{
            fontSize: "var(--text-md)",
            fontWeight: 700,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {item.title}
        </div>
        <div
          style={{
            fontSize: "var(--text-xs)",
            color: "var(--color-on-dark-45)",
            marginTop: 2,
          }}
        >
          Veuillez vous présenter en salle
        </div>
      </div>
      <ToastIconButton
        onClick={onDismiss}
        ariaLabel="Fermer"
        size={isMobile ? 32 : 24}
      >
        <X size={12} color="var(--color-on-dark-60)" />
      </ToastIconButton>
    </div>
  );
};

const ToastItem = ({ item, isMobile, position, onDismiss }) => {
  const [visible, setVisible] = useState(false);
  const handleDismiss = useCallback(() => {
    setVisible(false);
    setTimeout(() => onDismiss(item.id), TOAST_EXIT_MS);
  }, [item.id, onDismiss]);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setVisible(true));
    const timer = setTimeout(handleDismiss, item.duration);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [item.id, item.duration, handleDismiss]);
  if (item.variant === "announce") {
    return (
      <AnnounceToast
        item={item}
        visible={visible}
        isMobile={isMobile}
        position={position}
        onDismiss={handleDismiss}
      />
    );
  }
  const item2 = TOAST_VARIANTS[item.variant];
  const estError = item.variant === "error";
  return (
    <div
      role={estError ? "alert" : "status"}
      aria-live={estError ? "assertive" : "polite"}
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: "var(--spacing-3)",
        padding: "12px var(--spacing-4)",
        borderRadius: "var(--radius-lg)",
        background: "var(--color-sidebar-bg)",
        border: "1px solid var(--color-sidebar-border)",
        boxShadow: "var(--shadow-2xl)",
        opacity: visible ? 1 : 0,
        transform: visible
          ? "translateX(0)"
          : getHiddenTransform(position, isMobile),
        transition: `opacity ${TOAST_EXIT_MS}ms var(--ease-ui), transform ${TOAST_EXIT_MS}ms var(--ease-ui)`,
        minWidth: isMobile ? 0 : 280,
        maxWidth: isMobile ? "100%" : 380,
        width: isMobile ? "100%" : undefined,
        pointerEvents: "auto",
      }}
    >
      <div
        style={{
          width: 36,
          height: 36,
          borderRadius: "var(--radius-md)",
          flexShrink: 0,
          background: item2.iconBg,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: item2.iconColor,
        }}
      >
        {item2.icon}
      </div>
      <div
        style={{
          flex: 1,
          minWidth: 0,
        }}
      >
        <div
          style={{
            fontSize: "var(--text-md)",
            fontWeight: 700,
            color: "var(--color-white)",
            lineHeight: "var(--leading-snug)",
          }}
        >
          {item.title}
        </div>
        {item.message && (
          <div
            style={{
              fontSize: "var(--text-base)",
              color: "var(--color-sidebar-icon)",
              marginTop: 3,
              lineHeight: "var(--leading-snug)",
            }}
          >
            {item.message}
          </div>
        )}
        {item.actions.length > 0 && (
          <div
            style={{
              display: "flex",
              gap: "var(--spacing-2)",
              marginTop: "var(--spacing-2)",
              flexWrap: "wrap",
            }}
          >
            {item.actions.map((action, index) => (
              <ToastActionButton
                key={index}
                action={action}
                accentColor={item2.iconColor}
                onClick={() => {
                  action.onClick();
                  handleDismiss();
                }}
              />
            ))}
          </div>
        )}
      </div>
      <ToastIconButton
        onClick={handleDismiss}
        ariaLabel="Fermer"
        size={isMobile ? 32 : 24}
      >
        <X size={13} color="var(--color-on-dark-65)" />
      </ToastIconButton>
    </div>
  );
};

const ToastViewport = ({ items, position, onDismiss }) => {
  const isMobile = useIsMobile(480);
  return items.length === 0
    ? null
    : createPortal(
        <div
          aria-label="Notifications système"
          aria-live="polite"
          style={{
            position: "fixed",
            zIndex: Z_INDEX.toast,
            display: "flex",
            flexDirection: isMobile ? "column-reverse" : "column",
            gap: "var(--spacing-2)",
            maxWidth: isMobile ? "none" : 400,
            width: isMobile ? "auto" : "100%",
            pointerEvents: "none",
            ...getPositionStyle(position, isMobile),
          }}
        >
          {items.map((item) => (
            <ToastItem
              key={item.id}
              item={item}
              isMobile={isMobile}
              position={position}
              onDismiss={onDismiss}
            />
          ))}
        </div>,
        document.body,
      );
};

export const ToastProvider = ({
  children,
  position = "top-right",
  maxToasts = 5,
}) => {
  const [items, setItems] = useState([]);
  const valeurRef = useRef(0);
  const ajouterToast = useCallback(
    (valeur, titre, message, options = {}) => {
      valeurRef.current += 1;
      const objet = {
        id: valeurRef.current,
        variant: valeur,
        title: titre,
        message,
        duration: options.duration ?? (valeur === "announce" ? 5000 : 4000),
        actions: options.actions ?? [],
        meta: options.meta,
      };
      setItems((prev) => {
        const liste = [...prev, objet];
        return liste.length > maxToasts
          ? liste.slice(liste.length - maxToasts)
          : liste;
      });
    },
    [maxToasts],
  );
  const success = useCallback(
    (valeur, titre, message) => ajouterToast("success", valeur, titre, message),
    [ajouterToast],
  );
  const errorToast = useCallback(
    (valeur, titre, message) => ajouterToast("error", valeur, titre, message),
    [ajouterToast],
  );
  const warning = useCallback(
    (valeur, titre, message) => ajouterToast("warning", valeur, titre, message),
    [ajouterToast],
  );
  const info = useCallback(
    (valeur, titre, message) => ajouterToast("info", valeur, titre, message),
    [ajouterToast],
  );
  const announce = useCallback(
    (name, isManual, message = {}) => {
      setItems((prev) => {
        const timestamp = Date.now();
        if (
          prev.some((item) => {
            return (
              item.variant === "announce" &&
              item.meta?.name === name &&
              timestamp - (item.meta?.timestamp ?? 0) < 2000
            );
          })
        ) {
          return prev;
        }
        valeurRef.current += 1;
        const objet = {
          id: valeurRef.current,
          variant: "announce",
          title: name,
          message: undefined,
          duration: message.duration ?? 5000,
          actions: [],
          meta: {
            isManual,
            name,
            timestamp,
          },
        };
        const liste = [...prev, objet];
        return liste.length > maxToasts
          ? liste.slice(liste.length - maxToasts)
          : liste;
      });
    },
    [maxToasts],
  );
  const dismiss = useCallback(
    (valeur) => setItems((prev) => prev.filter((item) => item.id !== valeur)),
    [],
  );
  const api = useMemo(
    () => ({
      success,
      error: errorToast,
      warning,
      warn: warning,
      info,
      announce,
      dismiss,
    }),
    [success, errorToast, warning, info, announce, dismiss],
  );
  return (
    <ToastContext.Provider value={api}>
      {children}
      <ToastViewport items={items} position={position} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
};
