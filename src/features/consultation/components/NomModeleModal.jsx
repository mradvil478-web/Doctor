import { useEffect, useRef, useState } from "react";
import { Save, X } from "lucide-react";
import { ChampLabel } from "./Badges.jsx";
import { getInputStyle } from "../consultationUtils.js";

export const NomModeleModal = ({
  items,
  onSave,
  onClose,
  unitSingular = "analyse",
  unitPlural = "analyses",
  includedTitle = "Analyses incluses",
}) => {
  const [nomModele, setNomModele] = useState("");
  const inputRef = useRef(null);
  useEffect(() => {
    inputRef.current?.focus();
  }, []);
  const handleClick = () => {
    const nomModele2 = nomModele.trim();
    if (nomModele2) {
      onSave(nomModele2);
    }
  };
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
            <Save
              size={16}
              style={{
                color: "var(--color-primary)",
              }}
            />
          </span>
          <div
            style={{
              flex: 1,
            }}
          >
            <div
              style={{
                fontSize: "var(--text-md)",
                fontWeight: 800,
                color: "var(--color-text)",
              }}
            >
              Enregistrer comme modèle
            </div>
            <div
              style={{
                fontSize: "var(--text-sm)",
                color: "var(--color-text-faint)",
                marginTop: 1,
              }}
            >
              {items.length} {items.length > 1 ? unitPlural : unitSingular}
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
            gap: "var(--spacing-4)",
          }}
        >
          <div>
            <ChampLabel>
              {"Nom du modèle "}
              <span
                style={{
                  color: "var(--color-danger)",
                }}
              >
                *
              </span>
            </ChampLabel>
            <input
              ref={inputRef}
              type="text"
              value={nomModele}
              onChange={(event) => setNomModele(event.target.value)}
              placeholder="Ex : Bilan diabète trimestriel…"
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  handleClick();
                }
              }}
              style={getInputStyle(false)}
            />
          </div>
          <div>
            <div
              style={{
                fontSize: "var(--text-sm)",
                fontWeight: 700,
                color: "var(--color-text-secondary)",
                marginBottom: "var(--spacing-2)",
              }}
            >
              {includedTitle}
            </div>
            <div
              className="scroll-thin-auto"
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "var(--spacing-1)",
                maxHeight: 200,
                overflowY: "auto",
              }}
            >
              {items.map((item, index) => (
                <div
                  key={`${item}-${index}`}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "var(--spacing-1)",
                    padding: "4px 8px",
                    borderRadius: "var(--radius-sm)",
                    background: "var(--color-surface)",
                    fontSize: "var(--text-sm)",
                    fontWeight: 600,
                  }}
                >
                  <span
                    style={{
                      minWidth: 16,
                      fontWeight: 800,
                      fontSize: "var(--text-sm)",
                      color: "var(--color-primary)",
                    }}
                  >
                    {index + 1}.
                  </span>
                  <span
                    style={{
                      flex: 1,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      color: "#1e293b",
                    }}
                  >
                    {item}
                  </span>
                </div>
              ))}
            </div>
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
            disabled={!nomModele.trim()}
            style={{
              height: "var(--btn-h-md)",
              padding: "0 var(--spacing-4)",
              borderRadius: "var(--radius-md)",
              border: "none",
              background: nomModele.trim()
                ? "var(--color-primary)"
                : "var(--color-border)",
              color: "var(--color-white)",
              fontFamily: "inherit",
              fontWeight: 700,
              fontSize: "var(--text-base)",
              cursor: nomModele.trim() ? "pointer" : "not-allowed",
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
