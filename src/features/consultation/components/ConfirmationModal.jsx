import { RotateCcw } from "lucide-react";

export const ConfirmationModal = ({
  title,
  message,
  preview,
  onConfirm,
  onCancel,
}) => (
  <div
    style={{
      position: "fixed",
      inset: 0,
      zIndex: 9999,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "var(--spacing-4)",
    }}
  >
    <div
      onClick={onCancel}
      style={{
        position: "absolute",
        inset: 0,
        background: "rgba(0,0,0,0.4)",
        backdropFilter: "blur(2px)",
      }}
    />
    <div
      style={{
        position: "relative",
        width: "100%",
        maxWidth: 420,
        background: "var(--color-white)",
        borderRadius: "var(--radius-xl, 16px)",
        boxShadow: "var(--shadow-xl)",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          gap: "var(--spacing-3)",
          padding: "var(--spacing-4)",
        }}
      >
        <span
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 36,
            height: 36,
            borderRadius: "var(--radius-md)",
            background: "#fffbeb",
            border: "1px solid #fde68a",
            flexShrink: 0,
          }}
        >
          <RotateCcw
            size={16}
            style={{
              color: "#b45309",
            }}
          />
        </span>
        <div
          style={{
            flex: 1,
            minWidth: 0,
          }}
        >
          <div
            style={{
              fontSize: "var(--text-md)",
              fontWeight: 800,
              color: "var(--color-text)",
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontSize: "var(--text-sm)",
              color: "var(--color-text-secondary)",
              marginTop: 4,
              lineHeight: 1.5,
            }}
          >
            {message}
          </div>
        </div>
      </div>
      {preview && (
        <div
          style={{
            padding: "0 var(--spacing-4) var(--spacing-4)",
          }}
        >
          <div
            className="scroll-thin-auto"
            style={{
              maxHeight: 220,
              overflowY: "auto",
              padding: "var(--spacing-3)",
              borderRadius: "var(--radius-md)",
              border: "1px solid #fde68a",
              background: "#fffbeb",
            }}
          >
            {preview}
          </div>
        </div>
      )}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-end",
          gap: "var(--spacing-2)",
          padding: "var(--spacing-3) var(--spacing-4)",
          borderTop: "1px solid var(--color-border-subtle)",
          background: "var(--color-surface)",
        }}
      >
        <button
          type="button"
          onClick={onCancel}
          style={{
            height: "var(--btn-h-md)",
            padding: "0 var(--spacing-4)",
            borderRadius: "var(--radius-md)",
            border: "1px solid var(--color-border)",
            background: "var(--color-white)",
            color: "var(--color-text-secondary)",
            fontFamily: "inherit",
            fontWeight: 600,
            fontSize: "var(--text-base)",
            cursor: "pointer",
          }}
        >
          Annuler
        </button>
        <button
          type="button"
          onClick={onConfirm}
          style={{
            height: "var(--btn-h-md)",
            padding: "0 var(--spacing-4)",
            borderRadius: "var(--radius-md)",
            border: "none",
            background: "#b45309",
            color: "var(--color-white)",
            fontFamily: "inherit",
            fontWeight: 700,
            fontSize: "var(--text-base)",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "var(--spacing-2)",
          }}
        >
          <RotateCcw size={14} />
          Remplacer
        </button>
      </div>
    </div>
  </div>
);
