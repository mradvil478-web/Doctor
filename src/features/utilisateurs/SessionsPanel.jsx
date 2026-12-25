import { useCallback, useEffect, useState } from "react";
import { LoaderCircle, LogOut, Monitor } from "lucide-react";
import { useToast } from "../../components/ui/Toast.jsx";
import { ErrorAlert } from "./UtilisateursFields.jsx";
import { formatDateHeure, userButtonBase } from "./utilisateursUtils.js";
import { utilisateursApi } from "../../services/utilisateursApi.js";

export const SessionsPanel = ({ userId, onRevoke, isMobile }) => {
  const toast = useToast();
  const [sessions, setSessions] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [revocationEnCours, setRevocationEnCours] = useState(false);
  const [message, setMessage] = useState(null);
  const chargerSessions = useCallback(() => {
    let annule = false;
    setChargement(true);
    utilisateursApi
      .getSessions(userId)
      .then((resultat) => {
        if (!annule) {
          setSessions(resultat);
        }
      })
      .catch((error) => {
        if (!annule) {
          setMessage(error instanceof Error ? error.message : "Erreur");
        }
      })
      .finally(() => {
        if (!annule) {
          setChargement(false);
        }
      });
    return () => {
      annule = true;
    };
  }, [userId]);
  useEffect(() => chargerSessions(), [chargerSessions]);
  const revoquerTout = async () => {
    setRevocationEnCours(true);
    try {
      const resultatRevocation = await utilisateursApi.revokeSessions(userId);
      toast.success(
        "Sessions révoquées",
        `${resultatRevocation.sessions_revoquees} session(s) terminée(s)`,
        {
          duration: 4000,
        },
      );
      onRevoke();
      chargerSessions();
    } catch (error) {
      toast.error("Échec", error instanceof Error ? error.message : "Erreur");
    } finally {
      setRevocationEnCours(false);
    }
  };
  return chargement ? (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "var(--spacing-8)",
        gap: "var(--spacing-2)",
        color: "var(--color-text-muted)",
      }}
    >
      <LoaderCircle
        size={18}
        className="u-spin"
        style={{
          color: "var(--color-primary)",
        }}
      />
      Chargement…
    </div>
  ) : message ? (
    <ErrorAlert message={message} />
  ) : (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "var(--spacing-3)",
      }}
    >
      {sessions.length === 0 ? (
        <div
          style={{
            textAlign: "center",
            padding: "var(--spacing-8)",
            color: "var(--color-text-faint)",
          }}
        >
          <Monitor
            size={28}
            style={{
              margin: "0 auto var(--spacing-2)",
              opacity: 0.3,
            }}
          />
          <div
            style={{
              fontSize: "var(--text-md)",
              fontWeight: 600,
            }}
          >
            Aucune session active
          </div>
        </div>
      ) : (
        <>
          {sessions.map((session) => (
            <div
              key={session.session_id}
              style={{
                padding: "var(--spacing-3)",
                borderRadius: "var(--radius-lg)",
                border: "1px solid var(--color-border)",
                background: "var(--color-white)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--spacing-2)",
                  marginBottom: 4,
                }}
              >
                <Monitor
                  size={13}
                  style={{
                    color: "var(--color-text-muted)",
                    flexShrink: 0,
                  }}
                />
                <span
                  style={{
                    fontSize: "var(--text-sm)",
                    fontWeight: 700,
                    color: "var(--color-text)",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {session.device ?? "Appareil inconnu"}
                </span>
                <span
                  style={{
                    marginLeft: "auto",
                    fontSize: "var(--text-xs)",
                    fontWeight: 700,
                    padding: "1px 6px",
                    borderRadius: "var(--radius-full)",
                    background: "var(--color-success-bg)",
                    color: "var(--color-success)",
                    border: "1px solid var(--color-success-border)",
                    flexShrink: 0,
                  }}
                >
                  Active
                </span>
              </div>
              <div
                style={{
                  fontSize: "var(--text-xs)",
                  color: "var(--color-text-muted)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 2,
                }}
              >
                {session.ip_address && (
                  <span>
                    {"IP : "}
                    {session.ip_address}
                  </span>
                )}
                <span>
                  {"Connecté : "}
                  {formatDateHeure(session.date_connexion)}
                </span>
                <span>
                  {"Expire : "}
                  {formatDateHeure(session.date_expiration)}
                </span>
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() => {
              revoquerTout();
            }}
            disabled={revocationEnCours}
            style={{
              ...userButtonBase,
              height: "var(--btn-h-md)",
              padding: "0 var(--spacing-3)",
              background: "var(--color-danger)",
              color: "var(--color-white)",
              opacity: revocationEnCours ? 0.6 : 1,
              cursor: revocationEnCours ? "not-allowed" : "pointer",
              gap: "var(--spacing-1)",
              marginTop: "var(--spacing-1)",
            }}
          >
            {revocationEnCours ? (
              <>
                <LoaderCircle size={13} className="u-spin" />
                Révocation…
              </>
            ) : (
              <>
                <LogOut size={13} />
                Révoquer toutes les sessions ({sessions.length})
              </>
            )}
          </button>
        </>
      )}
    </div>
  );
};
