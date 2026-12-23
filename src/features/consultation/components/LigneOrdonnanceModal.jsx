import { useEffect, useRef, useState } from "react";
import { PenLine, Save, X } from "lucide-react";
import { ChampLabel } from "./Badges.jsx";
import {
  UNITES_DUREE,
  getInputStyle,
  getTextareaStyle,
  strongBorderStyle,
} from "../consultationUtils.js";
import {
  getFormeFromDesignation,
  getPosologiesSuggerees,
} from "../../../utils/posologies.js";
import { formatQsp } from "../../../utils/prescription.js";

const DUREES_RAPIDES = [
  {
    label: "7 jours",
    duree: "7",
    unite: "jours",
  },
  {
    label: "14 jours",
    duree: "14",
    unite: "jours",
  },
  {
    label: "1 mois",
    duree: "1",
    unite: "mois",
  },
  {
    label: "3 mois",
    duree: "3",
    unite: "mois",
  },
];

const chipStyle = {
  padding: "3px 9px",
  borderRadius: "var(--radius-full)",
  border: "1px solid var(--color-border)",
  background: "var(--color-white)",
  color: "var(--color-text-secondary)",
  fontFamily: "inherit",
  fontSize: 11,
  fontWeight: 700,
  cursor: "pointer",
  whiteSpace: "nowrap",
};

