import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Z_INDEX } from "./zIndex.js";

function computeTooltipPosition(rect, bulle, placement, ecart = 8) {
  switch (placement) {
    case "top":
      return {
        top: rect.top - bulle.height - ecart,
        left: rect.left + rect.width / 2 - bulle.width / 2,
      };
    case "bottom":
      return {
        top: rect.bottom + ecart,
        left: rect.left + rect.width / 2 - bulle.width / 2,
      };
    case "left":
      return {
        top: rect.top + rect.height / 2 - bulle.height / 2,
        left: rect.left - bulle.width - ecart,
      };
    case "right":
      return {
        top: rect.top + rect.height / 2 - bulle.height / 2,
        left: rect.right + ecart,
      };
  }
}

export const Tooltip = ({
  content,
  children,
  placement = "top",
  delay = 400,
  disabled = false,
  maxWidth = 220,
  style,
}) => {
  const id = useId();
  const [ouvert, setOuvert] = useState(false);
  const [positionne, setPositionne] = useState(false);
  const [tooltipPosition, setTooltipPosition] = useState({
    top: 0,
    left: 0,
  });
  const ancreRef = useRef(null);
  const conteneurRef = useRef(null);
  const timerRef = useRef(null);
  const handleMouseEnter = () => {
    if (!disabled) {
      timerRef.current = setTimeout(() => {
        setPositionne(false);
        setOuvert(true);
      }, delay);
    }
  };
  const handleMouseLeave = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    setOuvert(false);
    setPositionne(false);
  };
  useEffect(() => {
    if (!ouvert || !ancreRef.current || !conteneurRef.current) {
      return;
    }
    const rect = ancreRef.current.getBoundingClientRect();
    const rect2 = conteneurRef.current.getBoundingClientRect();
    const tooltipPosition = computeTooltipPosition(rect, rect2, placement);
    const compteur = 8;
    tooltipPosition.left = Math.max(
      compteur,
      Math.min(
        tooltipPosition.left,
        window.innerWidth - rect2.width - compteur,
      ),
    );
    tooltipPosition.top = Math.max(
      compteur,
      Math.min(
        tooltipPosition.top,
        window.innerHeight - rect2.height - compteur,
      ),
    );
    setTooltipPosition(tooltipPosition);
    setPositionne(true);
  }, [ouvert, placement]);
  useEffect(
    () => () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    },
    [],
  );
  return (
    <>
      <span
        ref={ancreRef}
        aria-describedby={ouvert ? id : undefined}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onFocus={handleMouseEnter}
        onBlur={handleMouseLeave}
        style={{
          display: "inline-flex",
          ...style,
        }}
      >
        {children}
      </span>
      {ouvert &&
        createPortal(
          <div
            id={id}
            ref={conteneurRef}
            role="tooltip"
            style={{
              position: "fixed",
              top: tooltipPosition.top,
              left: tooltipPosition.left,
              zIndex: Z_INDEX.tooltip,
              maxWidth,
              padding: "5px 10px",
              borderRadius: "var(--radius-md)",
              background: "var(--color-text)",
              color: "var(--color-surface)",
              fontSize: "var(--text-sm)",
              fontWeight: 600,
              lineHeight: "var(--leading-snug)",
              pointerEvents: "none",
              boxShadow: "var(--shadow-md)",
              whiteSpace: "normal",
              wordBreak: "break-word",
              animation: positionne
                ? "anim-fade-in 0.12s var(--ease-spring) both"
                : "none",
              opacity: positionne ? 1 : 0,
              visibility: positionne ? "visible" : "hidden",
            }}
          >
            {content}
          </div>,
          document.body,
        )}
    </>
  );
};
