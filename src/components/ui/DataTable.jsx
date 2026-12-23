import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  ChevronsUpDown,
  Download,
  Minus,
  RefreshCw,
  Search,
  Square,
  SquareCheckBig,
  X,
} from "lucide-react";
import { Pagination } from "./Pagination.jsx";
import { Tooltip } from "./Tooltip.jsx";
import { useIsMobile } from "../../hooks/useIsMobile.js";

function getScrollbarWidth() {
  if (typeof window === "undefined") {
    return 0;
  }
  const element = document.createElement("div");
  element.style.cssText =
    "overflow:scroll;position:absolute;top:-9999px;width:50px;height:50px;";
  document.body.appendChild(element);
  const calcul = element.offsetWidth - element.clientWidth;
  document.body.removeChild(element);
  return calcul;
}

const LoadingRow = ({ cols, dense }) => (
  <tr>
    {Array.from({
      length: cols,
    }).map((item, index) => (
      <td
        key={index}
        style={{
          padding: dense ? "8px 12px" : "12px 14px",
        }}
      >
        <div
          className="dt-skeleton-cell"
          style={{
            width: index === 0 ? "70%" : "90%",
          }}
        />
      </td>
    ))}
  </tr>
);

const SortIcon = ({ dir }) =>
  dir === "asc" ? (
    <ChevronUp
      size={11}
      style={{
        flexShrink: 0,
      }}
    />
  ) : dir === "desc" ? (
    <ChevronDown
      size={11}
      style={{
        flexShrink: 0,
      }}
    />
  ) : (
    <ChevronsUpDown
      size={11}
      style={{
        flexShrink: 0,
        opacity: 0.3,
      }}
    />
  );

const TableEmpty = ({ message, hasFilter, onReset, compact }) => (
  <div
    style={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: "var(--spacing-3)",
      padding: compact ? "28px 16px" : "48px 24px",
      textAlign: "center",
      color: "var(--color-text-muted)",
    }}
  >
    <div
      style={{
        width: compact ? 36 : 44,
        height: compact ? 36 : 44,
        borderRadius: "var(--radius-xl)",
        background: "var(--color-surface)",
        border: "1px solid var(--color-border)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "var(--color-text-faint)",
      }}
    >
      <Search size={compact ? 16 : 20} />
    </div>
    <div
      style={{
        fontSize: "var(--text-md)",
        fontWeight: 700,
        color: "var(--color-text-secondary)",
      }}
    >
      {message}
    </div>
    {hasFilter && onReset && (
      <button
        onClick={onReset}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "var(--spacing-1)",
          height: 34,
          padding: "0 var(--spacing-3)",
          borderRadius: "var(--radius-md)",
          border: "1px solid var(--color-border)",
          background: "var(--color-white)",
          color: "var(--color-text-secondary)",
          fontSize: "var(--text-base)",
          fontWeight: 600,
          cursor: "pointer",
          fontFamily: "inherit",
          minHeight: 44,
          marginTop: "var(--spacing-1)",
        }}
      >
        <RefreshCw size={12} />
        Réinitialiser
      </button>
    )}
  </div>
);

const RefreshingBar = ({ visible }) =>
  visible ? (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "var(--spacing-2)",
        padding: "6px var(--spacing-3)",
        fontSize: "var(--text-xs)",
        color: "var(--color-text-faint)",
        background: "var(--color-surface)",
        borderBottom: "1px solid var(--color-border-subtle)",
        flexShrink: 0,
      }}
    >
      <span>←</span>Faites défiler horizontalement pour voir toutes les colonnes
      <span>→</span>
    </div>
  ) : null;

