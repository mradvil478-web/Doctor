import {
  Fragment,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { Modal } from "./Modal.jsx";
import { Z_INDEX } from "./zIndex.js";
import { useIsMobile } from "../../hooks/useIsMobile.js";

function computeMenuPosition(valeur, largeurMenu, align) {
  const rect = valeur.getBoundingClientRect();
  const innerHeight = window.innerHeight;
  const innerWidth = window.innerWidth;
  const compteur = 6;
  const compteur2 = 8;
  const compteur3 = 200;
  const calcul = innerHeight - rect.bottom - compteur2;
  const calcul2 = rect.top - compteur2;
  const condition = calcul < compteur3 && calcul2 > calcul;
  const left = align === "right" ? rect.right - largeurMenu : rect.left;
  const compteur4 = Math.max(
    compteur2,
    Math.min(left, innerWidth - largeurMenu - compteur2),
  );
  return condition
    ? {
        bottom: innerHeight - rect.top + compteur,
        left: compteur4,
        width: largeurMenu,
      }
    : {
        top: rect.bottom + compteur,
        left: compteur4,
        width: largeurMenu,
      };
}

export const DropdownMenu = ({
  trigger,
  sections,
  header,
  align = "left",
  width = 210,
  title,
  isMobile,
}) => {
  const id = useId();
  const petitEcran = useIsMobile(480);
  const isMobile2 = isMobile ?? petitEcran;
  const [ariaExpanded, setAriaExpanded] = useState(false);
  const [indexActif, setIndexActif] = useState(-1);
  const [menuPosition, setMenuPosition] = useState(null);
  const conteneurRef = useRef(null);
  const conteneurRef2 = useRef(null);
  const conteneurRef3 = useRef(null);
  const sectionsMappes = useMemo(
    () =>
      sections.flatMap((section) =>
        section.items.filter((item) => !item.disabled),
      ),
    [sections],
  );
  const fermer = useCallback((valeur = true) => {
    setAriaExpanded(false);
    setIndexActif(-1);
    setMenuPosition(null);
    if (valeur) {
      requestAnimationFrame(() => {
        return conteneurRef2.current?.focus();
      });
    }
  }, []);
  const choisir = useCallback(
    (valeur) => {
      valeur.onClick?.();
      fermer();
    },
    [fermer],
  );
  const onScroll = useCallback(() => {
    if (!(isMobile2 || !conteneurRef2.current)) {
      setMenuPosition(computeMenuPosition(conteneurRef2.current, width, align));
    }
  }, [isMobile2, width, align]);
  useEffect(() => {
    if (!(!ariaExpanded || isMobile2)) {
      onScroll();
      window.addEventListener("scroll", onScroll, true);
      window.addEventListener("resize", onScroll);
      return () => {
        window.removeEventListener("scroll", onScroll, true);
        window.removeEventListener("resize", onScroll);
      };
    }
  }, [ariaExpanded, isMobile2, onScroll]);
  useEffect(() => {
    if (!ariaExpanded || isMobile2) {
      return;
    }
    const onMousedown = (event) => {
      let declencheurEl;
      let menuEl;
      const target = event.target;
      if (!(
        ((declencheurEl = conteneurRef.current) != null &&
          declencheurEl.contains(target)) ||
        ((menuEl = conteneurRef3.current) != null && menuEl.contains(target))
      )) {
        fermer(false);
      }
    };
    document.addEventListener("mousedown", onMousedown);
    return () => document.removeEventListener("mousedown", onMousedown);
  }, [ariaExpanded, isMobile2, fermer]);
  useEffect(() => {
    if (!ariaExpanded) {
      return;
    }
    const onKeydown = (event) => {
      switch (event.key) {
        case "Escape":
          event.preventDefault();
          fermer();
          break;
        case "ArrowDown":
          event.preventDefault();
          setIndexActif((prev) => (prev + 1) % sectionsMappes.length);
          break;
        case "ArrowUp":
          event.preventDefault();
          setIndexActif(
            (prev) =>
              (prev - 1 + sectionsMappes.length) % sectionsMappes.length,
          );
          break;
        case "Enter":
          if (indexActif >= 0) {
            event.preventDefault();
            choisir(sectionsMappes[indexActif]);
          }
          break;
        case "Tab":
          fermer(false);
          break;
      }
    };
    document.addEventListener("keydown", onKeydown);
    return () => document.removeEventListener("keydown", onKeydown);
  }, [ariaExpanded, sectionsMappes, indexActif, fermer, choisir]);
  useEffect(() => {
    if (ariaExpanded) {
      setIndexActif(0);
    }
  }, [ariaExpanded]);
  const renderSections = () =>
    sections.map((section, index) => (
      <Fragment key={index}>
        {index > 0 && <div className="dropdown-panel__divider" />}
        {section.title && (
          <div className="dropdown-panel__group-title">{section.title}</div>
        )}
        {section.items.map((item) => {
          const index = sectionsMappes.findIndex(
            (section) => section.id === item.id,
          );
          const condition = index === indexActif;
          return (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              aria-disabled={item.disabled}
              onClick={() => {
                if (!item.disabled) {
                  choisir(item);
                }
              }}
              onMouseEnter={() => {
                if (!item.disabled && index >= 0) {
                  setIndexActif(index);
                }
              }}
              className={[
                "dropdown-row",
                item.danger ? "dropdown-row--danger" : "dropdown-row--normal",
                condition ? "dropdown-row--highlighted" : "",
                item.disabled ? "dropdown-row--disabled" : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              {item.icon && (
                <span
                  className={`flex-shrink-0 flex ${condition ? "text-inherit" : "text-[var(--color-text-muted)]"}`}
                  aria-hidden="true"
                >
                  {item.icon}
                </span>
              )}
              <span className="flex-1 min-w-0 block overflow-hidden text-ellipsis whitespace-nowrap leading-tight">
                {item.label}
              </span>
            </button>
          );
        })}
      </Fragment>
    ));
  const contenu = (
    <Modal
      variant="center"
      isOpen={ariaExpanded && isMobile2}
      onClose={() => fermer(false)}
      title={title ?? "Options"}
      closeOnEscape={false}
      closeOnBackdrop
      isMobile
      bodyPadding={false}
      ariaLabel={title ?? "Options"}
    >
      {header && (
        <div
          style={{
            padding: "0 var(--spacing-4) var(--spacing-3)",
            flexShrink: 0,
          }}
        >
          {header}
        </div>
      )}
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          overscrollBehavior: "contain",
        }}
      >
        <div className="dropdown-panel__list">{renderSections()}</div>
        <div
          style={{
            height: 16,
          }}
        />
      </div>
    </Modal>
  );
  const menuStyle = menuPosition
    ? {
        position: "fixed",
        left: menuPosition.left,
        width,
        zIndex: Z_INDEX.popover,
        ...(menuPosition.bottom !== undefined
          ? {
              bottom: menuPosition.bottom,
            }
          : {
              top: menuPosition.top,
            }),
      }
    : {
        position: "fixed",
        visibility: "hidden",
        zIndex: Z_INDEX.popover,
      };
  const portal =
    ariaExpanded && !isMobile2
      ? createPortal(
          <div
            id={id}
            ref={conteneurRef3}
            role="menu"
            aria-label={title ?? "Options"}
            className="dropdown-panel u-fade-in"
            style={menuStyle}
          >
            {header && (
              <div className="border-b border-[var(--color-border-subtle)] mb-0.5 flex-shrink-0">
                {header}
              </div>
            )}
            <div className="dropdown-panel__list">{renderSections()}</div>
          </div>,
          document.body,
        )
      : null;
  return (
    <div ref={conteneurRef} className="relative inline-flex">
      <div
        ref={conteneurRef2}
        role="button"
        tabIndex={0}
        aria-haspopup="menu"
        aria-expanded={ariaExpanded}
        aria-controls={ariaExpanded ? id : undefined}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setAriaExpanded((prev) => !prev);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            setAriaExpanded((prev) => !prev);
          }
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setAriaExpanded(true);
          }
        }}
        className="cursor-pointer inline-flex"
      >
        {trigger}
      </div>
      {contenu}
      {portal}
    </div>
  );
};
