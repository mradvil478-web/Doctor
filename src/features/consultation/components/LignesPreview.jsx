import { formatDesignation, formatQsp } from "../../../utils/prescription.js";

export const LignesPreview = ({ lignes }) => (
  <div
    style={{
      display: "flex",
      flexDirection: "column",
      gap: "var(--spacing-2)",
    }}
  >
    {lignes.map((ligne, index) => {
      const resultat = formatQsp(ligne);
      return (
        <div
          key={`${ligne.designation}-${index}`}
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 2,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "var(--spacing-2)",
            }}
          >
            <span
              style={{
                minWidth: 18,
                fontWeight: 800,
                fontSize: "var(--text-sm)",
                color: "var(--color-primary)",
                flexShrink: 0,
              }}
            >
              {index + 1}.
            </span>
            <span
              style={{
                flex: "1 1 auto",
                minWidth: 0,
                fontSize: "var(--text-sm)",
                fontWeight: 700,
                color: "var(--color-text)",
                overflowWrap: "anywhere",
              }}
            >
              {formatDesignation(ligne)}
            </span>
            <span
              style={{
                flex: "1 1 12px",
                minWidth: 10,
                alignSelf: "center",
                height: 0,
                borderBottom: "1px dotted var(--color-border)",
                margin: "0 2px",
              }}
            />
            <span
              style={{
                fontSize: "var(--text-sm)",
                fontWeight: 800,
                color: "var(--color-primary)",
                whiteSpace: "nowrap",
                flexShrink: 0,
              }}
            >
              {resultat}
            </span>
          </div>
          {ligne.posologie && (
            <div
              style={{
                marginLeft: 24,
                fontSize: "var(--text-sm)",
                fontWeight: 500,
                color: "var(--color-text-secondary)",
                fontStyle: "italic",
                overflowWrap: "anywhere",
              }}
            >
              {ligne.posologie}
            </div>
          )}
        </div>
      );
    })}
  </div>
);
