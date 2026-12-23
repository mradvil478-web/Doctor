import { useEffect, useMemo, useRef, useState } from "react";
import { Stethoscope } from "lucide-react";
import { searchDiagnostics } from "../../../services/motifsApi.js";
import { useFlipDropdown } from "./useFlipDropdown.js";

const normaliserTexte = (texte) =>
  texte
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

// Liste de diagnostics en libellés uniquement (aucun code CIM-10).
// Trois modes :
// - autorises : seuls les diagnostics cochés dans « Mes listes » sont proposés
// - specialiteId : les diagnostics de la spécialité du médecin sont proposés
// - sinon : recherche libre dans tout le catalogue (à partir de 2 caractères)
// La saisie libre reste toujours possible.
export const DiagnosticSelect = ({
  value,
  onSelect,
  autorises = [],
  specialiteId = null,
  disabled = false,
}) => {
  const [texte, setTexte] = useState(value);
  const [ouvert, setOuvert] = useState(false);
  const [indexActif, setIndexActif] = useState(0);
  const [lignesAutorisees, setLignesAutorisees] = useState([]);
  const [lignesSpecialite, setLignesSpecialite] = useState([]);
  const [lignesRecherche, setLignesRecherche] = useState([]);
  const [recherche, setRecherche] = useState(false);
  const conteneurRef = useRef(null);
  const annulationRef = useRef(null);
  const champRef = useRef(null);
  const { versLeHaut, hauteurMax } = useFlipDropdown(ouvert, champRef, 280);
  const aAutorises = autorises.length > 0;
  const cleAutorises = autorises.join("|");

  useEffect(() => {
    setTexte(value);
  }, [value]);

  useEffect(() => {
    if (!aAutorises) {
      setLignesAutorisees([]);
      return;
    }
    let annule = false;
    searchDiagnostics({ actif: true, limit: 1000 })
      .then((resultat) => {
        if (!annule) {
          setLignesAutorisees(resultat.rows);
        }
      })
      .catch(() => {
        if (!annule) {
          setLignesAutorisees([]);
        }
      });
    return () => {
      annule = true;
    };
  }, [aAutorises, cleAutorises]);

  useEffect(() => {
    if (aAutorises || !specialiteId) {
      setLignesSpecialite([]);
      return;
    }
    let annule = false;
    searchDiagnostics({ specialiteId, actif: true, limit: 500 })
      .then((resultat) => {
        if (!annule) {
          setLignesSpecialite(resultat.rows);
        }
      })
      .catch(() => {
        if (!annule) {
          setLignesSpecialite([]);
        }
      });
    return () => {
      annule = true;
    };
  }, [aAutorises, specialiteId]);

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
      annulationRef.current?.();
    },
    [],
  );

  const chargerActes = (nouveauTexte) => {
    setTexte(nouveauTexte);
    setOuvert(true);
    setIndexActif(0);
    onSelect(nouveauTexte, null);
    annulationRef.current?.();
    if (aAutorises || specialiteId) {
      setLignesRecherche([]);
      setRecherche(false);
      return;
    }
    if (nouveauTexte.trim().length < 2) {
      setLignesRecherche([]);
      setRecherche(false);
      return;
    }
    setRecherche(true);
    let annule = false;
    const timer = setTimeout(async () => {
      try {
        const resultat = await searchDiagnostics({
          q: nouveauTexte.trim(),
          actif: true,
          limit: 50,
        });
        if (!annule) {
          setLignesRecherche(resultat.rows);
          setRecherche(false);
        }
      } catch {
        if (!annule) {
          setLignesRecherche([]);
          setRecherche(false);
        }
      }
    }, 300);
    annulationRef.current = () => {
      annule = true;
      clearTimeout(timer);
    };
  };

  const diagnosticsAutorises = useMemo(() => {
    if (!aAutorises) {
      return [];
    }
    const ensemble = new Set(autorises);
    return lignesAutorisees.filter((ligne) =>
      ensemble.has(ligne.diagnostic_id),
    );
  }, [lignesAutorisees, cleAutorises, aAutorises]);

  const texteNormalise = normaliserTexte(texte);
  const listeBase = aAutorises
    ? diagnosticsAutorises
    : specialiteId
      ? lignesSpecialite
      : lignesRecherche;
  const listeAffichee =
    texteNormalise === ""
      ? listeBase
      : listeBase.filter(
          (diagnostic) =>
            normaliserTexte(diagnostic.libelle).includes(texteNormalise) ||
            normaliserTexte(diagnostic.nom_specialite ?? "").includes(
              texteNormalise,
            ),
        );
  const afficherSpecialite =
    new Set(listeAffichee.map((diagnostic) => diagnostic.nom_specialite))
      .size > 1;
  const aucunResultat =
    ouvert &&
    !recherche &&
    texteNormalise !== "" &&
    listeAffichee.length === 0 &&
    (aAutorises || specialiteId || texte.trim().length >= 2);

  const choisir = (diagnostic) => {
    setTexte(diagnostic.libelle);
    setOuvert(false);
    onSelect(diagnostic.libelle, diagnostic.diagnostic_id);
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
              : specialiteId
                ? "Choisir un diagnostic de votre spécialité…"
                : "Rechercher un diagnostic…"
          }
          disabled={disabled}
          onChange={(event) => chargerActes(event.target.value)}
          onFocus={() => {
            if (
              !disabled &&
              (aAutorises || specialiteId || lignesRecherche.length > 0)
            ) {
              setOuvert(true);
            }
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setOuvert(true);
              setIndexActif((prev) =>
                Math.min(prev + 1, listeAffichee.length - 1),
              );
            } else {
              if (event.key === "ArrowUp") {
                event.preventDefault();
                setIndexActif((prev) => Math.max(prev - 1, 0));
              } else {
                if (event.key === "Enter" && ouvert && listeAffichee[indexActif]) {
                  event.preventDefault();
                  choisir(listeAffichee[indexActif]);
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
      {/* Liste dans le flux vers le bas (pousse le contenu, aucune
          superposition, hauteur limitée à la place au-dessus de la
          barre d'actions). Bascule vers le haut en superposition
          uniquement s'il n'y a pas assez de place en bas. */}
      {ouvert && listeAffichee.length > 0 && (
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
            {listeAffichee.map((diagnostic, index) => (
              <button
                key={diagnostic.diagnostic_id}
                type="button"
                className={`dropdown-row dropdown-row--normal${index === indexActif ? " dropdown-row--highlighted" : ""}`}
                onMouseEnter={() => setIndexActif(index)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choisir(diagnostic)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--spacing-2)",
                  textAlign: "left",
                }}
              >
                <span
                  style={{
                    flex: 1,
                    minWidth: 0,
                  }}
                >
                  {diagnostic.libelle}
                </span>
                {afficherSpecialite && diagnostic.nom_specialite && (
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 600,
                      color: "var(--color-text-faint)",
                      flexShrink: 0,
                      maxWidth: 150,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {diagnostic.nom_specialite}
                  </span>
                )}
                {diagnostic.est_mdo && (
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
                {"Aucun diagnostic de votre liste pour « "}
                {texte}
                {" » — la saisie libre reste possible."}
              </>
            ) : specialiteId ? (
              <>
                {"Aucun diagnostic de cette spécialité pour « "}
                {texte}
                {" » — la saisie libre reste possible."}
              </>
            ) : (
              <>
                {"Aucun diagnostic trouvé pour « "}
                {texte}
                {" »"}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
