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

// Un seul réglage d'impression pour TOUS les documents : un format
// (A5 ou A4) et un mode couleur (couleur ou noir & blanc), appliqués
// à chaque type de document lors de l'enregistrement.
const normaliserFormat = (valeur) => (valeur === "A4" ? "A4" : "A5");
const normaliserCouleur = (valeur) =>
  valeur === "grise" ? "grise" : "couleur";

export const ReglagesDocuments = ({ isMobile }) => {
  const toast = useToast();
  const [documents, setDocuments] = useState([]);
  const [formatPapier, setFormatPapier] = useState("A5");
  const [modeCouleur, setModeCouleur] = useState("couleur");
  const [chargement, setChargement] = useState(true);
  const [enregistrement, setEnregistrement] = useState(false);
  const [message, setMessage] = useState(null);

  const chargerReglage = useCallback(async () => {
    setChargement(true);
    setMessage(null);
    try {
      const configurationDocuments = await getConfigurationDocuments();
      setDocuments(
        configurationDocuments.map((configurationDocument) => ({
          ...configurationDocument,
        })),
      );
      const premier = configurationDocuments[0];
      if (premier) {
        setFormatPapier(normaliserFormat(premier.format_papier));
        setModeCouleur(normaliserCouleur(premier.mode_couleur));
      }
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Impossible de charger le réglage d’impression.",
      );
    } finally {
      setChargement(false);
    }
  }, []);

  useEffect(() => {
    chargerReglage();
  }, [chargerReglage]);

  const estDifferentDuReglage = (configurationDocument) =>
    normaliserFormat(configurationDocument.format_papier) !== formatPapier ||
    normaliserCouleur(configurationDocument.mode_couleur) !== modeCouleur;

  const aModifications = documents.some(estDifferentDuReglage);
  const reglagesDifferents =
    new Set(documents.map((doc) => normaliserFormat(doc.format_papier)))
      .size > 1 ||
    new Set(documents.map((doc) => normaliserCouleur(doc.mode_couleur)))
      .size > 1;

  const enregistrerReglage = async () => {
    const documentsAMettreAJour = documents.filter(estDifferentDuReglage);
    if (documentsAMettreAJour.length === 0) {
      return;
    }
    setEnregistrement(true);
    try {
      const liste = [];
      for (const configurationDocument of documentsAMettreAJour) {
        liste.push(
          await updateConfigurationDocument(
            configurationDocument.type_document,
            {
              imprimante_id: configurationDocument.imprimante_id ?? null,
              format_papier: formatPapier,
              mode_couleur: modeCouleur,
            },
          ),
        );
      }
      setDocuments((prev) =>
        prev.map(
          (configurationDocument) =>
            liste.find(
              (item) =>
                item.type_document === configurationDocument.type_document,
            ) ?? configurationDocument,
        ),
      );
      toast.success(
        "Réglage d’impression enregistré",
        `${liste.length} document${liste.length > 1 ? "s" : ""} mis à jour : format ${formatPapier}, ${
          modeCouleur === "couleur" ? "couleur" : "noir & blanc"
        } — pour tous les documents.`,
      );
    } catch (error) {
      toast.error(
        "Enregistrement impossible",
        error instanceof Error ? error.message : "Erreur inconnue.",
      );
    } finally {
      setEnregistrement(false);
    }
  };

  return (
    <section style={espaceCardStyle} aria-label="Réglage d’impression">
      <div>
        <h2 style={espaceCardTitleStyle}>
          <Printer
            size={16}
            style={{
              color: "var(--color-primary)",
            }}
          />
          {" Réglage d’impression"}
        </h2>
        <p
          style={{
            margin: "4px 0 0",
            fontSize: "var(--text-sm)",
            color: "var(--color-text-muted)",
          }}
        >
          Un seul format et une seule couleur pour tous les documents.
        </p>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "var(--spacing-1)",
            marginTop: "var(--spacing-2)",
          }}
        >
          {TYPES_DOCUMENTS.map((typeDocument) => (
            <span
              key={typeDocument}
              style={{
                fontSize: "var(--text-xs)",
                fontWeight: 600,
                color: "var(--color-text-secondary)",
                background: "var(--color-surface)",
                border: "1px solid var(--color-border-subtle)",
                borderRadius: "var(--radius-full)",
                padding: "2px 9px",
              }}
            >
              {LIBELLES_DOCUMENTS[typeDocument] ?? typeDocument}
            </span>
          ))}
        </div>
      </div>
      {chargement && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "var(--spacing-2)",
          }}
        >
          <Skeleton variant="text" width="100%" height={74} subtle />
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
              onClick={() => void chargerReglage()}
              style={espaceSecondaryButton}
            >
              <RefreshCcw size={14} />
              {" Réessayer"}
            </button>
          </div>
        </>
      )}
      {!chargement && !message && documents.length === 0 && (
        <EmptyState
          icon={<Printer size={20} />}
          title="Aucun réglage"
          body="Aucun type de document n’est configuré."
          size="sm"
        />
      )}
      {!chargement && !message && documents.length > 0 && (
        <>
          <div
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
            <strong
              style={{
                fontSize: "var(--text-base)",
                color: "var(--color-text)",
              }}
            >
              Tous les documents
            </strong>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr",
                gap: "var(--spacing-3)",
              }}
            >
              <div>
                <label style={espaceLabelStyle} htmlFor="doc-format-unique">
                  Format papier
                </label>
                <select
                  id="doc-format-unique"
                  value={formatPapier}
                  disabled={enregistrement}
                  onChange={(event) => setFormatPapier(event.target.value)}
                  style={{
                    ...espaceInputStyle,
                    cursor: "pointer",
                  }}
                >
                  <option value="A5">A5 — 148 × 210 mm</option>
                  <option value="A4">A4 — 210 × 297 mm</option>
                </select>
              </div>
              <div>
                <label style={espaceLabelStyle} htmlFor="doc-couleur-unique">
                  Mode couleur
                </label>
                <select
                  id="doc-couleur-unique"
                  value={modeCouleur}
                  disabled={enregistrement}
                  onChange={(event) => setModeCouleur(event.target.value)}
                  style={{
                    ...espaceInputStyle,
                    cursor: "pointer",
                  }}
                >
                  <option value="couleur">Couleur</option>
                  <option value="grise">{"Noir & blanc"}</option>
                </select>
              </div>
            </div>
          </div>
          {reglagesDifferents && (
            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: "var(--spacing-2)",
                fontSize: "var(--text-sm)",
                color: "var(--color-text-secondary)",
                background: "var(--color-surface)",
                border: "1px solid var(--color-border-subtle)",
                borderRadius: "var(--radius-md)",
                padding: "var(--spacing-2) var(--spacing-3)",
              }}
            >
              <TriangleAlert
                size={14}
                style={{
                  color: "var(--color-warn)",
                  flexShrink: 0,
                  marginTop: 2,
                }}
                aria-hidden="true"
              />
              <span>
                Les documents n’utilisent pas encore tous le même réglage.
                Enregistrez pour appliquer « {formatPapier} ·{" "}
                {modeCouleur === "couleur" ? "Couleur" : "Noir & blanc"} » à
                tous les documents.
              </span>
            </div>
          )}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "var(--spacing-2)",
            }}
          >
            <button
              type="button"
              onClick={() => void enregistrerReglage()}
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
              {" Enregistrer le réglage"}
            </button>
            {!aModifications && !enregistrement && (
              <span
                style={{
                  fontSize: "var(--text-sm)",
                  color: "var(--color-text-muted)",
                }}
              >
                À jour — même réglage pour tous les documents
              </span>
            )}
          </div>
        </>
      )}
    </section>
  );
};
