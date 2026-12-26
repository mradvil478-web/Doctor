import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  X,
} from "lucide-react";
import { Modal } from "./Modal.jsx";
import { Z_INDEX } from "./zIndex.js";
import { useIsMobile } from "../../hooks/useIsMobile.js";

const MOIS = [
  "Janvier",
  "Février",
  "Mars",
  "Avril",
  "Mai",
  "Juin",
  "Juillet",
  "Août",
  "Septembre",
  "Octobre",
  "Novembre",
  "Décembre",
];

const JOURS_COURTS = ["Lu", "Ma", "Me", "Je", "Ve", "Sa", "Di"];

function pad2(valeur) {
  return valeur < 10 ? `0${valeur}` : `${valeur}`;
}

function toIsoDate(valeur, mois, valeur2) {
  return `${valeur}-${pad2(mois + 1)}-${pad2(valeur2)}`;
}

function parseIsoDate(valeur) {
  if (!valeur) {
    return null;
  }
  const valeur2 = valeur.slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valeur2);
  if (!match) {
    return null;
  }
  const [, annee, mois, jour] = match;
  const date = new Date(Number(annee), Number(mois) - 1, Number(jour));
  return Number.isNaN(date.getTime()) ? null : date;
}

function getTodayIso() {
  const date = new Date();
  return toIsoDate(date.getFullYear(), date.getMonth(), date.getDate());
}

function formatDateFr(valeur) {
  const isoDate = parseIsoDate(valeur);
  return isoDate
    ? `${pad2(isoDate.getDate())}/${pad2(isoDate.getMonth() + 1)}/${isoDate.getFullYear()}`
    : "";
}

function formatRelativeDate(valeur) {
  const isoDate = parseIsoDate(valeur);
  if (!isoDate) {
    return "";
  }
  const date = new Date();
  if (isoDate.getTime() > date.getTime()) {
    return "";
  }
  let calcul = date.getFullYear() - isoDate.getFullYear();
  let calcul2 = date.getMonth() - isoDate.getMonth();
  if (date.getDate() < isoDate.getDate()) {
    calcul2 -= 1;
  }
  if (calcul2 < 0) {
    calcul -= 1;
    calcul2 += 12;
  }
  return calcul >= 1
    ? `${calcul} an${calcul > 1 ? "s" : ""}`
    : calcul2 >= 1
      ? `${calcul2} mois`
      : `${Math.max(0, Math.floor((date.getTime() - isoDate.getTime()) / 86400000))} j`;
}

function mondayFirst(valeur) {
  return (valeur + 6) % 7;
}

/**
 * Analyse une date saisie à la main : `jj/mm/aaaa`, `jj-mm-aaaa`, `jj.mm.aaaa`,
 * `jjmmaaaa` ou `aaaa-mm-jj`. Renvoie `""` si vide, `null` si invalide.
 */
function analyserDateSaisie(texte) {
  const propre = texte.trim();
  if (!propre) {
    return "";
  }
  let jour;
  let mois;
  let annee;
  const nombres = propre.match(/^(\d{1,2})[/\-. ](\d{1,2})[/\-. ](\d{2,4})$/);
  const compact = propre.match(/^(\d{2})(\d{2})(\d{4})$/);
  const iso = propre.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (nombres) {
    jour = Number(nombres[1]);
    mois = Number(nombres[2]);
    annee = Number(nombres[3]);
    if (nombres[3].length === 2) {
      annee += annee > new Date().getFullYear() % 100 ? 1900 : 2000;
    }
  } else if (compact) {
    jour = Number(compact[1]);
    mois = Number(compact[2]);
    annee = Number(compact[3]);
  } else if (iso) {
    annee = Number(iso[1]);
    mois = Number(iso[2]);
    jour = Number(iso[3]);
  } else {
    return null;
  }
  if (annee < 1900 || annee > 2200 || mois < 1 || mois > 12 || jour < 1) {
    return null;
  }
  const date = new Date(annee, mois - 1, jour);
  if (
    date.getFullYear() !== annee ||
    date.getMonth() !== mois - 1 ||
    date.getDate() !== jour
  ) {
    return null;
  }
  return toIsoDate(annee, mois - 1, jour);
}