function TableColgroup({ columns, selectable, isMobile }) {
  const largeurSelection = isMobile ? 44 : 40;
  const calcul =
    columns.reduce((acc, item) => acc + (item.minWidth ?? 120), 0) +
    (selectable ? largeurSelection : 0);
  return (
    <colgroup>
      {selectable && (
        <col
          style={{
            width: `${(largeurSelection / calcul) * 100}%`,
            minWidth: largeurSelection,
          }}
        />
      )}
      {columns.map((column) => {
        const minWidth = column.minWidth ?? 120;
        return (
          <col
            key={column.id}
            style={{
              width: `${(minWidth / calcul) * 100}%`,
              minWidth,
            }}
          />
        );
      })}
    </colgroup>
  );
}

function getSortTitle(valeur, direction) {
  return !valeur || direction === null
    ? "Trier par ordre croissant"
    : direction === "asc"
      ? "Trier par ordre décroissant"
      : "Annuler le tri";
}

function TableHeader({
  columns,
  selectable,
  sortCol,
  sortDir,
  handleSortClick,
  handleSelectAll,
  allPageSelected,
  somePageSelected,
  headPad,
  headMinH,
  isMobile,
}) {
  const content = allPageSelected ? "Tout désélectionner" : "Tout sélectionner";
  return (
    <>
      {selectable && (
        <th
          style={{
            padding: headPad,
            textAlign: "center",
            background: "var(--color-surface-raised)",
          }}
        >
          <Tooltip
            content={content}
            placement="bottom"
            delay={300}
            disabled={isMobile}
          >
            <button
              type="button"
              onClick={handleSelectAll}
              aria-label={content}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                padding: 0,
                display: "inline-flex",
                minWidth: isMobile ? 44 : undefined,
                minHeight: isMobile ? 44 : undefined,
                alignItems: "center",
                justifyContent: "center",
                color:
                  allPageSelected || somePageSelected
                    ? "var(--color-primary)"
                    : "var(--color-text-muted)",
              }}
            >
              {allPageSelected ? (
                <SquareCheckBig size={14} />
              ) : somePageSelected ? (
                <Minus size={14} />
              ) : (
                <Square size={14} />
              )}
            </button>
          </Tooltip>
        </th>
      )}
      {columns.map((column) => {
        const nonNonSortAccessor = !!column.sortAccessor;
        const valeur = sortCol === column.id;
        const sortTitle =
          nonNonSortAccessor && !isMobile
            ? getSortTitle(valeur, valeur ? sortDir : null)
            : undefined;
        return (
          <th
            key={column.id}
            onClick={
              nonNonSortAccessor ? () => handleSortClick(column.id) : undefined
            }
            style={{
              padding: headPad,
              textAlign: column.align ?? "left",
              fontSize: "var(--text-xs)",
              fontWeight: 800,
              textTransform: "uppercase",
              letterSpacing: "0.07em",
              color: valeur
                ? "var(--color-primary)"
                : "var(--color-text-muted)",
              cursor: nonNonSortAccessor ? "pointer" : "default",
              userSelect: "none",
              whiteSpace: "nowrap",
              background: "var(--color-surface-raised)",
              transition:
                "color var(--duration-fast) var(--ease-ui), background var(--duration-fast) var(--ease-ui)",
              overflow: "hidden",
              textOverflow: "ellipsis",
              minHeight: headMinH,
              ...column.headerStyle,
            }}
            onMouseEnter={
              nonNonSortAccessor && !isMobile
                ? (event) => {
                    if (!valeur) {
                      event.currentTarget.style.background =
                        "var(--color-surface)";
                    }
                  }
                : undefined
            }
            onMouseLeave={
              nonNonSortAccessor && !isMobile
                ? (event) => {
                    event.currentTarget.style.background =
                      "var(--color-surface-raised)";
                  }
                : undefined
            }
          >
            <Tooltip
              content={sortTitle ?? ""}
              placement="top"
              delay={500}
              disabled={!sortTitle}
            >
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  minHeight: headMinH,
                }}
              >
                {column.headerTooltip && !isMobile ? (
                  <Tooltip
                    content={column.headerTooltip}
                    placement="bottom"
                    delay={300}
                    disabled={isMobile}
                  >
                    <span>{column.header}</span>
                  </Tooltip>
                ) : (
                  column.header
                )}
                {nonNonSortAccessor && (
                  <SortIcon dir={valeur ? sortDir : null} />
                )}
              </span>
            </Tooltip>
          </th>
        );
      })}
    </>
  );
}

