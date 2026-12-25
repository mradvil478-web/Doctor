import { useEffect, useMemo, useState } from "react";
import { LoaderCircle, Shield } from "lucide-react";
import { useToast } from "../../components/ui/Toast.jsx";
import { Toggle } from "../../components/ui/Toggle.jsx";
import { ErrorAlert } from "./UtilisateursFields.jsx";
import { MODULES_PERMISSIONS } from "./utilisateursUtils.js";
import { utilisateursApi } from "../../services/utilisateursApi.js";

export const PermissionsPanel = ({ userId, isMobile }) => {
  const toast = useToast();
  const [permissions, setPermissions] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [texte, setTexte] = useState(null);
  const [message, setMessage] = useState(null);
  useEffect(() => {
    let annule = false;
    setChargement(true);
    utilisateursApi
      .getPermissions(userId)
      .then((resultat) => {
        if (!annule) {
          setPermissions(resultat);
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
  const permissionsParCle = useMemo(() => {
    const parCle = new Map();
    permissions.forEach((permission) => {
      parCle.set(
        `${permission.module}:${permission.action}`,
        permission.accordee,
      );
    });
    return parCle;
  }, [permissions]);
  const basculerPermission = async (module, action, accordee) => {
    const texte = `${module}:${action}`;
    setTexte(texte);
    try {
      const objet = {
        module,
        action,
        accordee: !accordee,
      };
      const permissionMiseAJour = await utilisateursApi.upsertPermission(
        userId,
        objet,
      );
      setPermissions((prev) =>
        prev.find((item) => item.module === module && item.action === action)
          ? prev.map((item) =>
              item.module === module && item.action === action
                ? permissionMiseAJour
                : item,
            )
          : [...prev, permissionMiseAJour],
      );
    } catch (error) {
      toast.error(
        "Permission",
        error instanceof Error ? error.message : "Erreur",
      );
    } finally {
      setTexte(null);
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
        gap: "var(--spacing-4)",
      }}
    >
      {MODULES_PERMISSIONS.map(({ module, actions }) => (
        <div key={module}>
          <div
            style={{
              fontSize: "var(--text-xs)",
              fontWeight: 800,
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              color: "var(--color-text-faint)",
              marginBottom: "var(--spacing-2)",
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Shield size={10} />
            {module}
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "var(--spacing-1)",
            }}
          >
            {actions.map((action) => {
              const texte2 = `${module}:${action}`;
              const accordee = permissionsParCle.get(texte2) ?? false;
              const condition = texte === texte2;
              return (
                <div
                  key={action}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "var(--spacing-2) var(--spacing-3)",
                    borderRadius: "var(--radius-md)",
                    border: `1px solid ${accordee ? "var(--color-primary-xl)" : "var(--color-border-subtle)"}`,
                    background: accordee
                      ? "var(--color-primary-light)"
                      : "var(--color-white)",
                    transition: "all var(--duration-fast) var(--ease-ui)",
                  }}
                >
                  <span
                    style={{
                      fontSize: "var(--text-sm)",
                      fontWeight: 600,
                      color: accordee
                        ? "var(--color-primary)"
                        : "var(--color-text-secondary)",
                      fontFamily: "var(--font-mono)",
                    }}
                  >
                    {action}
                  </span>
                  {condition ? (
                    <LoaderCircle
                      size={14}
                      className="u-spin"
                      style={{
                        color: "var(--color-primary)",
                      }}
                    />
                  ) : (
                    <Toggle
                      checked={accordee}
                      onChange={() => {
                        basculerPermission(module, action, accordee);
                      }}
                      size="sm"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
};
