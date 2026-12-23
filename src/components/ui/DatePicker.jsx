import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Calendar, ChevronLeft, ChevronRight, X } from "lucide-react";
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
      outline: none !important;
      box-shadow: none !important;
      transition: background var(--duration-fast) var(--ease-ui);
    }
    .dp-trigger:focus {
      outline: none !important;
      box-shadow: none !important;
      border-color: var(--color-border) !important;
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
      outline: none !important;
      box-shadow: none !important;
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
      outline: none !important;
      box-shadow: none !important;
      transition: background var(--duration-fast) var(--ease-ui);
    }
    .dp-nav:hover { background: var(--color-surface-hover); color: var(--color-text); }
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
        <span
          style={{
            fontSize: "var(--text-base)",
            fontWeight: 800,
            color: "var(--color-text)",
          }}
        >
          {MOIS[viewMonth]} {viewYear}
        </span>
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
      <div
        style={{
          display: "grid",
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
          display: "grid",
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
  style,
}) => {
  const isMobile2 = useIsMobile(768);
  const isMobile3 = isMobile ?? isMobile2;
  const [ariaExpanded, setAriaExpanded] = useState(false);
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
  const hasError2 = hasError || !!error;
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
    boutonRef.current?.focus();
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
          style={{
            fontSize: "var(--text-sm)",
            fontWeight: 700,
            color: hasError2
              ? "var(--color-danger)"
              : "var(--color-text-muted)",
            textTransform: "uppercase",
            letterSpacing: "0.05em",
            marginBottom: 4,
            display: "block",
          }}
        >
          {label}
          {required && <span aria-hidden="true">{" *"}</span>}
        </label>
      )}
      <button
        ref={boutonRef}
        type="button"
        role="combobox"
        aria-expanded={ariaExpanded}
        aria-haspopup="dialog"
        aria-required={required}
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
      {error && (
        <div
          role="alert"
          aria-live="polite"
          style={{
            fontSize: "var(--text-xs)",
            color: "var(--color-danger)",
            marginTop: 3,
          }}
        >
          {error}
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
