import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Package, Search, Star, Trash2 } from "lucide-react";
import { useToast } from "../../../components/ui/Toast.jsx";
import {
  TYPES_ORDONNANCE,
  borderStyle,
  getClassification,
  normaliserLibelle,
} from "../consultationUtils.js";

export const MedicamentSearch = ({
  designations,
  onAdd,
  onAddModele,
  modeles,
  onDeleteModele,
  disabled = false,
  catalogue,
  favoris,
  onToggleFavori,
}) => {
  const toast = useToast();
  const [texte, setTexte] = useState("");
  const [ariaExpanded, setAriaExpanded] = useState(false);
  const [position, setPosition] = useState(0);
  const [id, setId] = useState(null);
  const conteneurRef = useRef(null);
  useEffect(() => {
    const onMousedown = (event) => {
      if (
        conteneurRef.current &&
        !conteneurRef.current.contains(event.target)
      ) {
        setAriaExpanded(false);
      }
    };
    document.addEventListener("mousedown", onMousedown);
    return () => document.removeEventListener("mousedown", onMousedown);
  }, []);
  const resultat = normaliserLibelle(texte);
  const correspond = (texte) =>
    resultat === "" || normaliserLibelle(texte).includes(resultat);
  const modelesFiltres = modeles.filter((modele) =>
    modele.lignes.some((ligne) => !designations.includes(ligne.designation))
      ? correspond(modele.name) ||
        modele.lignes.some((ligne) => correspond(ligne.designation))
      : false,
  );
  const catalogue2 = catalogue ?? [];
  const ensemble = useMemo(
    () => new Set(catalogue2.map((item) => item.name)),
    [catalogue2],
  );
  const ensemble2 = useMemo(() => new Set(favoris), [favoris]);
  const favorisFiltres = useMemo(
    () => favoris.filter((item) => ensemble.has(item)),
    [favoris, ensemble],
  );
  const catalogueFiltresMappes = useMemo(
    () =>
      catalogue2
        .filter(
          (item) =>
            !designations.includes(item.name) &&
            (resultat === "" ||
              normaliserLibelle(item.searchText ?? item.name).includes(
                resultat,
              )),
        )
        .map((item) => item.name),
    [catalogue2, designations, resultat],
  );
  const favorisFiltres2 = useMemo(
    () => (resultat === "" ? favorisFiltres.slice(0, 12) : []),
    [resultat, favorisFiltres],
  );
  const catalogueFiltresMappesFiltres = useMemo(
    () =>
      resultat === ""
        ? catalogueFiltresMappes
            .filter((item) => !ensemble2.has(item))
            .slice(0, Math.max(0, 12 - favorisFiltres2.length))
        : catalogueFiltresMappes.slice(0, 40),
    [resultat, catalogueFiltresMappes, ensemble2, favorisFiltres2],
  );
  const catalogueFiltresMappesFiltres2 = useMemo(
    () =>
      resultat === ""
        ? [...favorisFiltres2, ...catalogueFiltresMappesFiltres]
        : catalogueFiltresMappesFiltres,
    [resultat, favorisFiltres2, catalogueFiltresMappesFiltres],
  );
  const liste = [
    ...modelesFiltres.map((modele) => ({
      kind: "modele",
      modele,
    })),
    ...catalogueFiltresMappesFiltres2.map((item) => ({
      kind: "medicament",
      value: item,
    })),
  ];
  const choisir = (valeur) => {
    if (!disabled) {
      if (valeur.kind === "modele") {
        onAddModele(valeur.modele);
      } else {
        onAdd(valeur.value);
      }
      setTexte("");
      setPosition(0);
    }
  };
  const basculerFavori = (valeur) => {
    if (disabled) {
      return;
    }
    if (onToggleFavori(valeur)) {
      toast.success(
        "Favori ajouté",
        `${valeur} apparaîtra en tête de vos médicaments favoris.`,
      );
    } else {
      toast.info("Favori retiré", `${valeur} a été retiré de vos favoris.`);
    }
  };
  const objet = {
    padding: "6px 12px",
    fontSize: 11,
    fontWeight: 700,
    color: "var(--color-text-faint)",
    letterSpacing: "0.06em",
    textTransform: "uppercase",
    userSelect: "none",
    display: "flex",
    alignItems: "center",
    gap: 6,
  };
  const renderMedicament = (name, position2) => {
    const ariaPressed = ensemble2.has(name);
    const classification = getClassification(name);
    const item = TYPES_ORDONNANCE[classification];
    return (
      <div
        key={name}
        role="button"
        tabIndex={-1}
        className={`dropdown-row dropdown-row--normal${position2 === position ? " dropdown-row--highlighted" : ""}`}
        onMouseEnter={() => setPosition(position2)}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() =>
          choisir({
            kind: "medicament",
            value: name,
          })
        }
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            choisir({
              kind: "medicament",
              value: name,
            });
          }
        }}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "var(--spacing-2)",
          cursor: "pointer",
        }}
      >
        <span
          style={{
            flex: 1,
            minWidth: 0,
            textAlign: "left",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {name}
        </span>
        {ariaPressed && (
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 3,
              fontSize: 10,
              fontWeight: 800,
              color: "#b45309",
              background: "#fffbeb",
              border: "1px solid #fde68a",
              borderRadius: "var(--radius-full)",
              padding: "1px 6px",
              flexShrink: 0,
            }}
          >
            <Star size={9} fill="currentColor" />
            {" Favori"}
          </span>
        )}
        {classification === "psychotrope" && (
          <span
            style={{
              fontSize: 10,
              fontWeight: 800,
              color: item.color,
              background: item.bg,
              ...borderStyle(item.border),
              borderRadius: "var(--radius-sm)",
              padding: "1px 5px",
              flexShrink: 0,
              textTransform: "uppercase",
              letterSpacing: "0.04em",
            }}
          >
            Psy
          </span>
        )}
        <button
          type="button"
          aria-pressed={ariaPressed}
          aria-label={
            ariaPressed
              ? `Retirer ${name} des favoris`
              : `Ajouter ${name} aux favoris`
          }
          title={
            ariaPressed
              ? "Retirer des médicaments favoris"
              : "Ajouter aux médicaments favoris"
          }
          disabled={disabled}
          onMouseDown={(event) => {
            event.preventDefault();
            event.stopPropagation();
          }}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            basculerFavori(name);
          }}
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: 24,
            height: 24,
            borderRadius: "var(--radius-sm)",
            border: "none",
            background: ariaPressed ? "#fffbeb" : "transparent",
            color: ariaPressed ? "#b45309" : "var(--color-text-faint)",
            cursor: disabled ? "not-allowed" : "pointer",
            flexShrink: 0,
            opacity: disabled ? 0.4 : 1,
          }}
        >
          <Star size={14} fill={ariaPressed ? "currentColor" : "none"} />
        </button>
      </div>
    );
  };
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
          <Search size={14} />
        </span>
        <input
          type="text"
          value={texte}
          placeholder={`Modèles et médicaments favoris${favorisFiltres.length ? ` (${favorisFiltres.length})` : ""} — ou rechercher…`}
          disabled={disabled}
          role="combobox"
          aria-expanded={ariaExpanded}
          aria-autocomplete="list"
          onChange={(event) => {
            setTexte(event.target.value);
            setAriaExpanded(true);
            setPosition(0);
          }}
          onFocus={() => {
            if (!disabled) {
              setAriaExpanded(true);
            }
          }}
          onClick={() => {
            if (!disabled) {
              setAriaExpanded(true);
            }
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setAriaExpanded(true);
              setPosition((prev) => Math.min(prev + 1, liste.length - 1));
            } else {
              if (event.key === "ArrowUp") {
                event.preventDefault();
                setPosition((prev) => Math.max(prev - 1, 0));
              } else {
                if (event.key === "Enter" && ariaExpanded && liste[position]) {
                  event.preventDefault();
                  choisir(liste[position]);
                } else {
                  if (event.key === "Escape") {
                    setAriaExpanded(false);
                  }
                }
              }
            }
          }}
          style={{
            width: "100%",
            height: "var(--btn-h-md)",
            padding: "0 32px 0 30px",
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
        <span
          style={{
            position: "absolute",
            right: 10,
            display: "flex",
            pointerEvents: "none",
            color: "var(--color-text-faint)",
            transform: ariaExpanded ? "rotate(180deg)" : "none",
            transition: "transform 120ms ease",
          }}
        >
          <ChevronDown size={14} />
        </span>
      </div>
      {!disabled && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 5,
            marginTop: 6,
            fontSize: 11,
            fontWeight: 600,
            color: "var(--color-text-muted)",
          }}
        >
          <Star
            size={11}
            fill="currentColor"
            style={{
              color: "#b45309",
              flexShrink: 0,
            }}
          />
          Cliquez sur l’étoile d’un médicament pour l’ajouter ou le retirer de
          vos favoris.
        </div>
      )}
      {!disabled && ariaExpanded && (
        <div
          className="dropdown-panel"
          style={{
            position: "absolute",
            top: "calc(100% + 4px)",
            left: 0,
            right: 0,
            zIndex: "var(--z-popover)",
            maxHeight: 380,
          }}
        >
          <div className="dropdown-panel__list scroll-thin-auto">
            {modelesFiltres.length > 0 && (
              <>
                <div style={objet}>Modèles</div>
                {modelesFiltres.map((modele, index) => {
                  const nbLignesFiltres = modele.lignes.filter(
                    (ligne) => !designations.includes(ligne.designation),
                  ).length;
                  const condition = id === modele.id;
                  return (
                    <div
                      key={modele.id}
                      role="button"
                      tabIndex={-1}
                      className={`dropdown-row dropdown-row--normal${index === position ? " dropdown-row--highlighted" : ""}`}
                      onMouseEnter={() => {
                        setPosition(index);
                        setId(modele.id);
                      }}
                      onMouseLeave={() =>
                        setId((prev) => (prev === modele.id ? null : prev))
                      }
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() =>
                        choisir({
                          kind: "modele",
                          modele,
                        })
                      }
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "var(--spacing-2)",
                        cursor: "pointer",
                      }}
                    >
                      <Package
                        size={14}
                        style={{
                          color: "var(--color-primary)",
                          flexShrink: 0,
                        }}
                      />
                      <span
                        style={{
                          flex: 1,
                          minWidth: 0,
                        }}
                      >
                        <span
                          style={{
                            fontWeight: 700,
                          }}
                        >
                          {modele.name}
                        </span>
                        <span
                          style={{
                            color: "var(--color-text-faint)",
                            marginLeft: 6,
                            fontSize: "var(--text-sm)",
                          }}
                        >
                          +{nbLignesFiltres}
                          {" médicament"}
                          {nbLignesFiltres > 1 ? "s" : ""}
                        </span>
                      </span>
                      {onDeleteModele && (
                        <button
                          type="button"
                          aria-label={`Supprimer ${modele.name}`}
                          onMouseDown={(event) => {
                            event.preventDefault();
                            event.stopPropagation();
                          }}
                          onClick={(event) => {
                            event.preventDefault();
                            event.stopPropagation();
                            onDeleteModele(modele.id);
                          }}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            width: 24,
                            height: 24,
                            borderRadius: "var(--radius-sm)",
                            border: "none",
                            background: condition ? "#fef2f2" : "transparent",
                            color: condition ? "#dc2626" : "transparent",
                            cursor: "pointer",
                            opacity: condition ? 1 : 0,
                            transition:
                              "opacity 120ms ease, background 120ms ease, color 120ms ease",
                            flexShrink: 0,
                          }}
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </>
            )}
            {modelesFiltres.length > 0 &&
              catalogueFiltresMappesFiltres2.length > 0 && (
                <div
                  style={{
                    height: 1,
                    background: "var(--color-border-subtle)",
                    margin: "4px 12px",
                  }}
                />
              )}
            {resultat === "" ? (
              <>
                <div style={objet}>
                  Médicaments favoris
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
                    }}
                  >
                    {favorisFiltres.length}
                  </span>
                </div>
                {favorisFiltres2.length > 0 ? (
                  favorisFiltres2.map((item, index) =>
                    renderMedicament(item, modelesFiltres.length + index),
                  )
                ) : (
                  <div
                    style={{
                      padding: "8px 12px",
                      fontSize: "var(--text-sm)",
                      color: "var(--color-text-muted)",
                      fontStyle: "italic",
                    }}
                  >
                    Aucun favori pour l’instant — cliquez sur l’étoile d’un
                    médicament du catalogue.
                  </div>
                )}
                {catalogueFiltresMappesFiltres.length > 0 && (
                  <>
                    <div
                      style={{
                        ...objet,
                        borderTop: "1px solid var(--color-border-subtle)",
                        marginTop: 4,
                        paddingTop: 8,
                      }}
                    >
                      Catalogue
                    </div>
                    {catalogueFiltresMappesFiltres.map((item, index) =>
                      renderMedicament(
                        item,
                        modelesFiltres.length + favorisFiltres2.length + index,
                      ),
                    )}
                  </>
                )}
              </>
            ) : (
              <>
                <div style={objet}>
                  {"Recherche médicament · "}
                  {catalogueFiltresMappes.length}
                  {" résultat"}
                  {catalogueFiltresMappes.length > 1 ? "s" : ""}
                </div>
                {catalogueFiltresMappesFiltres2.map((item, index) =>
                  renderMedicament(item, modelesFiltres.length + index),
                )}
              </>
            )}
            {liste.length === 0 && (
              <div
                style={{
                  padding: "12px",
                  textAlign: "center",
                  fontSize: "var(--text-sm)",
                  color: "var(--color-text-muted)",
                }}
              >
                Aucun résultat. Affinez la recherche ou ajoutez un médicament à
                vos favoris.
              </div>
            )}
            <div
              style={{
                padding: "8px 12px",
                borderTop: "1px solid var(--color-border-subtle)",
                background: "var(--color-surface)",
                fontSize: "var(--text-xs)",
                color: "var(--color-text-muted)",
              }}
            >
              {catalogueFiltresMappes.length >
                catalogueFiltresMappesFiltres2.length && (
                <div
                  style={{
                    textAlign: "center",
                    marginBottom: 6,
                  }}
                >
                  {resultat === ""
                    ? `${catalogueFiltresMappes.length - catalogueFiltresMappesFiltres2.length} autres médicaments disponibles — saisissez un nom ou une DCI pour rechercher.`
                    : `${catalogueFiltresMappesFiltres2.length} premiers résultats affichés — précisez la recherche pour en voir davantage.`}
                </div>
              )}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 5,
                  fontWeight: 600,
                }}
              >
                <Star
                  size={11}
                  fill="currentColor"
                  style={{
                    color: "#b45309",
                  }}
                />
                Cliquez sur l’étoile pour ajouter ou retirer un médicament des
                favoris.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