export function DataTable({
  data,
  columns,
  rowKey,
  bordered = true,
  striped = false,
  hover = true,
  dense = false,
  className,
  style,
  loading = false,
  emptyState,
  emptyMessage = "Aucune donnée",
  emptyFilterMessage = "Aucun résultat pour cette recherche",
  searchable = false,
  searchPlaceholder = "Rechercher…",
  searchAccessor,
  searchValue,
  onSearchChange,
  toolbarRight,
  toolbarLeft,
  showExport = false,
  onExport,
  sortColumnId,
  sortDirection,
  onSortChange,
  defaultSortColumnId,
  defaultSortDirection = null,
  selectable = false,
  selectedKeys,
  onSelectionChange,
  onRowClick,
  rowClassName,
  rowStyle,
  paginated = false,
  page,
  onPageChange,
  pageSize,
  onPageSizeChange,
  defaultPageSize = 20,
  pageSizeOptions = [10, 20, 50, 100],
  totalRows,
  footerLeft,
  showFooter = true,
}) {
  const isMobile = useIsMobile(768);
  const scrollbarWidth = useMemo(() => getScrollbarWidth(), []);
  const [valeur, setValeur] = useState("");
  const condition = searchValue !== undefined;
  const searchValue2 = condition ? (searchValue ?? "") : valeur;
  const changerRecherche = useCallback(
    (valeur) => {
      if (!condition) {
        setValeur(valeur);
      }
      onSearchChange?.(valeur);
    },
    [condition, onSearchChange],
  );
  const inputRef = useRef(null);
  const condition2 = sortColumnId !== undefined;
  const [valeur2, setValeur2] = useState(defaultSortColumnId ?? null);
  const [mesurerDefilement, setMesurerDefilement] =
    useState(defaultSortDirection);
  const sortColumnId2 = condition2 ? (sortColumnId ?? null) : valeur2;
  const sortDirection2 = condition2
    ? (sortDirection ?? null)
    : mesurerDefilement;
  const handleSortClick = useCallback(
    (valeur) => {
      let mesurerDefilement;
      if (sortColumnId2 !== valeur) {
        mesurerDefilement = "asc";
      } else {
        if (sortDirection2 === "asc") {
          mesurerDefilement = "desc";
        } else {
          if (sortDirection2 === "desc") {
            mesurerDefilement = null;
          } else {
            mesurerDefilement = "asc";
          }
        }
      }
      const valeur2 = mesurerDefilement === null ? null : valeur;
      if (!condition2) {
        setValeur2(valeur2);
        setMesurerDefilement(mesurerDefilement);
      }
      onSortChange?.(valeur2, mesurerDefilement);
    },
    [sortColumnId2, sortDirection2, condition2, onSortChange],
  );
  const condition3 = selectedKeys !== undefined;
  const [valeur3, setValeur3] = useState(new Set());
  const ensemble = useMemo(
    () => (condition3 ? new Set(selectedKeys) : valeur3),
    [condition3, selectedKeys, valeur3],
  );
  const changerSelection = useCallback(
    (valeur) => {
      if (!condition3) {
        setValeur3(valeur);
      }
      onSelectionChange?.(Array.from(valeur));
    },
    [condition3, onSelectionChange],
  );
  const condition4 = page !== undefined;
  const condition5 = pageSize !== undefined;
  const [valeur4, setValeur4] = useState(1);
  const [valeur5, setValeur5] = useState(defaultPageSize);
  const page2 = condition4 ? (page ?? 1) : valeur4;
  const pageSize2 = condition5 ? (pageSize ?? defaultPageSize) : valeur5;
  const handlePageChange = useCallback(
    (valeur) => {
      if (!condition4) {
        setValeur4(valeur);
      }
      onPageChange?.(valeur);
    },
    [condition4, onPageChange],
  );
  const changerTaillePage = useCallback(
    (valeur) => {
      if (!condition5) {
        setValeur5(valeur);
      }
      onPageSizeChange?.(valeur);
      if (!condition4) {
        setValeur4(1);
      }
      onPageChange?.(1);
    },
    [condition5, onPageSizeChange, condition4, onPageChange],
  );
  const donneesFiltrees = useMemo(() => {
    if (!searchValue2.trim()) {
      return data;
    }
    const searchValue = searchValue2.toLowerCase();
    return data.filter((item) =>
      searchAccessor
        ? searchAccessor(item).toLowerCase().includes(searchValue)
        : JSON.stringify(item).toLowerCase().includes(searchValue),
    );
  }, [data, searchValue2, searchAccessor]);
  const donneesTriees = useMemo(() => {
    if (!sortColumnId2 || !sortDirection2) {
      return donneesFiltrees;
    }
    const column = columns.find((column) => column.id === sortColumnId2);
    return column?.sortAccessor
      ? [...donneesFiltrees].sort((a, b) => {
          const condition = column.sortAccessor(a) ?? "";
          const condition2 = column.sortAccessor(b) ?? "";
          const comparaison =
            typeof condition == "number" && typeof condition2 == "number"
              ? condition - condition2
              : String(condition).localeCompare(String(condition2));
          return sortDirection2 === "asc" ? comparaison : -comparaison;
        })
      : donneesFiltrees;
  }, [donneesFiltrees, sortColumnId2, sortDirection2, columns]);
  const totalRows2 = totalRows ?? donneesTriees.length;
  const totalPages = Math.max(1, Math.ceil(totalRows2 / pageSize2));
  const donneesTriees2 = useMemo(
    () =>
      !paginated || totalRows !== undefined
        ? donneesTriees
        : donneesTriees.slice((page2 - 1) * pageSize2, page2 * pageSize2),
    [paginated, donneesTriees, page2, pageSize2, totalRows],
  );
  const hasFilter = searchValue2.trim() !== "";
  const donneesTrieesMappes = useMemo(
    () => donneesTriees2.map((donneesTriee) => rowKey(donneesTriee)),
    [donneesTriees2, rowKey],
  );
  const allPageSelected =
    donneesTrieesMappes.length > 0 &&
    donneesTrieesMappes.every((donneesTriee) => ensemble.has(donneesTriee));
  const somePageSelected = donneesTrieesMappes.some((donneesTriee) =>
    ensemble.has(donneesTriee),
  );
  const handleSelectAll = useCallback(() => {
    const ensemble2 = new Set(ensemble);
    if (allPageSelected) {
      donneesTrieesMappes.forEach((donneesTriee) =>
        ensemble2.delete(donneesTriee),
      );
    } else {
      donneesTrieesMappes.forEach((donneesTriee) =>
        ensemble2.add(donneesTriee),
      );
    }
    changerSelection(ensemble2);
  }, [allPageSelected, donneesTrieesMappes, ensemble, changerSelection]);
  const basculerLigne = useCallback(
    (valeur) => {
      const ensemble2 = new Set(ensemble);
      if (ensemble2.has(valeur)) {
        ensemble2.delete(valeur);
      } else {
        ensemble2.add(valeur);
      }
      changerSelection(ensemble2);
    },
    [ensemble, changerSelection],
  );
  const conteneurRef = useRef(null);
  const conteneurRef2 = useRef(null);
  useEffect(() => {
    if (isMobile) {
      return;
    }
    const conteneurEl = conteneurRef2.current;
    const conteneurEl2 = conteneurRef.current;
    if (!conteneurEl || !conteneurEl2) {
      return;
    }
    const onScroll = () => {
      conteneurEl2.scrollLeft = conteneurEl.scrollLeft;
    };
    conteneurEl.addEventListener("scroll", onScroll, {
      passive: true,
    });
    return () => conteneurEl.removeEventListener("scroll", onScroll);
  }, [isMobile]);
  const [defilable, setDefilable] = useState(false);
  useEffect(() => {
    const conteneurEl = conteneurRef2.current;
    if (!conteneurEl || !isMobile) {
      setDefilable(false);
      return;
    }
    const mesurerDefilement = () =>
      setDefilable(conteneurEl.scrollWidth > conteneurEl.clientWidth + 2);
    mesurerDefilement();
    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(mesurerDefilement);
      observer.observe(conteneurEl);
      return () => observer.disconnect();
    }
  }, [isMobile, loading, donneesTriees2.length, columns.length]);
  const searchable2 =
    searchable || !!toolbarLeft || !!toolbarRight || showExport;
  const showPageSizeSelector = typeof onPageSizeChange == "function";
  const totalRows3 = totalRows2;
  const paddingCellule = dense ? "7px 12px" : "11px 14px";
  const headPad = dense ? "8px 12px" : "10px 14px";
  const headMinH = isMobile ? 44 : undefined;
  const cols = columns.length + (selectable ? 1 : 0);
  const objet = {
    display: "inline-flex",
    alignItems: "center",
    gap: "var(--spacing-1)",
    height: 34,
    padding: "0 var(--spacing-3)",
    borderRadius: "var(--radius-md)",
    border: "1px solid var(--color-border)",
    background: "var(--color-white)",
    color: "var(--color-text-secondary)",
    fontSize: "var(--text-base)",
    fontWeight: 600,
    cursor: "pointer",
    fontFamily: "inherit",
    flexShrink: 0,
    whiteSpace: "nowrap",
  };
  const objet2 = {
    width: "100%",
    minWidth: columns.reduce(
      (acc, item) => acc + (item.minWidth ?? 120),
      selectable ? 40 : 0,
    ),
    borderCollapse: "collapse",
    fontSize: "var(--text-base)",
    tableLayout: "fixed",
  };
  const objet3 = {
    columns,
    selectable,
    sortCol: sortColumnId2,
    sortDir: sortDirection2,
    handleSortClick,
    handleSelectAll,
    allPageSelected,
    somePageSelected,
    headPad,
    headMinH,
    isMobile,
  };
  const renderCorps = () =>
    loading ? (
      Array.from({
        length: pageSize2 > 10 ? 8 : 5,
      }).map((item, index) => (
        <LoadingRow key={index} cols={cols} dense={dense} />
      ))
    ) : donneesTriees2.length === 0 ? (
      <tr>
        <td colSpan={cols}>
          {emptyState ?? (
            <TableEmpty
              message={hasFilter ? emptyFilterMessage : emptyMessage}
              hasFilter={hasFilter}
              onReset={hasFilter ? () => changerRecherche("") : undefined}
              compact={isMobile}
            />
          )}
        </td>
      </tr>
    ) : (
      donneesTriees2.map((donneesTriee, index) => {
        const resultat = rowKey(donneesTriee);
        const estSelectionnee = ensemble.has(resultat);
        const nonNonOnRowClick = !!onRowClick || selectable;
        return (
          <tr
            key={resultat}
            onClick={
              nonNonOnRowClick
                ? () => {
                    if (selectable) {
                      basculerLigne(resultat);
                    }
                    onRowClick?.(donneesTriee);
                  }
                : undefined
            }
            className={rowClassName?.(donneesTriee)}
            style={{
              background: estSelectionnee
                ? "var(--color-primary-light)"
                : striped && index % 2 === 1
                  ? "var(--color-surface-raised)"
                  : "var(--color-white)",
              borderBottom: "1px solid var(--color-border-subtle)",
              cursor: nonNonOnRowClick ? "pointer" : "default",
              transition: "background var(--duration-fast) var(--ease-ui)",
              ...rowStyle?.(donneesTriee),
            }}
            onMouseEnter={
              hover && !isMobile
                ? (event) => {
                    if (!estSelectionnee) {
                      event.currentTarget.style.background =
                        "var(--color-surface)";
                    }
                  }
                : undefined
            }
            onMouseLeave={
              hover && !isMobile
                ? (event) => {
                    event.currentTarget.style.background = estSelectionnee
                      ? "var(--color-primary-light)"
                      : striped && index % 2 === 1
                        ? "var(--color-surface-raised)"
                        : "var(--color-white)";
                  }
                : undefined
            }
          >
            {selectable && (
              <td
                style={{
                  padding: paddingCellule,
                  textAlign: "center",
                  width: isMobile ? 44 : 40,
                }}
                onClick={(event) => {
                  event.stopPropagation();
                  basculerLigne(resultat);
                }}
              >
                <span
                  style={{
                    display: "inline-flex",
                    minWidth: isMobile ? 44 : undefined,
                    minHeight: isMobile ? 44 : undefined,
                    alignItems: "center",
                    justifyContent: "center",
                    color: estSelectionnee
                      ? "var(--color-primary)"
                      : "var(--color-text-muted)",
                  }}
                >
                  {estSelectionnee ? (
                    <SquareCheckBig size={14} />
                  ) : (
                    <Square size={14} />
                  )}
                </span>
              </td>
            )}
            {columns.map((column) => (
              <td
                key={column.id}
                style={{
                  padding: paddingCellule,
                  verticalAlign: "middle",
                  textAlign: column.align ?? "left",
                  overflow: "hidden",
                  ...column.cellStyle,
                }}
              >
                {column.cell(donneesTriee, index)}
              </td>
            ))}
          </tr>
        );
      })
    );
  return (
    <>
      <style>{`
        @keyframes dt-shimmer {
          0%   { background-position:  200% 0; }
          100% { background-position: -200% 0; }
        }
        .dt-skeleton-cell {
          height: 12px; border-radius: var(--radius-xs);
          background: linear-gradient(90deg,
            var(--color-border-subtle) 25%, var(--color-border) 50%, var(--color-border-subtle) 75%);
          background-size: 200% 100%; animation: dt-shimmer 1.4s ease infinite;
        }
        .dt-scroll::-webkit-scrollbar        { width: 6px; height: 6px; }
        .dt-scroll::-webkit-scrollbar-track  { background: transparent; }
        .dt-scroll::-webkit-scrollbar-thumb  { background: var(--color-border); border-radius: var(--radius-full); }
        .dt-scroll::-webkit-scrollbar-thumb:hover { background: var(--color-text-faint); }
        .dt-scroll::-webkit-scrollbar-corner { background: transparent; }
      `}</style>
      <div
        className={className}
        style={{
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          height: "100%",
          ...style,
        }}
      >
        {searchable2 && (
          <div
            style={{
              display: "flex",
              alignItems: isMobile ? "flex-start" : "center",
              gap: "var(--spacing-2)",
              marginBottom: 10,
              flexDirection: isMobile ? "column" : "row",
              flexShrink: 0,
            }}
          >
            {isMobile ? (
              <>
                {toolbarLeft && (
                  <div
                    style={{
                      width: "100%",
                    }}
                  >
                    {toolbarLeft}
                  </div>
                )}
                {searchable && (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "var(--spacing-2)",
                      padding: "0 var(--spacing-3)",
                      height: 40,
                      borderRadius: "var(--radius-md)",
                      border: "1.5px solid var(--color-border)",
                      background: "var(--color-white)",
                      width: "100%",
                    }}
                  >
                    <Search
                      size={12}
                      style={{
                        color: "var(--color-text-muted)",
                        flexShrink: 0,
                      }}
                    />
                    <input
                      ref={inputRef}
                      value={searchValue2}
                      onChange={(event) => {
                        changerRecherche(event.target.value);
                        if (!condition4) {
                          setValeur4(1);
                        }
                      }}
                      placeholder={searchPlaceholder}
                      aria-label={searchPlaceholder}
                      style={{
                        flex: 1,
                        border: "none",
                        background: "transparent",
                        outline: "none",
                        fontSize: 16,
                        color: "var(--color-text)",
                        fontFamily: "inherit",
                      }}
                    />
                    {searchValue2 && (
                      <button
                        onClick={() => {
                          changerRecherche("");
                          inputRef.current?.focus();
                        }}
                        style={{
                          width: 28,
                          height: 28,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          border: "none",
                          background: "transparent",
                          cursor: "pointer",
                          color: "var(--color-text-muted)",
                          borderRadius: "var(--radius-sm)",
                        }}
                        aria-label="Effacer la recherche"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>
                )}
                {toolbarRight && (
                  <div
                    style={{
                      width: "100%",
                      display: "flex",
                      justifyContent: "flex-end",
                    }}
                  >
                    {toolbarRight}
                  </div>
                )}
              </>
            ) : (
              <>
                {toolbarLeft}
                {searchable && (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "var(--spacing-2)",
                      padding: "0 var(--spacing-3)",
                      height: 34,
                      borderRadius: "var(--radius-md)",
                      border: "1.5px solid var(--color-border)",
                      background: "var(--color-white)",
                      flex: 1,
                      minWidth: 180,
                      maxWidth: 320,
                    }}
                  >
                    <Search
                      size={12}
                      style={{
                        color: "var(--color-text-muted)",
                        flexShrink: 0,
                      }}
                    />
                    <input
                      ref={inputRef}
                      value={searchValue2}
                      onChange={(event) => {
                        changerRecherche(event.target.value);
                        if (!condition4) {
                          setValeur4(1);
                        }
                      }}
                      placeholder={searchPlaceholder}
                      aria-label={searchPlaceholder}
                      style={{
                        flex: 1,
                        border: "none",
                        background: "transparent",
                        outline: "none",
                        fontSize: "var(--text-base)",
                        color: "var(--color-text)",
                        fontFamily: "inherit",
                      }}
                    />
                    {searchValue2 && (
                      <Tooltip
                        content="Effacer la recherche"
                        placement="top"
                        delay={400}
                      >
                        <button
                          onClick={() => {
                            changerRecherche("");
                            inputRef.current?.focus();
                          }}
                          style={{
                            width: 24,
                            height: 24,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            border: "none",
                            background: "transparent",
                            cursor: "pointer",
                            color: "var(--color-text-muted)",
                            borderRadius: "var(--radius-sm)",
                          }}
                          aria-label="Effacer la recherche"
                        >
                          <X size={12} />
                        </button>
                      </Tooltip>
                    )}
                  </div>
                )}
                <div
                  style={{
                    flex: 1,
                  }}
                />
                {toolbarRight}
                {showExport && (
                  <Tooltip
                    content="Exporter les données en CSV"
                    placement="left"
                    delay={400}
                  >
                    <button
                      onClick={onExport}
                      style={objet}
                      aria-label="Exporter les données"
                    >
                      <Download size={13} />
                      Exporter
                    </button>
                  </Tooltip>
                )}
              </>
            )}
          </div>
        )}
        <div
          style={{
            flex: 1,
            minHeight: 0,
            display: "flex",
            flexDirection: "column",
            borderRadius: bordered ? "var(--radius-lg)" : undefined,
            border: bordered ? "1px solid var(--color-border)" : undefined,
            background: "var(--color-white)",
            overflow: "hidden",
            boxShadow: bordered ? "var(--shadow-xs)" : undefined,
          }}
        >
          <RefreshingBar visible={isMobile && defilable} />
          {isMobile ? (
            <div
              ref={conteneurRef2}
              className="dt-scroll"
              style={{
                flex: 1,
                minHeight: 0,
                overflowX: "auto",
                overflowY: "auto",
                overscrollBehavior: "contain",
              }}
            >
              <table style={objet2}>
                <TableColgroup
                  columns={columns}
                  selectable={selectable}
                  isMobile
                />
                <thead>
                  <tr
                    style={{
                      position: "sticky",
                      top: 0,
                      zIndex: 2,
                    }}
                  >
                    {TableHeader({
                      ...objet3,
                      isMobile: true,
                    })}
                  </tr>
                </thead>
                <tbody>{renderCorps()}</tbody>
              </table>
            </div>
          ) : (
            <>
              <div
                ref={conteneurRef}
                style={{
                  flexShrink: 0,
                  overflowX: "hidden",
                  background: "var(--color-surface-raised)",
                  borderBottom: "1px solid var(--color-border)",
                  boxShadow: "0 1px 0 rgba(11,29,46,0.03)",
                  paddingRight: scrollbarWidth,
                }}
              >
                <table style={objet2}>
                  <TableColgroup
                    columns={columns}
                    selectable={selectable}
                    isMobile={false}
                  />
                  <thead>
                    <tr>
                      {TableHeader({
                        ...objet3,
                        isMobile: false,
                      })}
                    </tr>
                  </thead>
                </table>
              </div>
              <div
                ref={conteneurRef2}
                className="dt-scroll"
                style={{
                  flex: 1,
                  minHeight: 0,
                  overflowX: "auto",
                  overflowY: "auto",
                  overscrollBehavior: "contain",
                }}
              >
                <table style={objet2}>
                  <TableColgroup
                    columns={columns}
                    selectable={selectable}
                    isMobile={false}
                  />
                  <tbody>{renderCorps()}</tbody>
                </table>
              </div>
            </>
          )}
          {showFooter && !loading && (
            <div
              style={{
                padding: isMobile
                  ? "8px var(--spacing-3)"
                  : "9px var(--spacing-4)",
                borderTop: "1px solid var(--color-border-subtle)",
                display: "flex",
                alignItems: isMobile ? "flex-start" : "center",
                flexDirection: isMobile ? "column" : "row",
                justifyContent: isMobile ? undefined : "space-between",
                gap: isMobile ? 8 : 12,
                flexShrink: 0,
                background: "var(--color-surface-raised)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                {footerLeft ?? (
                  <span
                    style={{
                      fontSize: "var(--text-sm)",
                      color: "var(--color-text-muted)",
                      fontWeight: 500,
                    }}
                  >
                    {selectable && ensemble.size > 0 && (
                      <span
                        style={{
                          marginRight: 8,
                          fontWeight: 700,
                          color: "var(--color-primary)",
                        }}
                      >
                        {ensemble.size}
                        {" sélectionné"}
                        {ensemble.size > 1 ? "s" : ""}
                      </span>
                    )}
                    {totalRows3}
                    {" résultat"}
                    {totalRows3 > 1 ? "s" : ""}
                    {hasFilter &&
                      !totalRows &&
                      data.length !== donneesFiltrees.length &&
                      ` sur ${data.length}`}
                  </span>
                )}
              </div>
              {paginated && (
                <div
                  style={{
                    width: isMobile ? "100%" : undefined,
                  }}
                >
                  <Pagination
                    page={page2}
                    totalPages={totalPages}
                    pageSize={pageSize2}
                    pageSizeOptions={pageSizeOptions}
                    totalRows={totalRows2}
                    onPageChange={handlePageChange}
                    onPageSizeChange={
                      showPageSizeSelector ? changerTaillePage : undefined
                    }
                    showPageSizeSelector={showPageSizeSelector}
                    compact
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
