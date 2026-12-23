import { useEffect, useMemo, useRef, useState } from "react";
import { Stethoscope } from "lucide-react";
import { searchActes } from "../../../services/motifsApi.js";

export const DiagnosticSelect = ({
  value,
  onSelect,
  autorises = [],
  disabled = false,
}) => {
  const [texte, setTexte] = useState(value);
  const [ouvert, setOuvert] = useState(false);
  const [indexActif, setIndexActif] = useState(0);
  const [lignes, setLignes] = useState([]);
  const [recherche, setRecherche] = useState(false);
  const conteneurRef = useRef(null);
  const valeurRef = useRef(null);
  const texte2 = autorises.join("|");
  const [lignes2, setLignes2] = useState([]);
  const aAutorises = autorises.length > 0;
  useEffect(() => {
    setTexte(value);
  }, [value]);
  useEffect(() => {
    if (!aAutorises) {
      setLignes2([]);
      return;
    }
    let annule = false;
    searchActes({
      actif: true,
      limit: 1000,
    })
      .then((resultat) => {
        if (!annule) {
          setLignes2(resultat.rows);
        }
      })
      .catch(() => {
        if (!annule) {
          setLignes2([]);
        }
      });
    return () => {
      annule = true;
    };
  }, [aAutorises, texte2]);
  const diagnosticsAutorises = useMemo(() => {
    if (!aAutorises) {
      return [];
    }
    const ensemble = new Set(autorises);
    return lignes2.filter((ligne) => ensemble.has(ligne.code_cim10));
  }, [lignes2, texte2, aAutorises]);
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
  useEffect(
    () => () => {
      valeurRef.current?.();
    },
    [],
  );
  const chargerActes = (texte) => {
    setTexte(texte);
    setOuvert(true);
    setIndexActif(0);
    onSelect(texte, null);
    valeurRef.current?.();
    if (aAutorises) {
      setLignes([]);
      setRecherche(false);
      return;
    }
    if (texte.trim().length < 2) {
      setLignes([]);
      setRecherche(false);
      return;
    }
    setRecherche(true);
    let annule = false;
    const timer = setTimeout(async () => {
      try {
        const actes2 = await searchActes({
          q: texte.trim(),
          actif: true,
          limit: 50,
        });
        if (!annule) {
          setLignes(actes2.rows);
          setRecherche(false);
        }
      } catch {
        if (!annule) {
          setLignes([]);
          setRecherche(false);
        }
      }
    }, 300);
    valeurRef.current = () => {
      annule = true;
      clearTimeout(timer);
    };
  };
  const choisir = (valeur) => {
    const texte = `${valeur.code_cim10} — ${valeur.libelle_court}`;
    setTexte(texte);
    setOuvert(false);
    onSelect(texte, valeur.cim10_id);
  };
  const texte3 = texte
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  const diagnosticsAutorises2 = aAutorises
    ? texte3 === ""
      ? diagnosticsAutorises
      : diagnosticsAutorises.filter(
          (diagnosticsAutorise) =>
            diagnosticsAutorise.code_cim10.toLowerCase().includes(texte3) ||
            diagnosticsAutorise.libelle_court
              .normalize("NFD")
              .replace(/[\u0300-\u036f]/g, "")
              .toLowerCase()
              .includes(texte3),
        )
    : lignes;
  const aucunResultat = aAutorises
    ? ouvert && texte3 !== "" && diagnosticsAutorises2.length === 0
    : ouvert && !recherche && texte.trim().length >= 2 && lignes.length === 0;
  return (
    <div
      ref={conteneurRef}
      style={{
        position: "relative",
      }}
    >
      <div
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
          {recherche ? (
            <span
              style={{
                fontSize: 11,
                color: "var(--color-primary)",
              }}
            >
              …
            </span>
          ) : (
            <Stethoscope size={14} />
          )}
        </span>
        <input
          type="text"
          value={texte}
          placeholder={
            aAutorises
              ? "Choisir un diagnostic de votre liste…"
              : "Rechercher un diagnostic CIM-10…"
          }
          disabled={disabled}
          onChange={(event) => chargerActes(event.target.value)}
          onFocus={() => {
            if (!disabled && (aAutorises || lignes.length > 0)) {
              setOuvert(true);
            }
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setOuvert(true);
              setIndexActif((prev) =>
                Math.min(prev + 1, diagnosticsAutorises2.length - 1),
              );
            } else {
              if (event.key === "ArrowUp") {
                event.preventDefault();
                setIndexActif((prev) => Math.max(prev - 1, 0));
              } else {
                if (
                  event.key === "Enter" &&
                  ouvert &&
                  diagnosticsAutorises2[indexActif]
                ) {
                  event.preventDefault();
                  choisir(diagnosticsAutorises2[indexActif]);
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
      </div>
      {ouvert && diagnosticsAutorises2.length > 0 && (
        <div
          className="dropdown-panel"
          style={{
            position: "absolute",
            top: "calc(100% + 4px)",
            left: 0,
            right: 0,
            zIndex: "var(--z-popover)",
            maxHeight: 280,
          }}
        >
          <div className="dropdown-panel__list scroll-thin-auto">
            {diagnosticsAutorises2.map((diagnosticsAutorise, index) => (
              <button
                key={diagnosticsAutorise.cim10_id}
                type="button"
                className={`dropdown-row dropdown-row--normal${index === indexActif ? " dropdown-row--highlighted" : ""}`}
                onMouseEnter={() => setIndexActif(index)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choisir(diagnosticsAutorise)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--spacing-2)",
                  textAlign: "left",
                }}
              >
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    color: "var(--color-primary)",
                    fontFamily: "var(--font-mono)",
                    flexShrink: 0,
                  }}
                >
                  {diagnosticsAutorise.code_cim10}
                </span>
                <span
                  style={{
                    flex: 1,
                    minWidth: 0,
                  }}
                >
                  {diagnosticsAutorise.libelle_court}
                </span>
                {diagnosticsAutorise.est_mdo && (
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 800,
                      color: "#dc2626",
                      background: "#fef2f2",
                      border: "1px solid #fecaca",
                      borderRadius: "var(--radius-sm)",
                      padding: "1px 5px",
                      flexShrink: 0,
                    }}
                  >
                    MDO
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
      {aucunResultat && (
        <div
          className="dropdown-panel"
          style={{
            position: "absolute",
            top: "calc(100% + 4px)",
            left: 0,
            right: 0,
            zIndex: "var(--z-popover)",
          }}
        >
          <div
            style={{
              padding: "10px 12px",
              fontSize: "var(--text-sm)",
              color: "var(--color-text-faint)",
              textAlign: "center",
            }}
          >
            {aAutorises ? (
              <>
                {"Aucun diagnostic de votre liste pour «\xA0"}
                {texte}
                {"\xA0» — la saisie libre reste possible."}
              </>
            ) : (
              <>
                {"Aucun diagnostic trouvé pour «\xA0"}
                {texte}
                {"\xA0»"}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
