import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  LoaderCircle,
  Printer,
  RotateCcw,
  TriangleAlert,
  X,
} from "lucide-react";
import { useToast } from "../../components/ui/Toast.jsx";
import { getDimensionsPapier } from "./printConstants.js";
import {
  getConfiguration,
  getConfigurationDocument,
} from "../../services/configurationApi.js";

const PRINT_STYLE_ID = "print-document-modal-style";

function injectPrintStyles() {
  if (document.getElementById(PRINT_STYLE_ID)) {
    return;
  }
  const element = document.createElement("style");
  element.id = PRINT_STYLE_ID;
  element.textContent = `
    @media print {
      body * { visibility: hidden !important; }
      #print-document-root, #print-document-root * { visibility: visible !important; }
      /* Le reste de l'application sort du flux (display:none) et le
         document repart en flux statique depuis le haut de la page :
         un conteneur en position absolue fragmente mal sur plusieurs
         pages physiques dans Chrome — pages 2/3 perdues. */
      body > *:not(.print-modal-overlay) { display: none !important; }
      #print-document-root {
        position: static !important;
        margin: 0 !important;
        box-shadow: none !important;
        border: none !important;
      }
      /* Without this, Chrome/Edge silently drop background-color,
         box-shadow and background-image unless the person manually
         ticks "Background graphics" in the print dialog — the patient
         card's light-gray fill and any letterhead background then
         vanish from the PDF. Forcing it here makes it print correctly
         regardless of that checkbox's state. */
      #print-document-root, #print-document-root * {
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      /* Mode multi-pages : une page physique par enfant, sans écart
         d'aperçu entre les pages à l'impression. */
      #print-document-root.print-pages-root { gap: 0 !important; background: transparent !important; }
      /* Déclippe la modale à l'impression : sans cela, le dialogue
         (max-height + overflow hidden) et la zone d'aperçu défilante
         rognent les pages 2 et 3 — le navigateur n'imprime que la
         première page visible. On neutralise donc hauteur,
         défilement, ombres et fond pour laisser paginer le flux. */
      .print-modal-overlay {
        position: static !important; display: block !important;
        padding: 0 !important; background: none !important;
        overflow: visible !important;
      }
      .print-modal-dialog {
        max-height: none !important; height: auto !important;
        overflow: visible !important; box-shadow: none !important;
        border-radius: 0 !important; width: 100% !important;
      }
      .print-modal-toolbar { display: none !important; }
      .print-modal-preview {
        overflow: visible !important; display: block !important;
        padding: 0 !important; background: none !important; flex: none !important;
      }
      #print-document-root .print-page {
        break-after: page !important;
        page-break-after: always !important;
        margin: 0 !important;
      }
      #print-document-root .print-page:last-child {
        break-after: auto !important;
        page-break-after: auto !important;
      }
      @page { margin: 0; }
    }
  `;
  document.head.appendChild(element);
}

