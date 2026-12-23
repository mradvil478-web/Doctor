import { useMemo } from "react";
import { useIsMobile } from "../../hooks/useIsMobile.js";

const SKELETON_STYLE_ID = "skeleton-styles";

(function () {
  if (
    typeof document === "undefined" ||
    document.getElementById(SKELETON_STYLE_ID)
  ) {
    return;
  }
  const element = document.createElement("style");
  element.id = SKELETON_STYLE_ID;
  element.textContent = `
    @keyframes skeleton-shimmer {
      0%   { background-position:  200% 0; }
      100% { background-position: -200% 0; }
    }
    .skeleton {
      display:         inline-block;
      border-radius:   var(--radius-sm);
      background:      linear-gradient(
        90deg,
        var(--color-border-subtle) 25%,
        var(--color-border)        50%,
        var(--color-border-subtle) 75%
      );
      background-size: 200% 100%;
      animation:       skeleton-shimmer 1.4s ease infinite;
      flex-shrink:     0;
    }
    .skeleton--subtle        { opacity: 0.6; }
    .skeleton--circle,
    .skeleton--avatar        { border-radius: 50%; }
    .skeleton--badge         { border-radius: var(--radius-full); }
    .skeleton--button        { border-radius: var(--radius-md); }
    .skeleton--text          { border-radius: var(--radius-xs); }

    .skeleton-table-header {
      display:       flex;
      align-items:   center;
      gap:           var(--spacing-4);
      padding:       10px var(--spacing-4);
      background:    var(--color-surface-raised);
      border-bottom: 1px solid var(--color-border);
    }
    .skeleton-row {
      display:       flex;
      align-items:   center;
      gap:           var(--spacing-4);
      border-bottom: 1px solid var(--color-border-subtle);
    }
  `;
  document.head.appendChild(element);
})();

function pseudoRandomWidth(valeur, amplitude, graine) {
  const condition = ((graine * 2654435761) >>> 0) % 100;
  return valeur + (condition / 100) * amplitude;
}

const SKELETON_VARIANTS = {
  text: {
    width: "100%",
    height: 12,
    cls: "skeleton--text",
  },
  circle: {
    width: 40,
    height: 40,
    cls: "skeleton--circle",
  },
  rect: {
    width: "100%",
    height: 40,
    cls: "",
  },
  badge: {
    width: 72,
    height: 20,
    cls: "skeleton--badge",
  },
  button: {
    width: 100,
    height: 34,
    cls: "skeleton--button",
  },
  avatar: {
    width: 34,
    height: 34,
    cls: "skeleton--avatar",
  },
};