function buildMonthCells(valeur, mois, selection, min, max, estDesactive) {
  const date = new Date(valeur, mois, 1);
  const resultat = mondayFirst(date.getDay());
  const date2 = new Date(valeur, mois + 1, 0).getDate();
  const date3 = new Date(valeur, mois, 0).getDate();
  const todayIso = getTodayIso();
  const liste = [];
  const ajouterJour = (valeur, mois, day, inMonth) => {
    const isoDate = toIsoDate(valeur, mois, day);
    const resultat =
      (!!min && isoDate < min) ||
      (!!max && isoDate > max) ||
      (!!estDesactive && estDesactive(isoDate));
    liste.push({
      iso: isoDate,
      day,
      inMonth,
      isToday: isoDate === todayIso,
      isSelected: !!selection && isoDate === selection.slice(0, 10),
      disabled: resultat,
    });
  };
  for (let index = resultat; index > 0; index--) {
    ajouterJour(
      mois === 0 ? valeur - 1 : valeur,
      mois === 0 ? 11 : mois - 1,
      date3 - index + 1,
      false,
    );
  }
  for (let index = 1; index <= date2; index++) {
    ajouterJour(valeur, mois, index, true);
  }
  let compteur = 1;
  for (; liste.length < 42;) {
    ajouterJour(
      mois === 11 ? valeur + 1 : valeur,
      mois === 11 ? 0 : mois + 1,
      compteur++,
      false,
    );
  }
  return liste;
}

const DATEPICKER_STYLE_ID = "ui-datepicker-v1-styles";

