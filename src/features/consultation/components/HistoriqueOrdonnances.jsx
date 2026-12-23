import { useEffect, useState } from "react";
import {
  ChevronDown,
  Clock,
  FileText,
  PanelRightClose,
  PanelRightOpen,
  RotateCcw,
} from "lucide-react";
import { formatDateCourte } from "../consultationUtils.js";
import { formatDesignation, formatQsp } from "../../../utils/prescription.js";

export function HistoriqueOrdonnances({ history, onRenew, isOpen, onToggle }) {
  const [id, setId] = useState(null);
  useEffect(() => {
    setId((prev) => {
      return prev && history.some((item) => item.id === prev)
        ? prev
        : (history[0]?.id ?? null);
    });
  }, [history]);
  return isOpen ? (
    <div
      style={{
        width: 340,
        flexShrink: 0,
        display: "flex",
        flexDirection: "column",
        borderLeft: "1px solid var(--color-border-subtle)",
        background: "var(--color-surface)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "var(--spacing-2)",
          padding: "var(--spacing-3)",
          borderBottom: "1px solid var(--color-border-subtle)",
          flexShrink: 0,
        }}
      >
        <Clock
          size={14}
          style={{
            color: "var(--color-primary)",
            flexShrink: 0,
          }}
        />
        <span
          style={{
            flex: 1,
            fontSize: "var(--text-sm)",
            fontWeight: 700,
            color: "var(--color-text)",
          }}
        >
          Historique ordonnances
        </span>
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            minWidth: 20,
            height: 20,
            borderRadius: "var(--radius-full)",
            background: "var(--color-primary)",
            color: "var(--color-white)",
            fontSize: 11,
            fontWeight: 800,
            padding: "0 6px",
          }}
        >
          {history.length}
        </span>
        <button
          type="button"
          onClick={onToggle}
          aria-label="Fermer l’historique des ordonnances"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 28,
            height: 28,
            borderRadius: "var(--radius-sm)",
            border: "none",
            background: "transparent",
            color: "var(--color-text-faint)",
            cursor: "pointer",
          }}
        >
          <PanelRightClose size={14} />
        </button>
      </div>
      <div
        style={{
          padding: "6px 12px",
          fontSize: 11,
          color: "var(--color-text-muted)",
          borderBottom: "1px solid var(--color-border-subtle)",
          flexShrink: 0,
        }}
      >
        Cliquez sur une ordonnance pour afficher tous ses médicaments.
      </div>
      <div
        className="scroll-thin-auto"
        style={{
          flex: "1 1 0%",
          minHeight: 0,
          overflowY: "auto",
          overflowX: "hidden",
          padding: "var(--spacing-2)",
        }}
      >
        {history.length === 0 ? (
          <div
            style={{
              padding: "var(--spacing-6) var(--spacing-2)",
              textAlign: "center",
              fontSize: "var(--text-sm)",
              color: "var(--color-text-faint)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "var(--spacing-2)",
            }}
          >
            <Clock
              size={24}
              style={{
                opacity: 0.2,
              }}
            />
            <span>Aucune ordonnance antérieure.</span>
          </div>
        ) : (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "var(--spacing-2)",
            }}
          >
            {history.map((item) => {
              const ariaExpanded = id === item.id;
              const ariaControls = `ordo-history-${item.id}`;
              const nbLignes = item.lignes.length;
              return (
                <article
                  key={item.id}
                  style={{
                    borderRadius: "var(--radius-md)",
                    background: "var(--color-white)",
                    border: `1px solid ${ariaExpanded ? "var(--color-primary-border, var(--color-primary))" : "var(--color-border-subtle)"}`,
                    overflow: "hidden",
                    transition: "border-color 120ms ease",
                  }}
                >
                  <button
                    type="button"
                    aria-expanded={ariaExpanded}
                    aria-controls={ariaControls}
                    onClick={() => setId(ariaExpanded ? null : item.id)}
                    style={{
                      width: "100%",
                      display: "block",
                      textAlign: "left",
                      padding: "10px",
                      border: "none",
                      background: "transparent",
                      fontFamily: "inherit",
                      cursor: "pointer",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "var(--spacing-2)",
                      }}
                    >
                      <FileText
                        size={13}
                        style={{
                          color: "var(--color-primary)",
                          flexShrink: 0,
                        }}
                      />
                      <span
                        style={{
                          fontSize: "var(--text-sm)",
                          fontWeight: 800,
                          color: "var(--color-text)",
                          flexShrink: 0,
                        }}
                      >
                        {formatDateCourte(item.date)}
                      </span>
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          minWidth: 18,
                          height: 18,
                          borderRadius: "var(--radius-full)",
                          background: "var(--color-primary-subtle, #eff6ff)",
                          color: "var(--color-primary)",
                          fontSize: 10,
                          fontWeight: 800,
                          padding: "0 5px",
                          flexShrink: 0,
                        }}
                      >
                        {nbLignes}
                      </span>
                      <span
                        style={{
                          flex: 1,
                          minWidth: 0,
                          fontSize: 11,
                          fontWeight: 600,
                          color: "var(--color-text-faint)",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                          textAlign: "right",
                        }}
                      >
                        {item.medecinNom}
                      </span>
                      <ChevronDown
                        size={14}
                        style={{
                          color: "var(--color-text-faint)",
                          flexShrink: 0,
                          transform: ariaExpanded ? "rotate(180deg)" : "none",
                          transition: "transform 150ms ease",
                        }}
                      />
                    </div>
                    <div
                      style={{
                        marginTop: 4,
                        fontSize: 11,
                        fontWeight: 700,
                        color: "var(--color-text-secondary)",
                        overflowWrap: "anywhere",
                      }}
                    >
                      {item.note || "Ordonnance"}
                      {" · "}
                      {nbLignes}
                      {" médicament"}
                      {nbLignes > 1 ? "s" : ""}
                    </div>
                    {!ariaExpanded && (
                      <div
                        style={{
                          marginTop: 3,
                          fontSize: 10,
                          color: "var(--color-text-faint)",
                          fontStyle: "italic",
                        }}
                      >
                        Cliquez pour afficher le détail
                      </div>
                    )}
                  </button>
                  {ariaExpanded && (
                    <div
                      id={ariaControls}
                      role="region"
                      aria-label={`Médicaments de l’ordonnance ${item.note || formatDateCourte(item.date)}`}
                      style={{
                        padding: "4px 10px 10px",
                        borderTop: "1px solid var(--color-border-subtle)",
                        background: "var(--color-surface)",
                      }}
                    >
                      {nbLignes === 0 ? (
                        <div
                          style={{
                            padding: "var(--spacing-3)",
                            textAlign: "center",
                            fontSize: "var(--text-sm)",
                            color: "var(--color-text-faint)",
                            fontStyle: "italic",
                          }}
                        >
                          Aucune ligne enregistrée.
                        </div>
                      ) : (
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "var(--spacing-2)",
                          }}
                        >
                          {item.lignes.map((ligne, index) => (
                            <div
                              key={`${item.id}-${index}`}
                              style={{
                                paddingTop: index ? "var(--spacing-2)" : 0,
                                borderTop: index
                                  ? "1px dashed var(--color-border-subtle)"
                                  : "none",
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
                                    minWidth: 18,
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
                                    fontSize: "var(--text-sm)",
                                    fontWeight: 700,
                                    color: "var(--color-text)",
                                    overflowWrap: "anywhere",
                                  }}
                                >
                                  {formatDesignation(ligne)}
                                </span>
                                <span
                                  style={{
                                    flex: "1 1 8px",
                                    minWidth: 8,
                                    alignSelf: "center",
                                    height: 0,
                                    borderBottom:
                                      "1px dotted var(--color-border)",
                                  }}
                                />
                                <span
                                  style={{
                                    flexShrink: 0,
                                    fontSize: "var(--text-sm)",
                                    fontWeight: 800,
                                    color: "var(--color-primary)",
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  {formatQsp(ligne)}
                                </span>
                              </div>
                              {ligne.posologie && (
                                <div
                                  style={{
                                    marginLeft: 24,
                                    marginTop: 2,
                                    fontSize: 12,
                                    fontWeight: 500,
                                    color: "var(--color-text-secondary)",
                                    fontStyle: "italic",
                                    overflowWrap: "anywhere",
                                  }}
                                >
                                  {ligne.posologie}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "flex-end",
                          marginTop: "var(--spacing-3)",
                          paddingTop: "var(--spacing-2)",
                          borderTop: "1px solid var(--color-border-subtle)",
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => onRenew(item)}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 5,
                            height: "var(--btn-h-sm)",
                            padding: "0 var(--spacing-2)",
                            borderRadius: "var(--radius-md)",
                            border: "1px solid var(--color-border)",
                            background: "var(--color-white)",
                            color: "var(--color-text-secondary)",
                            fontFamily: "inherit",
                            fontSize: 11,
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          <RotateCcw size={12} />
                          {" Renouveler"}
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  ) : (
    <div
      onClick={onToggle}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          onToggle();
        }
      }}
      aria-label="Ouvrir l’historique des ordonnances"
      style={{
        width: 40,
        flexShrink: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        borderLeft: "1px solid var(--color-border-subtle)",
        background: "var(--color-surface)",
        cursor: "pointer",
        userSelect: "none",
      }}
    >
      <div
        style={{
          padding: "var(--spacing-3) 0",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "var(--spacing-2)",
        }}
      >
        <PanelRightOpen
          size={16}
          style={{
            color: "var(--color-text-faint)",
          }}
        />
        <span
          style={{
            writingMode: "vertical-rl",
            textOrientation: "mixed",
            fontSize: "var(--text-sm)",
            fontWeight: 700,
            color: "var(--color-text-secondary)",
          }}
        >
          Ordonnances ({history.length})
        </span>
      </div>
    </div>
  );
}
