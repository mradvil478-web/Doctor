import { useCallback, useEffect, useState } from "react";
import {
  LoaderCircle,
  Printer,
  RefreshCcw,
  Save,
  TriangleAlert,
} from "lucide-react";
import { EmptyState } from "../../components/ui/EmptyState.jsx";
import { Skeleton } from "../../components/ui/Skeleton.jsx";
import { useToast } from "../../components/ui/Toast.jsx";
import { LIBELLES_DOCUMENTS } from "../impression/printConstants.js";
import {
  TYPES_DOCUMENTS,
  espaceCardStyle,
  espaceCardTitleStyle,
  espaceInputStyle,
  espaceLabelStyle,
  espacePrimaryButton,
  espaceSecondaryButton,
} from "./monEspaceUtils.js";
import {
  getConfigurationDocuments,
  updateConfigurationDocument,
} from "../../services/configurationApi.js";

export const ReglagesDocuments = ({ isMobile }) => {
  const toast = useToast();
  const [configurationDocumentsMappes, setConfigurationDocumentsMappes] =
    useState([]);
  const [configurationDocumentsMappes2, setConfigurationDocumentsMappes2] =
    useState([]);
  const [chargement, setChargement] = useState(true);
  const [enregistrement, setEnregistrement] = useState(false);
  const [message, setMessage] = useState(null);
  const chargerConfigurationDocuments = useCallback(async () => {
    setChargement(true);
    setMessage(null);
    try {
      const configurationDocuments = await getConfigurationDocuments();
      setConfigurationDocumentsMappes(
        configurationDocuments.map((configurationDocument) => ({
          ...configurationDocument,
        })),
      );
      setConfigurationDocumentsMappes2(
        configurationDocuments.map((configurationDocument) => ({
          ...configurationDocument,
        })),
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Impossible de charger les réglages par document.",
      );
    } finally {
      setChargement(false);
    }
  }, []);
  useEffect(() => {
    chargerConfigurationDocuments();
  }, [chargerConfigurationDocuments]);
  const aModifications = configurationDocumentsMappes.some(
    (configurationDocument) => {
      const configurationDocumentsMappe = configurationDocumentsMappes2.find(
        (configurationDocument2) =>
          configurationDocument2.type_document ===
          configurationDocument.type_document,
      );
      return (
        !configurationDocumentsMappe ||
        JSON.stringify(configurationDocument) !==
          JSON.stringify(configurationDocumentsMappe)
      );
    },
  );
  const modifierDocument = (typeDocument, modifications) => {
    setConfigurationDocumentsMappes((prev) =>
      prev.map((item) => {
        if (item.type_document !== typeDocument) {
          return item;
        }
        const objet = {
          ...item,
          ...modifications,
        };
        if (objet.type_document === "ordonnance_psychotrope") {
          objet.mode_couleur = "couleur";
        }
        return objet;
      }),
    );
  };
  const lancerUpdateConfigurationDocument = async () => {
    const configurationDocumentsMappesFiltres =
      configurationDocumentsMappes.filter((configurationDocument) => {
        const configurationDocumentsMappe = configurationDocumentsMappes2.find(
          (configurationDocument2) =>
            configurationDocument2.type_document ===
            configurationDocument.type_document,
        );
        return (
          configurationDocumentsMappe &&
          JSON.stringify(configurationDocument) !==
            JSON.stringify(configurationDocumentsMappe)
        );
      });
    if (configurationDocumentsMappesFiltres.length) {
      setEnregistrement(true);
      try {
        const liste = [];
        for (const configurationDocumentsMappesFiltre of configurationDocumentsMappesFiltres) {
          liste.push(
            await updateConfigurationDocument(
              configurationDocumentsMappesFiltre.type_document,
              {
                imprimante_id:
                  configurationDocumentsMappesFiltre.imprimante_id ?? null,
                format_papier: configurationDocumentsMappesFiltre.format_papier,
                mode_couleur: configurationDocumentsMappesFiltre.mode_couleur,
              },
            ),
          );
        }
        const elementsMappes = configurationDocumentsMappes.map(
          (configurationDocument) =>
            liste.find(
              (item) =>
                item.type_document === configurationDocument.type_document,
            ) ?? configurationDocument,
        );
        setConfigurationDocumentsMappes(
          elementsMappes.map((element) => ({
            ...element,
          })),
        );
        setConfigurationDocumentsMappes2(
          elementsMappes.map((element) => ({
            ...element,
          })),
        );
        toast.success(
          "Réglages par document enregistrés",
          `${liste.length} document${liste.length > 1 ? "s" : ""} mis à jour.`,
        );
      } catch (error) {
        toast.error(
          "Enregistrement impossible",
          error instanceof Error ? error.message : "Erreur inconnue.",
        );
      } finally {
        setEnregistrement(false);
      }
    }
  };
  return (
    <section style={espaceCardStyle} aria-label="Réglages par document">
      <div>
        <h2 style={espaceCardTitleStyle}>
          <Printer
            size={16}
            style={{
              color: "var(--color-primary)",
            }}
          />
          {" Réglages par document"}
        </h2>
        <p
          style={{
            margin: "4px 0 0",
            fontSize: "var(--text-sm)",
            color: "var(--color-text-muted)",
          }}
        >
          Format et couleur appliqués à chaque type de document.
        </p>
      </div>
      {chargement && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "var(--spacing-2)",
          }}
        >
          {[0, 1, 2].map((item) => (
            <Skeleton
              key={item}
              variant="text"
              width="100%"
              height={74}
              subtle
            />
          ))}
        </div>
      )}
      {!chargement && message && (
        <>
          <EmptyState
            icon={<TriangleAlert size={20} />}
            title="Chargement impossible"
            body={message}
            size="sm"
          />
          <div>
            <button
              type="button"
              onClick={() => void chargerConfigurationDocuments()}
              style={espaceSecondaryButton}
            >
              <RefreshCcw size={14} />
              {" Réessayer"}
            </button>
          </div>
        </>
      )}
      {!chargement && !message && configurationDocumentsMappes.length === 0 && (
        <EmptyState
          icon={<Printer size={20} />}
          title="Aucun réglage"
          body="Aucun type de document n’est configuré."
          size="sm"
        />
      )}
      {!chargement &&
        !message &&
        TYPES_DOCUMENTS.map((item) => {
          const configurationDocumentsMappe = configurationDocumentsMappes.find(
            (configurationDocument) =>
              configurationDocument.type_document === item,
          );
          if (!configurationDocumentsMappe) {
            return null;
          }
          const estOrdonnancePsychotrope = item === "ordonnance_psychotrope";
          return (
            <div
              key={item}
              style={{
                border: "1px solid var(--color-border-subtle)",
                borderRadius: "var(--radius-md)",
                padding: "var(--spacing-3)",
                background: "var(--color-surface)",
                display: "flex",
                flexDirection: "column",
                gap: "var(--spacing-2)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--spacing-2)",
                  flexWrap: "wrap",
                }}
              >
                <strong
                  style={{
                    fontSize: "var(--text-base)",
                    color: "var(--color-text)",
                  }}
                >
                  {LIBELLES_DOCUMENTS[item]}
                </strong>
                {estOrdonnancePsychotrope && (
                  <span
                    style={{
                      fontSize: "var(--text-xs)",
                      fontWeight: 700,
                      color: "var(--color-primary)",
                    }}
                  >
                    Couleur imposée
                  </span>
                )}
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr",
                  gap: "var(--spacing-3)",
                }}
              >
                <div>
                  <label
                    style={espaceLabelStyle}
                    htmlFor={`doc-format-${item}`}
                  >
                    Format papier
                  </label>
                  <select
                    id={`doc-format-${item}`}
                    value={configurationDocumentsMappe.format_papier}
                    disabled={enregistrement}
                    onChange={(event) =>
                      modifierDocument(item, {
                        format_papier: event.target.value,
                      })
                    }
                    style={{
                      ...espaceInputStyle,
                      cursor: "pointer",
                    }}
                  >
                    <option value="A5">A5 — 148 × 210 mm</option>
                    <option value="A4">A4 — 210 × 297 mm</option>
                    <option value="autre">Autre format</option>
                  </select>
                </div>
                <div>
                  <label
                    style={espaceLabelStyle}
                    htmlFor={`doc-couleur-${item}`}
                  >
                    Mode couleur
                  </label>
                  <select
                    id={`doc-couleur-${item}`}
                    value={configurationDocumentsMappe.mode_couleur}
                    disabled={enregistrement || estOrdonnancePsychotrope}
                    onChange={(event) =>
                      modifierDocument(item, {
                        mode_couleur: event.target.value,
                      })
                    }
                    style={{
                      ...espaceInputStyle,
                      cursor: estOrdonnancePsychotrope
                        ? "not-allowed"
                        : "pointer",
                      opacity: estOrdonnancePsychotrope ? 0.7 : 1,
                    }}
                  >
                    <option value="couleur">Couleur</option>
                    <option value="grise">{"Noir & blanc"}</option>
                  </select>
                </div>
              </div>
            </div>
          );
        })}
      {!chargement && !message && configurationDocumentsMappes.length > 0 && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "var(--spacing-2)",
          }}
        >
          <button
            type="button"
            onClick={() => void lancerUpdateConfigurationDocument()}
            disabled={enregistrement || !aModifications}
            style={{
              ...espacePrimaryButton,
              opacity: enregistrement || !aModifications ? 0.55 : 1,
            }}
          >
            {enregistrement ? (
              <LoaderCircle size={14} className="u-spin" />
            ) : (
              <Save size={14} />
            )}
            {" Enregistrer les réglages par document"}
          </button>
          {!aModifications && !enregistrement && (
            <span
              style={{
                fontSize: "var(--text-sm)",
                color: "var(--color-text-muted)",
              }}
            >
              À jour
            </span>
          )}
        </div>
      )}
    </section>
  );
};
