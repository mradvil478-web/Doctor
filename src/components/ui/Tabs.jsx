import { Lock } from "lucide-react";
import { useIsMobile } from "../../hooks/useIsMobile.js";

export const Tabs = ({
  tabs,
  activeId,
  onChange,
  padded = true,
  flush = false,
  noSeparator = false,
  variant = "underline",
  isMobile,
}) => {
  const isMobile2 = useIsMobile(768);
  const isMobile3 = isMobile ?? isMobile2;
  const estFolder = variant === "folder";
  const estPills = variant === "pills";
  const classePadding = isMobile3
    ? "tab-bar--padded-sm"
    : padded
      ? "tab-bar--padded"
      : "";
  return (
    <div
      role="tablist"
      aria-label="Filtres"
      className={[
        "tab-bar",
        classePadding,
        flush ? "tab-bar--flush" : "",
        noSeparator ? "tab-bar--no-separator" : "",
        estPills ? "tab-bar--pills" : "",
        estFolder ? "tab-bar--folder" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div
        className={[
          "tab-bar__row",
          isMobile3 ? "tab-bar__row--scroll" : "",
          estPills ? "tab-bar__row--pills" : "",
          estFolder ? "tab-bar__row--folder" : "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {tabs.map((tab) => {
          const ariaSelected = activeId === tab.id;
          const Icon = tab.icon;
          const nonNonDisabled = !!tab.disabled;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              onClick={() => {
                if (!nonNonDisabled) {
                  onChange(tab.id);
                }
              }}
              disabled={nonNonDisabled}
              aria-label={tab.ariaLabel}
              aria-selected={ariaSelected}
              aria-current={ariaSelected ? "page" : undefined}
              aria-disabled={nonNonDisabled || undefined}
              title={nonNonDisabled ? tab.disabledHint : undefined}
              className={[
                "tab-bar__item",
                ariaSelected && !estFolder ? "tab-bar__item--active" : "",
                estPills ? "tab-bar__item--pill" : "",
                estFolder ? "tab-bar__item--folder" : "",
                estFolder && ariaSelected ? "tab-bar__item--folder-active" : "",
                nonNonDisabled ? "tab-bar__item--disabled" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              style={
                nonNonDisabled
                  ? {
                      opacity: 0.45,
                      cursor: "not-allowed",
                    }
                  : undefined
              }
            >
              {nonNonDisabled ? (
                <Lock size={isMobile3 ? 14 : 13} aria-hidden="true" />
              ) : (
                Icon && <Icon size={isMobile3 ? 14 : 13} aria-hidden="true" />
              )}
              {tab.label}
              {tab.count != null && (
                <span
                  className="tab-bar__badge"
                  aria-label={`${tab.count} éléments`}
                >
                  {tab.count > 99 ? "99+" : tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