function injectDatePickerStyles() {
  if (
    typeof document === "undefined" ||
    document.getElementById(DATEPICKER_STYLE_ID)
  ) {
    return;
  }
  const element = document.createElement("style");
  element.id = DATEPICKER_STYLE_ID;
  element.textContent = `
    .dp-trigger {
      width: 100%;
      display: flex;
      align-items: center;
      border-radius: var(--radius-md);
      border: 1.5px solid var(--color-border);
      background: var(--color-white);
      font-family: inherit;
      cursor: pointer;
      text-align: left;
      transition:
        background var(--duration-fast) var(--ease-ui),
        border-color var(--duration-fast) var(--ease-ui);
    }
    .dp-trigger:hover:not(:disabled):not([data-error="true"]) {
      border-color: var(--color-text-muted);
    }
    .dp-trigger:focus-visible {
      outline: 2px solid var(--color-primary);
      outline-offset: 1px;
    }
    .dp-trigger[data-error="true"]:focus-visible {
      outline-color: var(--color-danger);
    }
    .dp-typed:focus-within {
      outline: 2px solid var(--color-primary);
      outline-offset: 1px;
    }
    .dp-typed[data-error="true"]:focus-within {
      outline-color: var(--color-danger);
    }
    .dp-typed__input {
      flex: 1;
      min-width: 0;
      height: 100%;
      border: none;
      background: transparent;
      padding: 0;
      font: inherit;
      color: inherit;
      outline: none !important;
      box-shadow: none !important;
    }
    .dp-typed__input::placeholder { color: var(--color-placeholder); }
    .dp-typed__toggle {
      display: flex;
      align-items: center;
      justify-content: center;
      width: calc(var(--field-h) - 8px);
      height: calc(var(--field-h) - 8px);
      margin-right: 3px;
      border: none;
      border-radius: var(--radius-sm);
      background: transparent;
      color: var(--color-text-muted);
      cursor: pointer;
      flex-shrink: 0;
    }
    .dp-typed__toggle:hover { background: var(--color-surface-hover); color: var(--color-text); }
    .dp-period {
      border: none;
      background: transparent;
      padding: 3px 6px;
      border-radius: var(--radius-sm);
      font-family: inherit;
      font-size: var(--text-base);
      font-weight: 800;
      color: var(--color-text);
      cursor: pointer;
    }
    .dp-period:hover { background: var(--color-surface-hover); }
    .dp-year {
      border: none;
      background: transparent;
      font-family: inherit;
      font-size: var(--text-base);
      font-weight: 600;
      color: var(--color-text);
      padding: 6px 0;
      border-radius: var(--radius-sm);
      cursor: pointer;
    }
    .dp-year:hover { background: var(--color-surface-hover); }
    .dp-year[aria-current="true"] {
      background: var(--color-primary-light);
      color: var(--color-primary);
      font-weight: 800;
    }
    .dp-trigger:disabled {
      background: var(--color-surface);
      opacity: 0.6;
      cursor: not-allowed;
    }
    .dp-trigger[data-error="true"] {
      border-color: var(--color-danger) !important;
    }
    .dp-day {
      display: flex;
      align-items: center;
      justify-content: center;
      border: none;
      background: transparent;
      font-family: inherit;
      cursor: pointer;
      color: var(--color-text);
      transition: background var(--duration-fast) var(--ease-ui), color var(--duration-fast) var(--ease-ui);
    }
    .dp-day:disabled {
      cursor: not-allowed;
      color: var(--color-text-disabled);
    }
    .dp-day:not(:disabled):hover {
      background: var(--color-surface-hover);
    }
    .dp-day--out {
      color: var(--color-text-faint);
    }
    .dp-day--today {
      box-shadow: inset 0 0 0 1.5px var(--color-primary);
    }
    .dp-day--selected,
    .dp-day--selected:not(:disabled):hover {
      background: var(--color-primary);
      color: var(--color-white);
      font-weight: 800;
    }
    .dp-nav {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 26px;
      height: 26px;
      border: none;
      border-radius: var(--radius-sm);
      background: transparent;
      color: var(--color-text-muted);
      cursor: pointer;
      transition: background var(--duration-fast) var(--ease-ui);
    }
    .dp-nav:hover { background: var(--color-surface-hover); color: var(--color-text); }
    .dp-nav:focus-visible,
    .dp-day:focus-visible,
    .dp-period:focus-visible,
    .dp-year:focus-visible {
      outline: 2px solid var(--color-primary);
      outline-offset: -1px;
    }
  `;
  document.head.appendChild(element);
}

injectDatePickerStyles();

function useDatePickerOutsideClick(valeur, ouvert, onClose) {
  useEffect(() => {
    if (!ouvert) {
      return;
    }
    const onMousedown = (event) => {
      const target = event.target;
      for (const item of valeur) {
        if (item.current?.contains(target)) {
          return;
        }
      }
      onClose();
    };
    document.addEventListener("mousedown", onMousedown, true);
    return () => document.removeEventListener("mousedown", onMousedown, true);
  }, [valeur, ouvert, onClose]);
}

/** Grille d'années par pages de 12 : passer de 2026 à 1965 en 3 gestes. */
const YearGrid = ({ debut, viewYear, onPage, onSelect }) => (
  <div
    style={{
      display: "flex",
      flexDirection: "column",
      gap: 6,
    }}
    onKeyDown={(event) => event.stopPropagation()}
  >
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
      }}
    >
      <button
        type="button"
        className="dp-nav"
        aria-label="Années précédentes"
        onClick={() => onPage(debut - 12)}
      >
        <ChevronLeft size={15} />
      </button>
      <span
        style={{
          fontSize: "var(--text-sm)",
          fontWeight: 700,
          color: "var(--color-text-muted)",
        }}
      >
        {debut} – {debut + 11}
      </span>
      <button
        type="button"
        className="dp-nav"
        aria-label="Années suivantes"
        onClick={() => onPage(debut + 12)}
      >
        <ChevronRight size={15} />
      </button>
    </div>
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(3, 1fr)",
        gap: 4,
      }}
    >
      {Array.from({ length: 12 }, (_, index) => debut + index).map((annee) => (
        <button
          key={annee}
          type="button"
          className="dp-year"
          aria-current={annee === viewYear ? "true" : undefined}
          onClick={() => onSelect(annee)}
        >
          {annee}
        </button>
      ))}
    </div>
  </div>
);

