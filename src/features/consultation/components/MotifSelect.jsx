import { useEffect, useRef, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { MOTIFS_PAR_DEFAUT } from "../consultationUtils.js";
import { useFlipDropdown } from "./useFlipDropdown.js";

export const MotifSelect = ({ value, onSelect, motifs, disabled = false }) => {
  const [ouvert, setOuvert] = useState(false);
  const [indexActif, setIndexActif] = useState(0);
  const conteneurRef = useRef(null);
  const champRef = useRef(null);
  const { versLeHaut, hauteurMax } = useFlipDropdown(ouvert, champRef, 260);
  useEffect(() => {
    const onMousedown = (event) => {
      if (
        conteneurRef.current &&
        !conteneurRef.current.contains(event.target)
      ) {
        setOuvert(false);
      }
    };
    document.addEventListener("mousedown", onMousedown);
    return () => document.removeEventListener("mousedown", onMousedown);
  }, []);
  const motifsMappes = motifs.map((motif) => motif.libelle);
  const motifsMappes2 =
    motifsMappes.length > 0 ? motifsMappes : MOTIFS_PAR_DEFAUT;
  const value2 = value.trim().toLowerCase();
  const motifsMappes3 =
    value2 === ""
      ? motifsMappes2
      : motifsMappes2.filter((motif) => motif.toLowerCase().includes(value2));
  const choisir = (libelle) => {
    const motif = motifs.find((motif) => motif.libelle === libelle);
    onSelect(libelle, motif?.motif_id ?? null);
    setOuvert(false);
  };
  return (
    <div
      ref={conteneurRef}
      style={{
        position: "relative",
      }}
    >
      <div
        ref={champRef}
        style={{
          position: "relative",
          display: "flex",
          alignItems: "center",
        }}
      >
        <span
          style={{
            position: "absolute",
            left: 10,
            display: "flex",
            alignItems: "center",
            pointerEvents: "none",
            color: "var(--color-text-faint)",
          }}
        >
          <Search size={14} />
        </span>
        <input
          type="text"
          value={value}
          placeholder="Rechercher un motif…"
          disabled={disabled}
          onChange={(event) => {
            onSelect(event.target.value, null);
            setOuvert(true);
            setIndexActif(0);
          }}
          onFocus={() => {
            if (!disabled) {
              setOuvert(true);
            }
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setOuvert(true);
              setIndexActif((prev) =>
                Math.min(prev + 1, motifsMappes3.length - 1),
              );
            } else {
              if (event.key === "ArrowUp") {
                event.preventDefault();
                setIndexActif((prev) => Math.max(prev - 1, 0));
              } else {
                if (
                  event.key === "Enter" &&
                  ouvert &&
                  motifsMappes3[indexActif]
                ) {
                  event.preventDefault();
                  choisir(motifsMappes3[indexActif]);
                } else {
                  if (event.key === "Escape") {
                    setOuvert(false);
                  }
                }
              }
            }
          }}
          style={{
            width: "100%",
            height: "var(--btn-h-md)",
            padding: "0 30px 0 30px",
            borderRadius: "var(--radius-md)",
            border: "1px solid var(--color-border)",
            background: disabled
              ? "var(--color-surface)"
              : "var(--color-white)",
            color: "var(--color-text)",
            fontSize: "var(--text-md)",
            fontWeight: 500,
            boxSizing: "border-box",
            opacity: disabled ? 0.6 : 1,
            cursor: disabled ? "not-allowed" : "text",
            outline: "none",
          }}
        />
        {!disabled && (
          <ChevronDown
            size={14}
            onClick={() => setOuvert((prev) => !prev)}
            style={{
              position: "absolute",
              right: 10,
              color: "var(--color-text-faint)",
              cursor: "pointer",
              transform: ouvert ? "rotate(180deg)" : "none",
              transition: "transform var(--duration-fast) var(--ease-ui)",
            }}
          />
        )}
      </div>
      {/* Liste dans le flux vers le bas (pousse le contenu, aucune
          superposition, hauteur limitée à la place au-dessus de la
          barre d'actions). Bascule vers le haut en superposition
          uniquement s'il n'y a pas assez de place en bas. */}
      {ouvert && motifsMappes3.length > 0 && (
        <div
          className="dropdown-panel"
          style={{
            width: "100%",
            boxSizing: "border-box",
            ...(versLeHaut
              ? {
                  position: "absolute",
                  left: 0,
                  right: 0,
                  bottom: "calc(100% + 4px)",
                  zIndex: "var(--z-popover)",
                }
              : { marginTop: 4 }),
            maxHeight: hauteurMax,
          }}
        >
          <div className="dropdown-panel__list scroll-thin-auto">
            {motifsMappes3.map((motif, index) => (
              <button
                key={motif}
                type="button"
                className={`dropdown-row dropdown-row--normal${index === indexActif ? " dropdown-row--highlighted" : ""}`}
                onMouseEnter={() => setIndexActif(index)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choisir(motif)}
              >
                {motif}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
