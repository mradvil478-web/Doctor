import { useState } from "react";
import { createPortal } from "react-dom";
import { Eye, EyeOff, Key, LoaderCircle, TriangleAlert, X } from "lucide-react";
import { useToast } from "../../components/ui/Toast.jsx";
import { PasswordStrength, evaluerMotDePasse } from "./PasswordStrength.jsx";
import { FormField, getUserInputStyle } from "./UtilisateursFields.jsx";
import {
  Z_DRAWER,
  Z_DRAWER_OVERLAY,
  formatNomUtilisateur,
  useBodyScrollLock,
  useOnEscape,
  userButtonBase,
  userSecondaryButton,
} from "./utilisateursUtils.js";
import { utilisateursApi } from "../../services/utilisateursApi.js";

export const ResetPasswordModal = ({
  user,
  isOpen,
  onClose,
  onDone,
  isMobile,
}) => {
  const toast = useToast();
  const [nouveauMotDePasse, setNouveauMotDePasse] = useState("");
  const [motDePasseVisible, setMotDePasseVisible] = useState(false);
  const [enregistrement, setEnregistrement] = useState(false);
  const [soumis, setSoumis] = useState(false);
  useBodyScrollLock(isOpen);
  useOnEscape(isOpen, onClose);
  const resultat = evaluerMotDePasse(nouveauMotDePasse);
  const erreurMotDePasse =
    soumis && resultat.score < 5 ? "Mot de passe insuffisant" : "";
  const reinitialiserMotDePasse = async () => {
    setSoumis(true);
    if (!(resultat.score < 5)) {
      setEnregistrement(true);
      try {
        await utilisateursApi.resetPassword(user.utilisateur_id, {
          nouveau_mot_de_passe: nouveauMotDePasse,
        });
        toast.success(
          "Mot de passe réinitialisé",
          `Sessions révoquées pour ${formatNomUtilisateur(user)}`,
          {
            duration: 5000,
          },
        );
        onDone();
        onClose();
      } catch (error) {
        toast.error("Échec", error instanceof Error ? error.message : "Erreur");
      } finally {
        setEnregistrement(false);
      }
    }
  };
  return isOpen
    ? createPortal(
        <>
          <div
            onClick={onClose}
            style={{
              position: "fixed",
              inset: 0,
              background: "var(--color-overlay)",
              zIndex: Z_DRAWER_OVERLAY,
              animation: "anim-overlay-in 0.2s var(--ease-out) both",
            }}
          />
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: Z_DRAWER,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: isMobile ? 12 : 24,
              pointerEvents: "none",
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="reset-pwd-title"
              onClick={(event) => event.stopPropagation()}
              style={{
                width: isMobile ? "100%" : 480,
                maxWidth: "100%",
                background: "var(--color-white)",
                borderRadius: "var(--radius-xl)",
                boxShadow: "var(--shadow-2xl)",
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
                animation: "anim-scale-in 0.2s var(--ease-spring) both",
                pointerEvents: "auto",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: isMobile
                    ? "var(--spacing-4)"
                    : "var(--spacing-5) var(--spacing-6)",
                  borderBottom: "1px solid var(--color-border)",
                  flexShrink: 0,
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
                      background: "var(--color-warn-bg)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Key
                      size={20}
                      style={{
                        color: "var(--color-warn)",
                      }}
                    />
                  </div>
                  <div>
                    <h2
                      id="reset-pwd-title"
                      style={{
                        fontSize: "var(--text-xl)",
                        fontWeight: 800,
                        color: "var(--color-text)",
                        fontFamily: "var(--font-heading)",
                        margin: 0,
                      }}
                    >
                      Réinitialiser le mot de passe
                    </h2>
                    <p
                      style={{
                        fontSize: "var(--text-sm)",
                        color: "var(--color-text-muted)",
                        margin: 0,
                        marginTop: 2,
                      }}
                    >
                      {formatNomUtilisateur(user)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Fermer"
                  style={{
                    width: isMobile ? "var(--touch-target)" : 36,
                    height: isMobile ? "var(--touch-target)" : 36,
                    borderRadius: "var(--radius-md)",
                    border: "1px solid var(--color-border)",
                    background: "var(--color-surface)",
                    color: "var(--color-text-muted)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                  }}
                >
                  <X size={16} />
                </button>
              </div>
              <div
                style={{
                  padding: isMobile
                    ? "var(--spacing-4)"
                    : "var(--spacing-5) var(--spacing-6)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "var(--spacing-4)",
                }}
              >
                <div className="ui-alert ui-alert--warn">
                  <span className="ui-alert__icon">
                    <TriangleAlert size={13} />
                  </span>
                  <div className="ui-alert__body">
                    <div className="ui-alert__title">
                      Toutes les sessions seront révoquées
                    </div>
                    <div>
                      L'utilisateur devra se reconnecter avec le nouveau mot de
                      passe.
                    </div>
                  </div>
                </div>
                <FormField
                  label="Nouveau mot de passe"
                  required
                  error={erreurMotDePasse}
                  hint="Min. 12 caractères, majuscule, minuscule, chiffre, spécial"
                >
                  <div
                    style={{
                      position: "relative",
                    }}
                  >
                    <input
                      type={motDePasseVisible ? "text" : "password"}
                      value={nouveauMotDePasse}
                      onChange={(event) =>
                        setNouveauMotDePasse(event.target.value)
                      }
                      placeholder="••••••••••••"
                      style={{
                        ...getUserInputStyle(!!erreurMotDePasse),
                        paddingRight: 44,
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setMotDePasseVisible((prev) => !prev)}
                      style={{
                        position: "absolute",
                        right: 12,
                        top: "50%",
                        transform: "translateY(-50%)",
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        color: "var(--color-text-muted)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: 0,
                      }}
                    >
                      {motDePasseVisible ? (
                        <EyeOff size={16} />
                      ) : (
                        <Eye size={16} />
                      )}
                    </button>
                  </div>
                  {nouveauMotDePasse && (
                    <PasswordStrength password={nouveauMotDePasse} />
                  )}
                </FormField>
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: isMobile
                    ? "var(--spacing-4)"
                    : "var(--spacing-4) var(--spacing-6)",
                  borderTop: "1px solid var(--color-border)",
                  flexShrink: 0,
                  background: "var(--color-surface-raised)",
                }}
              >
                <button
                  type="button"
                  onClick={onClose}
                  disabled={enregistrement}
                  style={{
                    ...userSecondaryButton,
                    opacity: enregistrement ? 0.5 : 1,
                  }}
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={() => {
                    reinitialiserMotDePasse();
                  }}
                  disabled={enregistrement || resultat.score < 5}
                  style={{
                    ...userButtonBase,
                    height: "var(--btn-h-md)",
                    padding: "0 var(--spacing-4)",
                    background:
                      enregistrement || resultat.score < 5
                        ? "var(--color-border)"
                        : "var(--color-warn)",
                    color:
                      enregistrement || resultat.score < 5
                        ? "var(--color-text-muted)"
                        : "var(--color-white)",
                    cursor:
                      enregistrement || resultat.score < 5
                        ? "not-allowed"
                        : "pointer",
                    gap: "var(--spacing-2)",
                  }}
                >
                  {enregistrement ? (
                    <>
                      <LoaderCircle size={14} className="u-spin" />
                      Réinitialisation…
                    </>
                  ) : (
                    <>
                      <Key size={14} />
                      Réinitialiser
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </>,
        document.body,
      )
    : null;
};