const CalendarPanel = ({
  viewYear,
  viewMonth,
  onNavigate,
  cells,
  focusedIso,
  onSelect,
  onFocusChange,
  isMobile,
  clearable,
  hasValue,
  onClear,
  onToday,
  gridRef,
}) => {
  const tailleCellule = isMobile ? 40 : 28;
  const [grilleAnnees, setGrilleAnnees] = useState(null);
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "var(--spacing-2)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <button
          type="button"
          className="dp-nav"
          aria-label="Mois précédent"
          onClick={() =>
            onNavigate(
              viewMonth === 0 ? viewYear - 1 : viewYear,
              viewMonth === 0 ? 11 : viewMonth - 1,
            )
          }
        >
          <ChevronLeft size={15} />
        </button>
        <button
          type="button"
          className="dp-period"
          aria-expanded={grilleAnnees !== null}
          aria-label={`Choisir une année — ${MOIS[viewMonth]} ${viewYear}`}
          onClick={() =>
            setGrilleAnnees(
              grilleAnnees === null ? Math.floor(viewYear / 12) * 12 : null,
            )
          }
        >
          {MOIS[viewMonth]} {viewYear}
        </button>
        <button
          type="button"
          className="dp-nav"
          aria-label="Mois suivant"
          onClick={() =>
            onNavigate(
              viewMonth === 11 ? viewYear + 1 : viewYear,
              viewMonth === 11 ? 0 : viewMonth + 1,
            )
          }
        >
          <ChevronRight size={15} />
        </button>
      </div>
      {grilleAnnees !== null && (
        <YearGrid
          debut={grilleAnnees}
          viewYear={viewYear}
          onPage={setGrilleAnnees}
          onSelect={(annee) => {
            onNavigate(annee, viewMonth);
            setGrilleAnnees(null);
          }}
        />
      )}
      <div
        style={{
          display: grilleAnnees !== null ? "none" : "grid",
          gridTemplateColumns: "repeat(7, 1fr)",
        }}
      >
        {JOURS_COURTS.map((item) => (
          <div
            key={item}
            style={{
              textAlign: "center",
              fontSize: "var(--text-xs)",
              fontWeight: 700,
              color: "var(--color-text-faint)",
              padding: "2px 0",
            }}
          >
            {item}
          </div>
        ))}
      </div>
      <div
        ref={gridRef}
        role="grid"
        style={{
          display: grilleAnnees !== null ? "none" : "grid",
          gridTemplateColumns: "repeat(7, 1fr)",
          gap: 2,
        }}
      >
        {cells.map((cell) => {
          const condition = cell.iso === focusedIso;
          return (
            <button
              key={cell.iso}
              type="button"
              role="gridcell"
              tabIndex={condition ? 0 : -1}
              aria-selected={cell.isSelected}
              aria-current={cell.isToday ? "date" : undefined}
              data-iso={cell.iso}
              disabled={cell.disabled}
              className={[
                "dp-day",
                cell.inMonth ? "" : "dp-day--out",
                cell.isToday ? "dp-day--today" : "",
                cell.isSelected ? "dp-day--selected" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              style={{
                width: tailleCellule,
                height: tailleCellule,
                borderRadius: "var(--radius-md)",
                fontSize: isMobile ? "var(--text-base)" : "var(--text-sm)",
                fontWeight: cell.inMonth ? 600 : 500,
              }}
              onClick={() => onSelect(cell.iso)}
              onFocus={() => onFocusChange(cell.iso)}
            >
              {cell.day}
            </button>
          );
        })}
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginTop: 2,
          paddingTop: "var(--spacing-2)",
          borderTop: "1px solid var(--color-border-subtle)",
        }}
      >
        <button
          type="button"
          onClick={onToday}
          style={{
            border: "none",
            background: "transparent",
            cursor: "pointer",
            padding: "4px 6px",
            borderRadius: "var(--radius-sm)",
            fontSize: "var(--text-sm)",
            fontWeight: 700,
            color: "var(--color-primary)",
            fontFamily: "inherit",
            outline: "none",
            boxShadow: "none",
          }}
        >
          Aujourd'hui
        </button>
        {clearable && hasValue && (
          <button
            type="button"
            onClick={onClear}
            style={{
              border: "none",
              background: "transparent",
              cursor: "pointer",
              padding: "4px 6px",
              borderRadius: "var(--radius-sm)",
              fontSize: "var(--text-sm)",
              fontWeight: 700,
              color: "var(--color-text-muted)",
              fontFamily: "inherit",
              outline: "none",
              boxShadow: "none",
            }}
          >
            Effacer
          </button>
        )}
      </div>
    </div>
  );
};

