import { Stethoscope } from "lucide-react";
import { APP_NAME } from "./navigation.js";

export const MobileTopbar = ({ menuOpen, onMenuToggle }) => (
  <div className="mobile-topbar" role="banner">
    <button
      type="button"
      onClick={onMenuToggle}
      aria-label={
        menuOpen
          ? "Fermer le menu de navigation"
          : "Ouvrir le menu de navigation"
      }
      aria-expanded={menuOpen}
      aria-controls="sidebar-nav"
      className={`mobile-topbar__menu-btn${menuOpen ? " mobile-topbar__menu-btn--active" : ""}`}
    >
      <div
        className="w-4 relative flex flex-col justify-between"
        style={{
          height: 14,
        }}
        aria-hidden="true"
      >
        {[0, 1, 2].map((item) => (
          <span
            key={item}
            className="block w-full h-0.5 rounded-sm bg-current"
            style={{
              transformOrigin: "center",
              transform: menuOpen
                ? item === 0
                  ? "translateY(6px) rotate(45deg)"
                  : item === 2
                    ? "translateY(-6px) rotate(-45deg)"
                    : "scaleX(0)"
                : "none",
              opacity: menuOpen && item === 1 ? 0 : 1,
              transition:
                "transform 0.25s var(--ease-ui), opacity 0.2s var(--ease-ui)",
            }}
          />
        ))}
      </div>
    </button>
    <div className="mobile-topbar__brand" aria-hidden="true">
      <div className="mobile-topbar__brand-icon">
        <Stethoscope size={14} />
      </div>
      <span className="mobile-topbar__brand-name">{APP_NAME}</span>
    </div>
    <div className="mobile-topbar__spacer" aria-hidden="true" />
  </div>
);
