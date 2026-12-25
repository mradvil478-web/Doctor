import { ServerCrash, WifiOff } from "lucide-react";
import { HEALTH_BASE_URL } from "./authConstants.js";

export const ServerStatusBanner = ({ status, version, dbOk }) => {
  if (status === "checking" || status === "ok") {
    return null;
  }
  const estUnreachable = status === "unreachable";
  return (
    <div
      role="alert"
      aria-live="assertive"
      className={`ui-alert ${estUnreachable ? "ui-alert--danger" : "ui-alert--warn"} mb-4`}
    >
      <span className="ui-alert__icon" aria-hidden="true">
        {estUnreachable ? <WifiOff size={15} /> : <ServerCrash size={15} />}
      </span>
      <div className="ui-alert__body">
        <div className="ui-alert__title">
          {estUnreachable ? "Serveur inaccessible" : "Serveur en mode dégradé"}
        </div>
        <div>
          {estUnreachable
            ? `Impossible de contacter ${HEALTH_BASE_URL}.`
            : dbOk
              ? "Le serveur signale un état dégradé."
              : "La base de données est indisponible."}
        </div>
        {version && (
          <div
            className="mt-1 opacity-65 font-mono"
            style={{
              fontSize: "var(--text-xs)",
            }}
          >
            v{version}
          </div>
        )}
      </div>
    </div>
  );
};
