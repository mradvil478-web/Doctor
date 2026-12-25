import { ChevronLeft, Lock, Shield } from "lucide-react";

export const ForgotPassword = ({ onBack, isMobile }) => (
  <div>
    <button
      type="button"
      onClick={onBack}
      className="flex items-center gap-1.5 bg-transparent border-none cursor-pointer font-semibold mb-7 p-0 font-[inherit] transition-colors"
      style={{
        fontSize: "var(--text-base)",
        color: "var(--color-text-secondary)",
      }}
    >
      <ChevronLeft size={15} aria-hidden="true" />
      Retour
    </button>
    <div
      className="flex items-center justify-center mb-5"
      style={{
        width: "52px",
        height: "52px",
        borderRadius: "var(--radius-xl)",
        background: "var(--color-primary-light)",
        color: "var(--color-primary)",
      }}
    >
      <Lock size={24} aria-hidden="true" />
    </div>
    <h1
      className="font-extrabold mb-1.5"
      style={{
        fontSize: "22px",
        color: "var(--color-text)",
        fontFamily: "var(--font-heading)",
      }}
    >
      Mot de passe oublié ?
    </h1>
    <p
      className="mb-6 leading-relaxed"
      style={{
        fontSize: "var(--text-md)",
        color: "var(--color-text-muted)",
      }}
    >
      Cette application fonctionne en réseau local.
    </p>
    <div
      style={{
        padding: "var(--spacing-4)",
        borderRadius: "var(--radius-lg)",
        background: "var(--color-primary-light)",
        border: "1px solid var(--color-primary-xl)",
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
        color: "var(--color-text-faint)",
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
