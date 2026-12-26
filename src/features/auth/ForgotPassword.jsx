import { ChevronLeft, KeyRound, Shield } from "lucide-react";

export const ForgotPassword = ({ onBack, isMobile }) => (
  <div>
    <button type="button" onClick={onBack} className="login-back">
      <ChevronLeft size={15} aria-hidden="true" />
      Retour à la connexion
    </button>
    <p className="login-eyebrow">
      <KeyRound size={12} aria-hidden="true" />
      Assistance
    </p>
    <h1 className="login-title">Mot de passe oublié ?</h1>
    <p className="login-sub">
      La réinitialisation passe par l'administrateur du cabinet.
    </p>
    <div
      style={{
        padding: "var(--spacing-4)",
        borderRadius: "var(--radius-lg)",
        background: "var(--color-primary-light)",
        border: "1px solid var(--color-primary-xl)",
        marginTop: "var(--spacing-5)",
        marginBottom: "var(--spacing-4)",
      }}
    >
      <div
        style={{
          fontWeight: 700,
          fontSize: "var(--text-md)",
          color: "var(--color-primary)",
          marginBottom: 8,
          display: "flex",
          alignItems: "center",
          gap: 6,
        }}
      >
        <Shield size={14} aria-hidden="true" />
        Réinitialisation via administrateur
      </div>
      <p
        style={{
          fontSize: "var(--text-base)",
          color: "var(--color-text-secondary)",
          lineHeight: "var(--leading-normal)",
          margin: 0,
        }}
      >
        La réinitialisation par email n'est pas disponible en mode local.
        Contactez votre administrateur système pour réinitialiser votre mot de
        passe.
      </p>
    </div>
    <div
      style={{
        borderRadius: "var(--radius-md)",
        border: "1px solid var(--color-border)",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          padding: "var(--spacing-2) var(--spacing-3)",
          background: "var(--color-surface)",
          borderBottom: "1px solid var(--color-border)",
          fontSize: "var(--text-xs)",
          fontWeight: 700,
          color: "var(--color-text-faint)",
          textTransform: "uppercase",
          letterSpacing: "0.06em",
          display: "flex",
          alignItems: "center",
          gap: 6,
        }}
      >
        <span
          style={{
            display: "inline-block",
            width: 8,
            height: 8,
            borderRadius: "50%",
            background: "var(--color-success)",
            flexShrink: 0,
          }}
          aria-hidden="true"
        />
        Commande administrateur
      </div>
      <div
        style={{
          padding: "var(--spacing-3) var(--spacing-4)",
          background: "var(--color-white)",
        }}
      >
        <code
          style={{
            display: "block",
            fontFamily: "var(--font-mono)",
            fontSize: isMobile ? "var(--text-xs)" : "var(--text-sm)",
            color: "var(--color-text)",
            lineHeight: "var(--leading-relaxed)",
            wordBreak: "break-all",
          }}
        >
          node scripts/reset-password.js{" "}
          <span
            style={{
              color: "var(--color-primary)",
            }}
          >
            {"<email>"}
          </span>{" "}
          <span
            style={{
              color: "var(--color-success)",
            }}
          >
            {"<nouveau_mot_de_passe>"}
          </span>
        </code>
      </div>
    </div>
    <div
      className="mt-5 text-center"
      style={{
        fontSize: "var(--text-xs)",
        color: "var(--color-text-secondary)",
      }}
    >
      <Shield
        size={10}
        className="inline mr-1 align-middle"
        aria-hidden="true"
      />
      Application en réseau local · Pas d'accès internet requis
    </div>
  </div>
);