export const DatePicker = ({
  value,
  onChange,
  placeholder = "jj/mm/aaaa",
  disabled = false,
  hasError = false,
  isMobile,
  compact = false,
  label,
  error,
  required = false,
  min,
  max,
  isDateDisabled,
  clearable = true,
  showAge = false,
  typedEntry = false,
  id,
  style,
}) => {
  const isMobile2 = useIsMobile(768);
  const isMobile3 = isMobile ?? isMobile2;
  const [ariaExpanded, setAriaExpanded] = useState(false);
  const autoId = useId();
  const triggerId = id ?? `date-${autoId}`;
  const errorId = `${triggerId}-error`;
  const [saisie, setSaisie] = useState(() =>
    value ? formatDateFr(value) : "",
  );
  const [erreurSaisie, setErreurSaisie] = useState(null);
  const champRef = useRef(null);
  const isoDate = parseIsoDate(value);
  const [viewYear, setViewYear] = useState(() =>
    (isoDate ?? new Date()).getFullYear(),
  );
  const [viewMonth, setViewMonth] = useState(() =>
    (isoDate ?? new Date()).getMonth(),
  );
  const [focusedIso, setFocusedIso] = useState(() =>
    value ? value.slice(0, 10) : getTodayIso(),
  );
  const hasError2 = hasError || !!error || !!erreurSaisie;
  const messageErreur = erreurSaisie ?? error;
  const boutonRef = useRef(null);
  const conteneurRef = useRef(null);
  const valeurRef = useRef(null);
  const [position, setPosition] = useState({
    top: 0,
    left: 0,
    width: 0,
  });
  const calculerPosition = useCallback(() => {
    if (!boutonRef.current) {
      return;
    }
    const rect = boutonRef.current.getBoundingClientRect();
    const compteur = 320;
    const calcul = window.innerHeight - rect.bottom;
    const top2 = rect.top;
    const condition = calcul < compteur && top2 > calcul;
    setPosition({
      top: condition ? rect.top - compteur - 4 : rect.bottom + 4,
      left: Math.max(8, Math.min(rect.left, window.innerWidth - 280 - 8)),
      width: rect.width,
    });
  }, []);
  const ouvrir = useCallback(() => {
    if (disabled) {
      return;
    }
    const isoDate = parseIsoDate(value) ?? new Date();
    setViewYear(isoDate.getFullYear());
    setViewMonth(isoDate.getMonth());
    setFocusedIso(value ? value.slice(0, 10) : getTodayIso());
    calculerPosition();
    setAriaExpanded(true);
  }, [disabled, value, calculerPosition]);
  const handleClose = useCallback(() => {
    setAriaExpanded(false);
    (champRef.current ?? boutonRef.current)?.focus();
  }, []);
  useDatePickerOutsideClick(
    [boutonRef, conteneurRef],
    ariaExpanded && !isMobile3,
    handleClose,
  );
  useEffect(() => {
    if (!ariaExpanded || isMobile3) {
      return;
    }
    const onScroll = () => calculerPosition();
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onScroll);
    };
  }, [ariaExpanded, isMobile3, calculerPosition]);
  useEffect(() => {
    if (!ariaExpanded) {
      return;
    }
    const element = valeurRef.current?.querySelector(
      `[data-iso="${focusedIso}"]`,
    );
    element?.focus();
  }, [ariaExpanded, focusedIso, viewYear, viewMonth]);
  useEffect(() => {
    setSaisie(value ? formatDateFr(value) : "");
    setErreurSaisie(null);
  }, [value]);
  const validerSaisie = useCallback(() => {
    const iso = analyserDateSaisie(saisie);
    if (iso === null) {
      setErreurSaisie("Date invalide (jj/mm/aaaa).");
      return false;
    }
    if (iso === "") {
      setErreurSaisie(null);
      if (value) {
        onChange("");
      }
      return true;
    }
    if (min && iso < min) {
      setErreurSaisie("Date antérieure à la limite autorisée.");
      return false;
    }
    if (max && iso > max) {
      setErreurSaisie("La date ne peut pas être dans le futur.");
      return false;
    }
    if (isDateDisabled?.(iso)) {
      setErreurSaisie("Cette date n'est pas disponible.");
      return false;
    }
    setErreurSaisie(null);
    if (iso !== value) {
      onChange(iso);
    }
    return true;
  }, [saisie, value, onChange, min, max, isDateDisabled]);
  const cells = useMemo(
    () => buildMonthCells(viewYear, viewMonth, value, min, max, isDateDisabled),
    [viewYear, viewMonth, value, min, max, isDateDisabled],
  );
  const handleSelect = useCallback(
    (iso) => {
      const cell = cells.find((cell) => cell.iso === iso);
      if (!(cell != null && cell.disabled)) {
        onChange(iso);
        handleClose();
      }
    },
    [cells, onChange, handleClose],
  );
  const handleNavigate = useCallback((valeur, mois) => {
    setViewYear(valeur);
    setViewMonth(mois);
  }, []);
  const handleToday = useCallback(() => {
    const todayIso = getTodayIso();
    const isoDate = parseIsoDate(todayIso);
    setViewYear(isoDate.getFullYear());
    setViewMonth(isoDate.getMonth());
    setFocusedIso(todayIso);
  }, []);
  const handleClear = useCallback(() => {
    onChange("");
    handleClose();
  }, [onChange, handleClose]);
  const handleKeyDown = useCallback(
    (event) => {
      const objet = {
        ArrowLeft: -1,
        ArrowRight: 1,
        ArrowUp: -7,
        ArrowDown: 7,
      };
      if (event.key in objet) {
        event.preventDefault();
        const isoDate = parseIsoDate(focusedIso) ?? new Date();
        isoDate.setDate(isoDate.getDate() + objet[event.key]);
        const isoDate2 = toIsoDate(
          isoDate.getFullYear(),
          isoDate.getMonth(),
          isoDate.getDate(),
        );
        setFocusedIso(isoDate2);
        if (
          isoDate.getMonth() !== viewMonth ||
          isoDate.getFullYear() !== viewYear
        ) {
          setViewYear(isoDate.getFullYear());
          setViewMonth(isoDate.getMonth());
        }
        return;
      }
      if (event.key === "PageUp" || event.key === "PageDown") {
        event.preventDefault();
        const direction = event.key === "PageUp" ? -1 : 1;
        const calcul = viewMonth + direction;
        const viewYear2 =
          calcul < 0 ? viewYear - 1 : calcul > 11 ? viewYear + 1 : viewYear;
        const condition = (calcul + 12) % 12;
        setViewYear(viewYear2);
        setViewMonth(condition);
        return;
      }
      if (event.key === "Home" || event.key === "End") {
        event.preventDefault();
        const isoDate = parseIsoDate(focusedIso) ?? new Date();
        const decalage =
          event.key === "Home"
            ? -mondayFirst(isoDate.getDay())
            : 6 - mondayFirst(isoDate.getDay());
        isoDate.setDate(isoDate.getDate() + decalage);
        setFocusedIso(
          toIsoDate(
            isoDate.getFullYear(),
            isoDate.getMonth(),
            isoDate.getDate(),
          ),
        );
        return;
      }
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        handleSelect(focusedIso);
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        handleClose();
      }
    },
    [focusedIso, viewMonth, viewYear, handleSelect, handleClose],
  );
  const hauteur = compact
    ? "var(--btn-h-md)"
    : isMobile3
      ? "var(--touch-target)"
      : "40px";
  const taillePolice = compact
    ? "var(--text-base)"
    : isMobile3
      ? "16px"
      : "var(--text-md)";
  const padding = compact ? "0 var(--spacing-2)" : "0 var(--spacing-3)";
  const nonNonValue = !!value;
  return (
    <div style={style}>
      {label && (
        <label
          htmlFor={triggerId}
          className="field-label"
          style={hasError2 ? { color: "var(--color-danger)" } : undefined}
        >
          {label}
          {required && (
            <span className="field-label__required" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      {typedEntry && !isMobile3 ? (
        <div
          ref={boutonRef}
          className="dp-typed field-control"
          data-error={hasError2 ? "true" : undefined}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            paddingLeft: "var(--spacing-3)",
            paddingRight: 0,
          }}
        >
          <input
            ref={champRef}
            id={triggerId}
            className="dp-typed__input"
            type="text"
            inputMode="numeric"
            autoComplete="bday"
            placeholder={placeholder}
            value={saisie}
            disabled={disabled}
            aria-required={required}
            aria-invalid={hasError2 ? true : undefined}
            aria-describedby={messageErreur ? errorId : undefined}
            onChange={(event) => {
              setSaisie(event.target.value);
              if (erreurSaisie) {
                setErreurSaisie(null);
              }
            }}
            onBlur={() => validerSaisie()}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                if (validerSaisie()) {
                  ouvrir();
                }
              } else if (event.key === "ArrowDown") {
                event.preventDefault();
                ouvrir();
              } else if (event.key === "Escape" && ariaExpanded) {
                event.preventDefault();
                handleClose();
              }
            }}
            style={{
              fontWeight: nonNonValue ? 600 : 400,
              color: nonNonValue
                ? "var(--color-text)"
                : "var(--color-text-faint)",
            }}
          />
          {showAge && nonNonValue && formatRelativeDate(value) && (
            <span
              style={{
                flexShrink: 0,
                fontSize: "var(--text-sm)",
                fontWeight: 600,
                color: "var(--color-text-muted)",
                whiteSpace: "nowrap",
              }}
            >
              {formatRelativeDate(value)}
            </span>
          )}
          <button
            type="button"
            className="dp-typed__toggle"
            aria-label={
              ariaExpanded ? "Fermer le calendrier" : "Ouvrir le calendrier"
            }
            aria-expanded={ariaExpanded}
            disabled={disabled}
            onClick={() => (ariaExpanded ? handleClose() : ouvrir())}
          >
            <Calendar size={14} />
          </button>
        </div>
      ) : (
      <button
        ref={boutonRef}
        type="button"
        role="combobox"
        id={triggerId}
        aria-expanded={ariaExpanded}
        aria-haspopup="dialog"
        aria-required={required}
        aria-invalid={hasError2 ? true : undefined}
        aria-describedby={messageErreur ? errorId : undefined}
        disabled={disabled}
        data-error={hasError2 ? "true" : undefined}
        className="dp-trigger"
        onClick={() => (ariaExpanded ? handleClose() : ouvrir())}
        style={{
          height: hauteur,
          padding,
          gap: "var(--spacing-2)",
          fontSize: taillePolice,
          fontWeight: nonNonValue ? 600 : 400,
          color: nonNonValue ? "var(--color-text)" : "var(--color-text-faint)",
        }}
      >
        <Calendar
          size={compact ? 13 : 14}
          style={{
            color: "var(--color-text-muted)",
            flexShrink: 0,
          }}
        />
        <span
          style={{
            flex: 1,
            minWidth: 0,
            display: "flex",
            alignItems: "baseline",
            gap: 6,
          }}
        >
          <span
            style={{
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {nonNonValue ? formatDateFr(value) : placeholder}
          </span>
          {showAge && nonNonValue && formatRelativeDate(value) && (
            <span
              style={{
                flexShrink: 0,
                fontSize: "var(--text-sm)",
                fontWeight: 600,
                color: "var(--color-text-muted)",
              }}
            >
              {"· "}
              {formatRelativeDate(value)}
            </span>
          )}
        </span>
        {clearable && nonNonValue && !disabled && (
          <span
            role="button"
            tabIndex={-1}
            aria-label="Effacer la date"
            onClick={(event) => {
              event.stopPropagation();
              onChange("");
            }}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 18,
              height: 18,
              borderRadius: "var(--radius-xs)",
              color: "var(--color-text-muted)",
              flexShrink: 0,
            }}
          >
            <X size={12} />
          </span>
        )}
      </button>
      )}
      {messageErreur && (
        <div id={errorId} className="field-error">
          <CircleAlert size={12} style={{ flexShrink: 0, marginTop: 1 }} />
          {messageErreur}
        </div>
      )}
      {ariaExpanded &&
        !isMobile3 &&
        createPortal(
          <div
            ref={conteneurRef}
            role="dialog"
            aria-label="Choisir une date"
            onKeyDown={handleKeyDown}
            style={{
              position: "fixed",
              top: position.top,
              left: position.left,
              width: 280,
              zIndex: Z_INDEX.popover,
              background: "var(--color-white)",
              border: "1.5px solid var(--color-border)",
              borderRadius: "var(--radius-lg)",
              boxShadow: "var(--shadow-lg)",
              padding: "var(--spacing-3)",
              animation: "anim-fade-in 0.12s var(--ease-spring) both",
            }}
          >
            <CalendarPanel
              viewYear={viewYear}
              viewMonth={viewMonth}
              onNavigate={handleNavigate}
              cells={cells}
              focusedIso={focusedIso}
              onSelect={handleSelect}
              onFocusChange={setFocusedIso}
              isMobile={false}
              clearable={clearable}
              hasValue={nonNonValue}
              onClear={handleClear}
              onToday={handleToday}
              gridRef={valeurRef}
            />
          </div>,
          document.body,
        )}
      <Modal
        variant="center"
        isOpen={ariaExpanded && isMobile3}
        onClose={handleClose}
        title={label || "Choisir une date"}
        closeOnEscape
        closeOnBackdrop
        isMobile
        ariaLabel={label || "Choisir une date"}
      >
        <div onKeyDown={handleKeyDown}>
          <CalendarPanel
            viewYear={viewYear}
            viewMonth={viewMonth}
            onNavigate={handleNavigate}
            cells={cells}
            focusedIso={focusedIso}
            onSelect={handleSelect}
            onFocusChange={setFocusedIso}
            isMobile
            clearable={clearable}
            hasValue={nonNonValue}
            onClear={handleClear}
            onToday={handleToday}
            gridRef={valeurRef}
          />
        </div>
      </Modal>
    </div>
  );
};
