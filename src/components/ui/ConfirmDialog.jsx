import {
  Ban,
  CircleCheck,
  LoaderCircle,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { Modal, modalPrimaryButton, modalSecondaryButton } from "./Modal.jsx";
import { Z_INDEX } from "./zIndex.js";

const CONFIRM_VARIANTS = {
  danger: {
    bg: "var(--color-danger-bg)",
    color: "var(--color-danger)",
    Icon: Trash2,
  },
  warn: {
    bg: "var(--color-warn-bg)",
    color: "var(--color-warn)",
    Icon: Ban,
  },
  success: {
    bg: "var(--color-success-bg)",
    color: "var(--color-success)",
    Icon: CircleCheck,
  },
  info: {
    bg: "var(--color-primary-light)",
    color: "var(--color-primary)",
    Icon: TriangleAlert,
  },
};

export const ConfirmDialog = ({
  title,
  message,
  confirmLabel,
  cancelLabel = "Annuler",
  variant = "warn",
  icon,
  onConfirm,
  onCancel,
  busy = false,
}) => {
  const { bg, color, Icon } = CONFIRM_VARIANTS[variant];
  return (
    <Modal
      variant="center"
      isOpen
      onClose={onCancel}
      maxWidth={400}
      height="auto"
      zIndex={Z_INDEX.confirm}
      disableClose={busy}
      closeOnBackdrop={!busy}
      closeOnEscape={!busy}
      ariaLabel={typeof title == "string" ? title : "Confirmation"}
      hideHeader
      bodyPadding
      footer={
        <div
          style={{
            display: "flex",
            gap: "var(--spacing-2)",
            justifyContent: "flex-end",
            width: "100%",
          }}
        >
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            style={{
              ...modalSecondaryButton,
              opacity: busy ? 0.5 : 1,
              cursor: busy ? "not-allowed" : "pointer",
            }}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            style={{
              ...modalPrimaryButton,
              background: color,
              opacity: busy ? 0.8 : 1,
              cursor: busy ? "not-allowed" : "pointer",
              gap: "var(--spacing-1)",
            }}
          >
            {busy && (
              <LoaderCircle
                size={13}
                className="u-spin"
                style={{
                  flexShrink: 0,
                }}
              />
            )}
            {busy ? "En cours…" : confirmLabel}
          </button>
        </div>
      }
      footerAlign="end"
    >
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          gap: "var(--spacing-3)",
        }}
      >
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: "var(--radius-md)",
            background: bg,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          {icon ?? (
            <Icon
              size={18}
              style={{
                color,
              }}
            />
          )}
        </div>
        <div
          style={{
            minWidth: 0,
          }}
        >
          <div
            style={{
              fontWeight: 800,
              fontSize: "var(--text-md)",
              color: "var(--color-text)",
              marginBottom: 4,
              lineHeight: "var(--leading-tight)",
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontSize: "var(--text-sm)",
              color: "var(--color-text-muted)",
              lineHeight: "var(--leading-normal)",
            }}
          >
            {message}
          </div>
        </div>
      </div>
    </Modal>
  );
};