export const LigneOrdonnanceModal = ({ item, onSave, onClose }) => {
  const [duree, setDuree] = useState(() => {
    const duree = item.duree.trim();
    return duree !== "" ? duree : String(Math.max(1, item.quantite || 1));
  });
  const [value, setValue] = useState(() =>
    item.duree.trim() === ""
      ? "boite"
      : item.uniteDuree === "mois"
        ? "mois"
        : "jours",
  );
  const [posologie, setPosologie] = useState(item.posologie);
  const forme = (
    item.forme ||
    getFormeFromDesignation(item.designation) ||
    ""
  ).trim();
  const posologiesSuggerees = getPosologiesSuggerees(forme || item.designation);
  const inputRef = useRef(null);
  useEffect(() => {
    inputRef.current?.focus();
  }, []);
  const duree2 = Math.max(1, parseInt(duree, 10) || 1);
  const estBoite = value !== "boite";
  const handleClick = () =>
    onSave({
      duree: estBoite ? String(duree2) : "",
      uniteDuree: estBoite ? value : "jours",
      posologie: posologie.trim(),
      quantite: estBoite ? 1 : duree2,
      uniteQuantite: "boîte",
    });
  const resultat = formatQsp({
    duree: estBoite ? String(duree2) : "",
    uniteDuree: estBoite ? value : "jours",
    quantite: estBoite ? 1 : duree2,
    uniteQuantite: "boîte",
  });
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "var(--spacing-4)",
      }}
    >
      <div
        onClick={onClose}
        style={{
          position: "absolute",
          inset: 0,
          background: "rgba(0,0,0,0.4)",
          backdropFilter: "blur(2px)",
        }}
      />
      <div
        style={{
          position: "relative",
          width: "100%",
          maxWidth: 440,
          background: "var(--color-white)",
          borderRadius: "var(--radius-xl, 16px)",
          boxShadow: "var(--shadow-xl)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "var(--spacing-3)",
            padding: "var(--spacing-4)",
            borderBottom: "1px solid var(--color-border-subtle)",
          }}
        >
          <span
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 36,
              height: 36,
              borderRadius: "var(--radius-md)",
              background: "var(--color-primary-subtle, #eff6ff)",
              border: "1px solid var(--color-primary-border, #bfdbfe)",
              flexShrink: 0,
            }}
          >
            <PenLine
              size={16}
              style={{
                color: "var(--color-primary)",
              }}
            />
          </span>
          <div
            style={{
              flex: 1,
              minWidth: 0,
            }}
          >
            <div
              style={{
                fontSize: "var(--text-md)",
                fontWeight: 800,
                color: "var(--color-text)",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {item.designation}
            </div>
            <div
              style={{
                fontSize: "var(--text-sm)",
                color: "var(--color-text-faint)",
                marginTop: 1,
              }}
            >
              Modifier la prescription
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 32,
              height: 32,
              borderRadius: "var(--radius-sm)",
              border: "none",
              background: "transparent",
              color: "var(--color-text-faint)",
              cursor: "pointer",
            }}
          >
            <X size={16} />
          </button>
        </div>
        <div
          style={{
            padding: "var(--spacing-4)",
            display: "flex",
            flexDirection: "column",
            gap: "var(--spacing-3)",
          }}
        >
          <div>
            <ChampLabel>Quantité / durée</ChampLabel>
            <div
              style={{
                display: "flex",
                gap: 6,
              }}
            >
              <input
                ref={inputRef}
                type="number"
                inputMode="numeric"
                min={1}
                value={duree}
                onChange={(event) => setDuree(event.target.value)}
                placeholder="1"
                aria-label="Quantité ou durée"
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    handleClick();
                  }
                }}
                style={{
                  ...getInputStyle(false),
                  width: 76,
                  flexShrink: 0,
                  padding: "0 8px",
                  textAlign: "center",
                }}
              />
              <div
                role="group"
                aria-label="Unité de prescription"
                style={{
                  flex: 1,
                  minWidth: 0,
                  display: "flex",
                  gap: 4,
                }}
              >
                {UNITES_DUREE.map((item) => {
                  const ariaPressed = value === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      aria-pressed={ariaPressed}
                      onClick={() => setValue(item.value)}
                      style={{
                        flex: 1,
                        minWidth: 0,
                        height: "var(--btn-h-md)",
                        borderRadius: "var(--radius-md)",
                        ...strongBorderStyle(
                          ariaPressed
                            ? "var(--color-primary)"
                            : "var(--color-border)",
                        ),
                        background: ariaPressed
                          ? "var(--color-primary-subtle, #eff6ff)"
                          : "var(--color-white)",
                        color: ariaPressed
                          ? "var(--color-primary)"
                          : "var(--color-text-secondary)",
                        fontFamily: "inherit",
                        fontWeight: 800,
                        fontSize: "var(--text-sm)",
                        letterSpacing: "0.02em",
                        cursor: "pointer",
                        transition: "all 120ms ease",
                      }}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "var(--spacing-2)",
                marginTop: 6,
              }}
            >
              <div
                style={{
                  display: "flex",
                  gap: 4,
                  flexWrap: "wrap",
                }}
              >
                {DUREES_RAPIDES.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      setDuree(item.duree);
                      setValue(item.unite === "mois" ? "mois" : "jours");
                    }}
                    style={chipStyle}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <span
                style={{
                  flexShrink: 0,
                  fontSize: 11,
                  fontWeight: 800,
                  color: "var(--color-primary)",
                  whiteSpace: "nowrap",
                }}
              >
                {resultat}
              </span>
            </div>
          </div>
          <div>
            <ChampLabel>
              Posologie{forme ? ` — suggestions (${forme.toLowerCase()})` : ""}
            </ChampLabel>
            <div
              style={{
                display: "flex",
                gap: 4,
                flexWrap: "wrap",
                marginBottom: 6,
              }}
            >
              {posologiesSuggerees.map((posologiesSuggeree) => (
                <button
                  key={posologiesSuggeree}
                  type="button"
                  onClick={() => setPosologie(posologiesSuggeree)}
                  style={chipStyle}
                >
                  {posologiesSuggeree}
                </button>
              ))}
            </div>
            <textarea
              value={posologie}
              onChange={(event) => setPosologie(event.target.value)}
              rows={3}
              placeholder="Ex : 1 Cp le matin"
              style={getTextareaStyle(false)}
            />
          </div>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
            gap: "var(--spacing-2)",
            padding: "var(--spacing-3) var(--spacing-4)",
            borderTop: "1px solid var(--color-border-subtle)",
            background: "var(--color-surface)",
          }}
        >
          <button
            type="button"
            onClick={onClose}
            style={{
              height: "var(--btn-h-md)",
              padding: "0 var(--spacing-4)",
              borderRadius: "var(--radius-md)",
              border: "1px solid var(--color-border)",
              background: "var(--color-white)",
              color: "var(--color-text-secondary)",
              fontFamily: "inherit",
              fontWeight: 600,
              fontSize: "var(--text-base)",
              cursor: "pointer",
            }}
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={handleClick}
            style={{
              height: "var(--btn-h-md)",
              padding: "0 var(--spacing-4)",
              borderRadius: "var(--radius-md)",
              border: "none",
              background: "var(--color-primary)",
              color: "var(--color-white)",
              fontFamily: "inherit",
              fontWeight: 700,
              fontSize: "var(--text-base)",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "var(--spacing-2)",
            }}
          >
            <Save size={14} />
            Enregistrer
          </button>
        </div>
      </div>
    </div>
  );
};