export const PrintDocumentModal = ({
  isOpen,
  onClose,
  title,
  typeDocument,
  children,
  toolbarExtra,
  pagesLayout = false,
}) => {
  const toast = useToast();
  const [configuration, setConfiguration] = useState(null);
  const [configurationDocument, setConfigurationDocument] = useState(null);
  const [chargement, setChargement] = useState(false);
  const [message, setMessage] = useState(null);
  const conteneurRef = useRef(null);
  const chargerConfiguration = useCallback(async () => {
    setChargement(true);
    setMessage(null);
    try {
      const [configuration, configurationDocument] = await Promise.all([
        getConfiguration(),
        getConfigurationDocument(typeDocument),
      ]);
      setConfiguration(configuration);
      setConfigurationDocument(configurationDocument);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Impossible de charger la configuration d'impression.";
      setMessage(message);
      toast.error("Erreur", message);
    } finally {
      setChargement(false);
    }
  }, [typeDocument, toast]);
  useEffect(() => {
    if (isOpen) {
      injectPrintStyles();
      chargerConfiguration();
    }
  }, [isOpen, chargerConfiguration]);
  useEffect(() => {
    if (!isOpen) {
      setConfiguration(null);
      setConfigurationDocument(null);
      setMessage(null);
    }
  }, [isOpen]);
  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeydown = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    document.addEventListener("keydown", onKeydown);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", onKeydown);
    };
  }, [isOpen, onClose]);
  const handleClick = useCallback(() => {
    window.print();
  }, []);
  useEffect(() => {
    const conteneurEl = conteneurRef.current;
    if (!conteneurEl) {
      return;
    }
    const onError = (event) => {
      const target = event.target;
      if (target instanceof HTMLImageElement) {
        target.style.display = "none";
      }
    };
    conteneurEl.addEventListener("error", onError, true);
    return () => conteneurEl.removeEventListener("error", onError, true);
  });
  if (!isOpen) {
    return null;
  }
  const dimensionsPapier = configurationDocument
    ? getDimensionsPapier(configurationDocument.format_papier)
    : null;
  const nonNonConfiguration =
    !chargement && !message && !!configurationDocument && !!configuration;
  const cssImpression = configurationDocument
    ? `@media print { @page { size: ${String(configurationDocument.format_papier).toUpperCase() === "A4" ? "A4" : "A5"} portrait; margin: 0; } }`
    : "";
  const contenu = (
    <div
      className="print-modal-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1000,
        background: "rgba(15, 23, 42, 0.55)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "var(--spacing-5)",
      }}
    >
      <div
        className="print-modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={{
          display: "flex",
          flexDirection: "column",
          width: "100%",
          maxWidth: 840,
          maxHeight: "92vh",
          background: "var(--color-white)",
          borderRadius: "var(--radius-lg)",
          boxShadow: "0 20px 50px rgba(0,0,0,0.35)",
          overflow: "hidden",
        }}
      >
        {cssImpression && <style>{cssImpression}</style>}
        <div
          className="print-modal-toolbar"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "var(--spacing-3)",
            padding: "var(--spacing-3) var(--spacing-4)",
            borderBottom: "1px solid var(--color-border-subtle)",
            flexShrink: 0,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "var(--spacing-2)",
              minWidth: 0,
            }}
          >
            <Printer
              size={16}
              style={{
                color: "var(--color-primary)",
                flexShrink: 0,
              }}
            />
            <span
              style={{
                fontSize: "var(--text-md)",
                fontWeight: 800,
                color: "var(--color-text)",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {title}
            </span>
            {configurationDocument && (
              <span
                className="ui-badge ui-badge--sm"
                style={{
                  flexShrink: 0,
                }}
              >
                {configurationDocument.format_papier}
                {" · "}
                {configurationDocument.mode_couleur === "couleur"
                  ? "Couleur"
                  : "N&B"}
              </span>
            )}
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "var(--spacing-2)",
              flexShrink: 0,
            }}
          >
            {toolbarExtra}
            <button
              type="button"
              onClick={handleClick}
              disabled={!nonNonConfiguration}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "7px 14px",
                borderRadius: "var(--radius-md)",
                border: "none",
                background: "var(--color-primary)",
                color: "var(--color-white)",
                fontSize: "var(--text-sm)",
                fontWeight: 700,
                fontFamily: "inherit",
                cursor: nonNonConfiguration ? "pointer" : "not-allowed",
                opacity: nonNonConfiguration ? 1 : 0.5,
              }}
            >
              <Printer size={14} />
              Imprimer
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: 32,
                height: 32,
                borderRadius: "var(--radius-md)",
                border: "1px solid var(--color-border-subtle)",
                background: "var(--color-white)",
                color: "var(--color-text-secondary)",
                cursor: "pointer",
              }}
            >
              <X size={16} />
            </button>
          </div>
        </div>
        <div
          className="scroll-thin-auto print-modal-preview"
          style={{
            flex: 1,
            overflow: "auto",
            background: "var(--color-surface)",
            padding: "var(--spacing-6)",
            display: "flex",
            justifyContent: "center",
          }}
        >
          {chargement && (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: "var(--spacing-2)",
                color: "var(--color-text-muted)",
                padding: "var(--spacing-6)",
              }}
            >
              <LoaderCircle size={22} className="u-spin" />
              <span
                style={{
                  fontSize: "var(--text-sm)",
                }}
              >
                Chargement de la configuration d'impression…
              </span>
            </div>
          )}
          {!chargement && message && (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: "var(--spacing-3)",
                color: "var(--color-danger)",
                padding: "var(--spacing-6)",
                textAlign: "center",
                maxWidth: 360,
              }}
            >
              <TriangleAlert size={22} />
              <span
                style={{
                  fontSize: "var(--text-sm)",
                }}
              >
                {message}
              </span>
              <button
                type="button"
                onClick={() => void chargerConfiguration()}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "6px 12px",
                  borderRadius: "var(--radius-md)",
                  border: "1px solid var(--color-border)",
                  background: "var(--color-white)",
                  color: "var(--color-text)",
                  fontSize: "var(--text-sm)",
                  fontFamily: "inherit",
                  cursor: "pointer",
                }}
              >
                <RotateCcw size={13} />
                Réessayer
              </button>
            </div>
          )}
          {nonNonConfiguration && (
            <div
              id="print-document-root"
              ref={conteneurRef}
              className={pagesLayout ? "print-pages-root" : undefined}
              style={{
                width: `${dimensionsPapier.width}mm`,
                minHeight: pagesLayout
                  ? undefined
                  : dimensionsPapier.height
                    ? `${dimensionsPapier.height}mm`
                    : undefined,
                background: pagesLayout ? "transparent" : "#fff",
                boxShadow: pagesLayout ? "none" : "0 2px 14px rgba(0,0,0,0.15)",
                boxSizing: "border-box",
                display: "flex",
                flexDirection: "column",
                alignItems: pagesLayout ? "center" : undefined,
                gap: pagesLayout ? "var(--spacing-5)" : undefined,
                padding: pagesLayout ? 0 : "9mm 9mm",
                fontFamily: "Arial, Helvetica, sans-serif",
                fontSize: "10pt",
                color: "#000",
              }}
            >
              {!pagesLayout &&
                configuration.afficher_logo &&
                configuration.logo_chemin &&
                !configuration.header_image_chemin && (
                  <div
                    style={{
                      textAlign: "center",
                      marginBottom: 8,
                      flexShrink: 0,
                    }}
                  >
                    <img
                      src={configuration.logo_chemin}
                      alt={configuration.nom_cabinet}
                      style={{
                        maxHeight: 64,
                        maxWidth: "100%",
                      }}
                    />
                  </div>
                )}
              {!pagesLayout && configuration.header_image_chemin && (
                <div
                  style={{
                    marginBottom: 12,
                    flexShrink: 0,
                  }}
                >
                  <img
                    src={configuration.header_image_chemin}
                    alt=""
                    style={{
                      maxWidth: "100%",
                      maxHeight: 48,
                    }}
                  />
                </div>
              )}
              {pagesLayout ? (
                children(configurationDocument)
              ) : (
                <div
                  style={{
                    flex: 1,
                  }}
                >
                  {children(configurationDocument)}
                </div>
              )}
              {!pagesLayout && configuration.footer_image_chemin && (
                <div
                  style={{
                    marginTop: 12,
                    flexShrink: 0,
                  }}
                >
                  <img
                    src={configuration.footer_image_chemin}
                    alt=""
                    style={{
                      maxWidth: "100%",
                      maxHeight: 40,
                    }}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
  return createPortal(contenu, document.body);
};
