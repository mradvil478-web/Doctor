import {
  Clock,
  FlaskConical,
  PanelRightClose,
  PanelRightOpen,
  RotateCcw,
} from "lucide-react";
import { formatDateCourte, retirerParentheses } from "../consultationUtils.js";

export function HistoriquePanel({
  title,
  history,
  onRenew,
  isOpen,
  onToggle,
  getItems,
  formatItems,
  getBadge,
  onOpen,
  getOpenLabel,
}) {
  const formatItems2 =
    formatItems ??
    ((valeur) => valeur.filter(Boolean).map(retirerParentheses).join(", "));
  return isOpen ? (
    <div
      style={{
        width: 280,
        flexShrink: 0,
        display: "flex",
        flexDirection: "column",
        borderLeft: "1px solid var(--color-border-subtle)",
        background: "var(--color-surface)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "var(--spacing-2)",
          padding: "var(--spacing-3)",
          borderBottom: "1px solid var(--color-border-subtle)",
          flexShrink: 0,
        }}
      >
        <Clock
          size={14}
          style={{
            color: "var(--color-primary)",
            flexShrink: 0,
          }}
        />
        <span
          style={{
            flex: 1,
            fontSize: "var(--text-sm)",
            fontWeight: 700,
            color: "var(--color-text)",
          }}
        >
          {title}
        </span>
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            minWidth: 20,
            height: 20,
            borderRadius: "var(--radius-full)",
            background: "var(--color-primary)",
            color: "var(--color-white)",
            fontSize: 11,
            fontWeight: 800,
            padding: "0 6px",
          }}
        >
          {history.length}
        </span>
        <button
          type="button"
          onClick={onToggle}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 28,
            height: 28,
            borderRadius: "var(--radius-sm)",
            border: "none",
            background: "transparent",
            color: "var(--color-text-faint)",
            cursor: "pointer",
          }}
        >
          <PanelRightClose size={14} />
        </button>
      </div>
      <div
        className="scroll-thin-auto"
        style={{
          flex: "1 1 0%",
          minHeight: 0,
          overflowY: "auto",
          overflowX: "hidden",
          padding: "var(--spacing-2)",
        }}
      >
        {history.length === 0 ? (
          <div
            style={{
              padding: "var(--spacing-6) var(--spacing-2)",
              textAlign: "center",
              fontSize: "var(--text-sm)",
              color: "var(--color-text-faint)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "var(--spacing-2)",
            }}
          >
            <Clock
              size={24}
              style={{
                opacity: 0.2,
              }}
            />
            <span>Aucun historique.</span>
          </div>
        ) : (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "var(--spacing-2)",
            }}
          >
            {history.map((item) => {
              const items = getItems(item);
              const nbItemsFiltres = items.filter(Boolean).length;
              const resultat = formatItems2(items);
              const badge = getBadge?.(item) ?? null;
              const openLabel = onOpen
                ? (getOpenLabel?.(item) ?? "Résultats")
                : null;
              return (
                <div
                  key={item.id}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "var(--spacing-2)",
                    padding: "10px 10px",
                    borderRadius: "var(--radius-md)",
                    background: "var(--color-white)",
                    border: "1px solid var(--color-border-subtle)",
                    cursor: onRenew ? "pointer" : "default",
                    transition: "border-color 120ms ease",
                  }}
                  onMouseEnter={(event) => {
                    if (onRenew) {
                      event.currentTarget.style.borderColor =
                        "var(--color-primary)";
                    }
                  }}
                  onMouseLeave={(event) => {
                    event.currentTarget.style.borderColor =
                      "var(--color-border-subtle)";
                  }}
                  onClick={() => {
                    if (onRenew) {
                      onRenew(item);
                    }
                  }}
                >
                  <div
                    style={{
                      flex: 1,
                      minWidth: 0,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "var(--spacing-2)",
                        marginBottom: 3,
                      }}
                    >
                      <span
                        style={{
                          fontSize: "var(--text-sm)",
                          fontWeight: 700,
                          color: "var(--color-text)",
                        }}
                      >
                        {formatDateCourte(item.date)}
                      </span>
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
                          flexShrink: 0,
                        }}
                      >
                        {nbItemsFiltres}
                      </span>
                      <span
                        style={{
                          flex: 1,
                          fontSize: 11,
                          fontWeight: 600,
                          color: "var(--color-text-faint)",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                          textAlign: "right",
                        }}
                      >
                        {item.medecinNom}
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: 12,
                        lineHeight: 1.4,
                        color: "var(--color-text-secondary)",
                        fontWeight: 500,
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {resultat}
                    </div>
                    {item.constantes && (
                      <div
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          color: "var(--color-primary)",
                          marginTop: 4,
                          fontFamily: "var(--font-mono)",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {item.constantes}
                      </div>
                    )}
                    {item.note && (
                      <div
                        style={{
                          fontSize: 11,
                          color: "var(--color-text-faint)",
                          marginTop: 3,
                          fontStyle: "italic",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {item.note}
                      </div>
                    )}
                    {(badge || openLabel) && (
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                          flexWrap: "wrap",
                          marginTop: 6,
                        }}
                      >
                        {badge && (
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              padding: "2px 8px",
                              borderRadius: "var(--radius-full)",
                              fontSize: 11,
                              fontWeight: 700,
                              color: badge.color,
                              background: badge.bg,
                              border: `1px solid ${badge.border}`,
                              whiteSpace: "nowrap",
                            }}
                          >
                            {badge.label}
                          </span>
                        )}
                        {openLabel && (
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              onOpen?.(item);
                            }}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                              height: "var(--btn-h-sm)",
                              padding: "0 var(--spacing-2)",
                              borderRadius: "var(--radius-md)",
                              border: "1px solid var(--color-border)",
                              background: "var(--color-white)",
                              color: "var(--color-text-secondary)",
                              fontFamily: "inherit",
                              fontSize: 11,
                              fontWeight: 700,
                              cursor: "pointer",
                            }}
                          >
                            <FlaskConical size={12} />
                            {openLabel}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  {onRenew && (
                    <RotateCcw
                      size={14}
                      style={{
                        color: "var(--color-text-faint)",
                        flexShrink: 0,
                        marginTop: 2,
                      }}
                    />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  ) : (
    <div
      onClick={onToggle}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          onToggle();
        }
      }}
      aria-label={`Ouvrir ${title}`}
      style={{
        width: 40,
        flexShrink: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        borderLeft: "1px solid var(--color-border-subtle)",
        background: "var(--color-surface)",
        cursor: "pointer",
        userSelect: "none",
      }}
    >
      <div
        style={{
          padding: "var(--spacing-3) 0",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "var(--spacing-2)",
        }}
      >
        <PanelRightOpen
          size={16}
          style={{
            color: "var(--color-text-faint)",
          }}
        />
        <span
          style={{
            writingMode: "vertical-rl",
            textOrientation: "mixed",
            fontSize: "var(--text-sm)",
            fontWeight: 700,
            color: "var(--color-text-secondary)",
          }}
        >
          {title}
          {" ("}
          {history.length})
        </span>
      </div>
    </div>
  );
}
