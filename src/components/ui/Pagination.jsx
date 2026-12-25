import { useMemo } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { Tooltip } from "./Tooltip.jsx";
import { useIsMobile } from "../../hooks/useIsMobile.js";

function getPageRange(valeur, length2, maxVisibles) {
  if (length2 <= maxVisibles) {
    return Array.from(
      {
        length: length2,
      },
      (_, index) => index + 1,
    );
  }
  const demiFenetre = Math.floor((maxVisibles - 3) / 2);
  const debut = Math.max(2, valeur - demiFenetre);
  const fin = Math.min(length2 - 1, valeur + demiFenetre);
  const liste = [1];
  if (debut > 2) {
    liste.push("ellipsis");
  }
  for (let index = debut; index <= fin; index++) {
    liste.push(index);
  }
  if (fin < length2 - 1) {
    liste.push("ellipsis");
  }
  liste.push(length2);
  return liste;
}

const pageButtonStyle = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  height: 30,
  minWidth: 30,
  padding: "0 6px",
  borderRadius: "var(--radius-md)",
  borderWidth: 1,
  borderStyle: "solid",
  borderColor: "var(--color-border)",
  background: "var(--color-white)",
  color: "var(--color-text-secondary)",
  fontSize: "var(--text-base)",
  fontWeight: 600,
  fontFamily: "inherit",
  cursor: "pointer",
  userSelect: "none",
  transition: [
    "background var(--duration-fast) var(--ease-ui)",
    "color var(--duration-fast) var(--ease-ui)",
    "border-color var(--duration-fast) var(--ease-ui)",
  ].join(", "),
};

const pageButtonActiveStyle = {
  ...pageButtonStyle,
  borderColor: "var(--color-primary)",
  background: "var(--color-primary)",
  color: "var(--color-white)",
  fontWeight: 800,
};

const pageButtonDisabledStyle = {
  ...pageButtonStyle,
  opacity: 0.4,
  cursor: "not-allowed",
  pointerEvents: "none",
};

const pageButtonMobileStyle = {
  ...pageButtonStyle,
  height: 44,
  minWidth: 44,
  padding: "0 10px",
};

const pageButtonMobileDisabledStyle = {
  ...pageButtonMobileStyle,
  opacity: 0.4,
  cursor: "not-allowed",
  pointerEvents: "none",
};

function withNavPadding(valeur, avecTexte) {
  return {
    ...valeur,
    gap: 4,
    paddingLeft: avecTexte ? 14 : 10,
    paddingRight: avecTexte ? 14 : 10,
  };
}

