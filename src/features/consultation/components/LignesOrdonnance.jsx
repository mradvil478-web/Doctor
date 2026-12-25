import { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  FileText,
  PenLine,
  Star,
  Trash2,
} from "lucide-react";
import { useToast } from "../../../components/ui/Toast.jsx";
import { LigneOrdonnanceModal } from "./LigneOrdonnanceModal.jsx";
import {
  TYPES_ORDONNANCE,
  borderStyle,
  getClassification,
} from "../consultationUtils.js";
import { formatDesignation, formatQsp } from "../../../utils/prescription.js";

export const LignesOrdonnance = ({
  items,
  onSave,
  onRemove,
  onMove,
  disabled = false,
  favorisSet,
  onToggleFavori,
}) => {
  const toast = useToast();
  const [id, setId] = useState(null);
  const [item, setItem] = useState(null);
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "var(--spacing-2)",
      }}
    >
      {items.length === 0 ? (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "var(--spacing-2)",
            padding: "var(--spacing-6) var(--spacing-4)",
            borderRadius: "var(--radius-lg)",
            border: "2px dashed var(--color-border)",
            background: "var(--color-surface)",
          }}
        >
          <span
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 40,
              height: 40,
              borderRadius: "var(--radius-full)",
              background: "var(--color-white)",
              border: "1px solid var(--color-border-subtle)",
            }}
          >
            <FileText
              size={18}
              style={{
                color: "var(--color-text-faint)",
                opacity: 0.5,
              }}
            />
          </span>
          <span
            style={{
              fontSize: "var(--text-md)",
              fontWeight: 600,
              color: "var(--color-text-faint)",
            }}
          >
            Aucun médicament ajouté
          </span>
          <span
            style={{
              fontSize: "var(--text-sm)",
              color: "var(--color-text-faint)",
              opacity: 0.7,
            }}
          >
            Utilisez la recherche ci-dessus pour ajouter
          </span>
        </div>
      ) : (
        items.map((ligne, index) => {
          const condition = id === ligne.id;
          const resultat = formatQsp(ligne);
          const classification = getClassification(ligne.designation);
          const item = TYPES_ORDONNANCE[classification];
          const ariaPressed = favorisSet.has(ligne.designation);
          const handleClick = () => {
            if (disabled) {
              return;
            }
            if (onToggleFavori(ligne.designation)) {
              toast.success(
                "Favori ajouté",
                `${ligne.designation} apparaîtra en tête de vos médicaments favoris.`,
              );
            } else {
              toast.info(
                "Favori retiré",
                `${ligne.designation} a été retiré de vos favoris.`,
              );
            }
          };
          return (
            <div
              key={ligne.id}
              onMouseEnter={() => setId(ligne.id)}
              onMouseLeave={() =>
                setId((prev) => (prev === ligne.id ? null : prev))
              }
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 2,
                padding: "8px 10px",
                borderRadius: "var(--radius-md)",
                ...borderStyle(
                  condition
                    ? "var(--color-primary)"
                    : "var(--color-border-subtle)",
                ),
                background: "var(--color-surface)",
                opacity: disabled ? 0.7 : 1,
                transition: "border-color 120ms ease",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "var(--spacing-2)",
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
                      display: "flex",
                      alignItems: "baseline",
                      gap: "var(--spacing-2)",
                    }}
                  >
                    <span
                      style={{
                        minWidth: 20,
                        fontWeight: 800,
                        fontSize: "var(--text-sm)",
                        color: "var(--color-primary)",
                        flexShrink: 0,
                      }}
                    >
                      {index + 1}.
                    </span>
                    <span
                      style={{
                        flex: "1 1 auto",
                        minWidth: 0,
                        fontSize: "var(--text-md)",
                        fontWeight: 700,
                        color: "var(--color-text)",
                        overflowWrap: "anywhere",
                      }}
                    >
                      {formatDesignation(ligne)}
                    </span>
                    {classification === "psychotrope" && (
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          padding: "1px 6px",
                          borderRadius: "var(--radius-full)",
                          fontSize: 10,
                          fontWeight: 800,
                          color: item.color,
                          background: item.bg,
                          ...borderStyle(item.border),
                          flexShrink: 0,
                          textTransform: "uppercase",
                          letterSpacing: "0.03em",
                        }}
                      >
                        Psychotrope
                      </span>
                    )}
                    <span
                      style={{
                        flex: "1 1 18px",
                        minWidth: 10,
                        alignSelf: "center",
                        height: 0,
                        borderBottom: "1px dotted var(--color-border)",
                        margin: "0 2px",
                      }}
                    />
                    <span
                      style={{
                        fontSize: "var(--text-sm)",
                        fontWeight: 800,
                        color: "var(--color-primary)",
                        flexShrink: 0,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {resultat}
                    </span>
                  </div>
                  {ligne.posologie && (
                    <div
                      style={{
                        marginLeft: 26,
                        marginTop: 3,
                        fontSize: "var(--text-sm)",
                        fontWeight: 500,
                        color: "var(--color-text-secondary)",
                        fontStyle: "italic",
                        overflowWrap: "anywhere",
                      }}
                    >
                      {ligne.posologie}
                    </div>
                  )}
                  {classification === "psychotrope" && (
                    <div
                      style={{
                        marginLeft: 26,
                        fontSize: 11,
                        fontWeight: 600,
                        color: "var(--color-text-faint)",
                      }}
                    >
                      Ordonnance sécurisée : pensez à activer manuellement les 3
                      souches si nécessaire.
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  aria-pressed={ariaPressed}
                  aria-label={
                    ariaPressed
                      ? `Retirer ${ligne.designation} des favoris`
                      : `Ajouter ${ligne.designation} aux favoris`
                  }
                  title={
                    ariaPressed
                      ? "Retirer des médicaments favoris"
                      : "Ajouter aux médicaments favoris"
                  }
                  disabled={disabled}
                  onClick={handleClick}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 22,
                    height: 22,
                    borderRadius: "var(--radius-sm)",
                    border: "none",
                    background: ariaPressed ? "#fffbeb" : "transparent",
                    color: ariaPressed ? "#b45309" : "var(--color-text-faint)",
                    cursor: disabled ? "not-allowed" : "pointer",
                    flexShrink: 0,
                    opacity: disabled ? 0.4 : 1,
                  }}
                >
                  <Star
                    size={13}
                    fill={ariaPressed ? "currentColor" : "none"}
                  />
                </button>
                {!disabled && (
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 2,
                      flexShrink: 0,
                      opacity: condition ? 1 : 0,
                      transition: "opacity 120ms ease",
                    }}
                  >
                    <button
                      type="button"
                      aria-label="Monter"
                      title="Monter (ordre d'impression)"
                      disabled={index === 0}
                      onClick={() => onMove(ligne.id, -1)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        width: 22,
                        height: 22,
                        borderRadius: "var(--radius-sm)",
                        border: "none",
                        background: "transparent",
                        color: "var(--color-primary)",
                        cursor: index === 0 ? "not-allowed" : "pointer",
                        opacity: index === 0 ? 0.3 : 1,
                      }}
                    >
                      <ChevronUp size={13} />
                    </button>
                    <button
                      type="button"
                      aria-label="Descendre"
                      title="Descendre (ordre d'impression)"
                      disabled={index === items.length - 1}
                      onClick={() => onMove(ligne.id, 1)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        width: 22,
                        height: 22,
                        borderRadius: "var(--radius-sm)",
                        border: "none",
                        background: "transparent",
                        color: "var(--color-primary)",
                        cursor:
                          index === items.length - 1
                            ? "not-allowed"
                            : "pointer",
                        opacity: index === items.length - 1 ? 0.3 : 1,
                      }}
                    >
                      <ChevronDown size={13} />
                    </button>
                    <button
                      type="button"
                      aria-label="Modifier"
                      onClick={() => setItem(ligne)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        width: 22,
                        height: 22,
                        borderRadius: "var(--radius-sm)",
                        border: "none",
                        background: "transparent",
                        color: "var(--color-primary)",
                        cursor: "pointer",
                      }}
                    >
                      <PenLine size={13} />
                    </button>
                    <button
                      type="button"
                      aria-label="Supprimer"
                      onClick={() => onRemove(ligne.id)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        width: 22,
                        height: 22,
                        borderRadius: "var(--radius-sm)",
                        border: "none",
                        background: "transparent",
                        color: "#dc2626",
                        cursor: "pointer",
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </span>
                )}
              </div>
            </div>
          );
        })
      )}
      {item && (
        <LigneOrdonnanceModal
          item={item}
          onClose={() => setItem(null)}
          onSave={(valeur) => {
            onSave(item.id, valeur);
            setItem(null);
          }}
        />
      )}
    </div>
  );
};