export const Skeleton = ({
  width,
  height,
  variant = "rect",
  subtle = false,
  className = "",
  style,
}) => {
  const item = SKELETON_VARIANTS[variant];
  const width2 = width ?? item.width;
  const height2 = height ?? item.height;
  return (
    <span
      className={[
        "skeleton",
        item.cls,
        subtle ? "skeleton--subtle" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      style={{
        width: typeof width2 == "number" ? `${width2}px` : width2,
        height: typeof height2 == "number" ? `${height2}px` : height2,
        ...style,
      }}
      aria-hidden="true"
    />
  );
};

export const SkeletonTable = ({
  rows = 5,
  columns = 5,
  showHeader = true,
  showAvatar = true,
  dense = false,
  isMobile,
}) => {
  const isMobile2 = useIsMobile();
  const isMobile3 = isMobile ?? isMobile2;
  const columns2 = isMobile3 ? Math.min(columns, 2) : columns;
  const paddingVertical = dense || isMobile3 ? 8 : 10;
  const tailleAvatar = isMobile3 ? 28 : 34;
  const largeursEntete = useMemo(
    () =>
      Array.from(
        {
          length: columns2,
        },
        (_, index) =>
          index === 0
            ? isMobile3
              ? 100
              : 140
            : index === columns2 - 1
              ? 48
              : pseudoRandomWidth(80, 40, index * 7),
      ),
    [columns2, isMobile3],
  );
  const lignes = useMemo(
    () =>
      Array.from(
        {
          length: rows,
        },
        (_, index) => ({
          nameW: pseudoRandomWidth(
            isMobile3 ? 70 : 90,
            isMobile3 ? 30 : 50,
            index * 13 + 1,
          ),
          subW: pseudoRandomWidth(
            isMobile3 ? 80 : 120,
            isMobile3 ? 20 : 40,
            index * 13 + 2,
          ),
          cells: Array.from(
            {
              length: columns2,
            },
            (_, index2) =>
              pseudoRandomWidth(50, 40, index * 13 + index2 * 3 + 5),
          ),
          badgeW: pseudoRandomWidth(isMobile3 ? 50 : 65, 25, index * 13 + 3),
        }),
      ),
    [rows, columns2, isMobile3],
  );
  return (
    <div
      style={{
        borderRadius: "var(--radius-lg)",
        border: "1px solid var(--color-border)",
        overflow: "hidden",
        background: "var(--color-white)",
      }}
    >
      {showHeader && (
        <div className="skeleton-table-header">
          {largeursEntete.map((item, index) => (
            <Skeleton
              key={`h-${index}`}
              variant="text"
              width={item}
              height={10}
              subtle
            />
          ))}
        </div>
      )}
      {lignes.map((ligne, index) => (
        <div
          key={`r-${index}`}
          className="skeleton-row"
          style={{
            padding: `${paddingVertical}px var(--spacing-4)`,
          }}
        >
          {showAvatar && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "var(--spacing-2)",
                minWidth: isMobile3 ? 120 : 180,
              }}
            >
              <Skeleton
                variant="avatar"
                width={tailleAvatar}
                height={tailleAvatar}
              />
              <div
                style={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  gap: "var(--spacing-1)",
                }}
              >
                <Skeleton variant="text" width={ligne.nameW} height={11} />
                {!isMobile3 && (
                  <Skeleton
                    variant="text"
                    width={ligne.subW}
                    height={9}
                    subtle
                  />
                )}
              </div>
            </div>
          )}
          {Array.from({
            length: showAvatar ? columns2 - 1 : columns2,
          }).map((item, index) => (
            <div
              key={`c-${index}`}
              style={{
                flex: 1,
              }}
            >
              {index === 0 && !showAvatar ? (
                <Skeleton
                  variant="text"
                  width={ligne.cells[index] ?? 80}
                  height={11}
                />
              ) : index === (showAvatar ? 0 : 1) ? (
                <Skeleton variant="badge" width={ligne.badgeW} />
              ) : (
                <Skeleton
                  variant="text"
                  width={ligne.cells[index] ?? 60}
                  height={10}
                  subtle={index > columns2 - 3}
                />
              )}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
};

export const SkeletonCards = ({ count = 4, isMobile }) => {
  const isMobile2 = useIsMobile();
  const isMobile3 = isMobile ?? isMobile2;
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: isMobile3
          ? "repeat(2, 1fr)"
          : `repeat(${count}, 1fr)`,
        gap: isMobile3 ? "var(--spacing-2)" : "var(--spacing-3)",
        marginBottom: isMobile3 ? "var(--spacing-3)" : "var(--spacing-4)",
      }}
    >
      {Array.from({
        length: count,
      }).map((item, index) => (
        <div
          key={index}
          style={{
            padding: isMobile3
              ? "10px var(--spacing-3)"
              : "12px var(--spacing-4)",
            borderRadius: "var(--radius-lg)",
            display: "flex",
            flexDirection: isMobile3 ? "row" : "column",
            alignItems: isMobile3 ? "center" : undefined,
            gap: isMobile3 ? "var(--spacing-3)" : "var(--spacing-2)",
            border: "1px solid var(--color-border)",
            background: "var(--color-white)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "var(--spacing-2)",
              flexShrink: isMobile3 ? 0 : undefined,
            }}
          >
            <Skeleton
              variant="circle"
              width={isMobile3 ? 13 : 16}
              height={isMobile3 ? 13 : 16}
              subtle
            />
            {!isMobile3 && (
              <Skeleton
                variant="text"
                width={pseudoRandomWidth(60, 30, index * 17)}
                height={8}
                subtle
              />
            )}
          </div>
          <div
            style={{
              minWidth: 0,
            }}
          >
            <Skeleton
              variant="text"
              width={pseudoRandomWidth(isMobile3 ? 28 : 40, 12, index * 17 + 1)}
              height={isMobile3 ? 18 : 20}
            />
            {isMobile3 && (
              <Skeleton
                variant="text"
                width={pseudoRandomWidth(50, 20, index * 17 + 3)}
                height={8}
                subtle
                style={{
                  marginTop: "var(--spacing-1)",
                }}
              />
            )}
            {!isMobile3 && (
              <Skeleton
                variant="text"
                width={pseudoRandomWidth(80, 40, index * 17 + 2)}
                height={8}
                subtle
                style={{
                  marginTop: "var(--spacing-1)",
                }}
              />
            )}
          </div>
        </div>
      ))}
    </div>
  );
};