export const Pagination = ({
  page,
  totalPages,
  pageSize,
  pageSizeOptions = [10, 20, 50, 100],
  totalRows,
  onPageChange,
  onPageSizeChange,
  compact = false,
  showPageSizeSelector = true,
  showFirstLast = false,
  maxPageButtons = compact ? 5 : 7,
}) => {
  const isMobile = useIsMobile(480);
  const pageRange = useMemo(
    () => getPageRange(page, totalPages, isMobile ? 3 : maxPageButtons),
    [page, totalPages, maxPageButtons, isMobile],
  );
  const premiereLigne = totalRows === 0 ? 0 : (page - 1) * pageSize + 1;
  const totalRows2 = totalRows === 0 ? 0 : Math.min(page * pageSize, totalRows);
  const condition = page <= 1;
  const aPage = page >= totalPages;
  return isMobile ? (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        width: "100%",
        justifyContent: "space-between",
      }}
    >
      <button
        onClick={() => onPageChange(page - 1)}
        disabled={condition}
        style={withNavPadding(
          condition ? pageButtonMobileDisabledStyle : pageButtonMobileStyle,
          true,
        )}
        aria-label="Page précédente"
      >
        <ChevronLeft size={16} />
      </button>
      <div
        style={{
          flex: 1,
          textAlign: "center",
          fontSize: "var(--text-md)",
          fontWeight: 700,
          color: "var(--color-text-secondary)",
          userSelect: "none",
        }}
      >
        {totalRows === 0 ? "Aucun résultat" : `Page ${page} / ${totalPages}`}
      </div>
      <button
        onClick={() => onPageChange(page + 1)}
        disabled={aPage}
        style={withNavPadding(
          aPage ? pageButtonMobileDisabledStyle : pageButtonMobileStyle,
          true,
        )}
        aria-label="Page suivante"
      >
        <ChevronRight size={16} />
      </button>
    </div>
  ) : (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: compact ? 4 : 8,
        flexWrap: "wrap",
      }}
    >
      {!compact && (
        <span
          style={{
            fontSize: "var(--text-sm)",
            color: "var(--color-text-muted)",
            whiteSpace: "nowrap",
            marginRight: 4,
          }}
        >
          {totalRows === 0
            ? "Aucun résultat"
            : `${premiereLigne}–${totalRows2} sur ${totalRows}`}
        </span>
      )}
      {showPageSizeSelector && onPageSizeChange && (
        <Tooltip content="Lignes par page" placement="top" delay={400}>
          <select
            value={pageSize}
            onChange={(event) => onPageSizeChange(Number(event.target.value))}
            aria-label="Lignes par page"
            style={{
              height: 30,
              padding: "0 24px 0 8px",
              borderRadius: "var(--radius-md)",
              borderWidth: 1,
              borderStyle: "solid",
              borderColor: "var(--color-border)",
              background: [
                "var(--color-white)",
                `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'`,
                "width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath",
                `d='M0 0l5 6 5-6z' fill='%236b7280'/%3E%3C/svg%3E")`,
                "no-repeat right 7px center",
              ].join(" "),
              fontSize: "var(--text-base)",
              fontWeight: 600,
              fontFamily: "inherit",
              color: "var(--color-text-secondary)",
              cursor: "pointer",
              outline: "none",
              appearance: "none",
            }}
          >
            {pageSizeOptions.map((pageSizeOption) => (
              <option key={pageSizeOption} value={pageSizeOption}>
                {pageSizeOption}
                {" / page"}
              </option>
            ))}
          </select>
        </Tooltip>
      )}
      {showFirstLast && (
        <Tooltip
          content="Première page"
          placement="top"
          delay={400}
          disabled={condition}
        >
          <button
            onClick={() => onPageChange(1)}
            disabled={condition}
            style={condition ? pageButtonDisabledStyle : pageButtonStyle}
            aria-label="Première page"
          >
            <ChevronsLeft size={13} />
          </button>
        </Tooltip>
      )}
      <Tooltip
        content="Page précédente"
        placement="top"
        delay={400}
        disabled={condition}
      >
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={condition}
          style={withNavPadding(
            condition ? pageButtonDisabledStyle : pageButtonStyle,
            false,
          )}
          aria-label="Page précédente"
        >
          <ChevronLeft size={13} />
          {!compact && <span>Préc.</span>}
        </button>
      </Tooltip>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 3,
        }}
      >
        {pageRange.map((item, index) =>
          item === "ellipsis" ? (
            <span
              key={`e-${index}`}
              style={{
                width: 28,
                textAlign: "center",
                fontSize: "var(--text-sm)",
                color: "var(--color-text-faint)",
                userSelect: "none",
              }}
            >
              …
            </span>
          ) : (
            <Tooltip
              key={item}
              content={
                item === page ? "Page actuelle" : `Aller à la page ${item}`
              }
              placement="top"
              delay={300}
            >
              <button
                onClick={() => onPageChange(item)}
                style={item === page ? pageButtonActiveStyle : pageButtonStyle}
                aria-label={
                  item === page
                    ? `Page ${item}, page actuelle`
                    : `Aller à la page ${item}`
                }
                aria-current={item === page ? "page" : undefined}
              >
                {item}
              </button>
            </Tooltip>
          ),
        )}
      </div>
      <Tooltip
        content="Page suivante"
        placement="top"
        delay={400}
        disabled={aPage}
      >
        <button
          onClick={() => onPageChange(page + 1)}
          disabled={aPage}
          style={withNavPadding(
            aPage ? pageButtonDisabledStyle : pageButtonStyle,
            false,
          )}
          aria-label="Page suivante"
        >
          {!compact && <span>Suiv.</span>}
          <ChevronRight size={13} />
        </button>
      </Tooltip>
      {showFirstLast && (
        <Tooltip
          content="Dernière page"
          placement="top"
          delay={400}
          disabled={aPage}
        >
          <button
            onClick={() => onPageChange(totalPages)}
            disabled={aPage}
            style={aPage ? pageButtonDisabledStyle : pageButtonStyle}
            aria-label="Dernière page"
          >
            <ChevronsRight size={13} />
          </button>
        </Tooltip>
      )}
      {compact && totalRows > 0 && (
        <span
          style={{
            fontSize: "var(--text-sm)",
            color: "var(--color-text-muted)",
            whiteSpace: "nowrap",
            marginLeft: 2,
          }}
        >
          {premiereLigne}–{totalRows2}
          {" / "}
          {totalRows}
        </span>
      )}
    </div>
  );
};
