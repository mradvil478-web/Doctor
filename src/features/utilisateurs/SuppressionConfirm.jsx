import { useState } from "react";
import { CircleX, LoaderCircle, Trash2, TriangleAlert } from "lucide-react";
import { userButtonBase } from "./utilisateursUtils.js";

export const SuppressionConfirm = ({ nom, onConfirm, onCancel, loading }) => {
  const [checked, setChecked] = useState(false);
  const nonChecked = !checked || loading;
  return (
    <div
      style={{
        padding: "var(--spacing-4)",
        borderRadius: "var(--radius-lg)",
        border: "1.5px solid var(--color-danger-border)",
        background: "var(--color-danger-bg)",
        display: "flex",
        flexDirection: "column",
        gap: "var(--spacing-3)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "var(--spacing-3)",
        }}
      >
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: "var(--radius-lg)",
            background: "var(--color-danger)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <TriangleAlert
            size={20}
            style={{
              color: "#fff",
            }}
          />
        </div>
        <div>
          <div
            style={{
              fontSize: "var(--text-md)",
              fontWeight: 800,
              color: "var(--color-danger)",
              lineHeight: "var(--leading-tight)",
            }}
          >
            Action irréversible
          </div>
          <div
            style={{
              fontSize: "var(--text-sm)",
              color: "var(--color-danger)",
              opacity: 0.8,
              marginTop: 2,
            }}
          >
            {"Supprimer "}
            <strong>{nom}</strong>
            {" définitivement ?"}
          </div>
        </div>
      </div>
      <label
        style={{
          display: "flex",
          alignItems: "center",
          gap: "var(--spacing-2)",
          cursor: "pointer",
          padding: "var(--spacing-3)",
          borderRadius: "var(--radius-md)",
          background: "rgba(255,255,255,0.7)",
          border: `1.5px solid ${checked ? "var(--color-danger)" : "var(--color-danger-border)"}`,
          fontSize: "var(--text-sm)",
          fontWeight: 600,
          color: "var(--color-danger)",
          userSelect: "none",
          transition: "border-color var(--duration-fast) var(--ease-ui)",
        }}
      >
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => setChecked(event.target.checked)}
          style={{
            width: 16,
            height: 16,
            accentColor: "var(--color-danger)",
            cursor: "pointer",
          }}
        />
        {"Je confirme la suppression de "}
        {nom}
      </label>
      <div
        style={{
          display: "flex",
          gap: "var(--spacing-2)",
        }}
      >
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          style={{
            ...userButtonBase,
            flex: 1,
            height: "var(--btn-h-md)",
            padding: "0 var(--spacing-3)",
            border: "1px solid var(--color-danger-border)",
            background: "rgba(255,255,255,0.7)",
            color: "var(--color-danger)",
          }}
        >
          <CircleX size={13} />
          Annuler
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={nonChecked}
          style={{
            ...userButtonBase,
            flex: 1,
            height: "var(--btn-h-md)",
            padding: "0 var(--spacing-3)",
            background: nonChecked
              ? "var(--color-border)"
              : "var(--color-danger)",
            color: nonChecked
              ? "var(--color-text-muted)"
              : "var(--color-white)",
            cursor: nonChecked ? "not-allowed" : "pointer",
          }}
        >
          {loading ? (
            <>
              <LoaderCircle size={13} className="u-spin" />
              Suppression…
            </>
          ) : (
            <>
              <Trash2 size={13} />
              Supprimer définitivement
            </>
          )}
        </button>
      </div>
    </div>
  );
};
