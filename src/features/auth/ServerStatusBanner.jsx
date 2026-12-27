import { RefreshCw, ServerCrash, WifiOff } from "lucide-react";
import { HEALTH_BASE_URL } from "./authConstants.js";

const CONTENU = {
  unreachable: {
    icone: WifiOff,
    titre: "Serveur injoignable",
    texte: `Aucune réponse de ${HEALTH_BASE_URL}.`,
    variante: "danger",
  },
  degraded: {
    icone: ServerCrash,
    titre: "Serveur en mode dégradé",
    texte: "Certaines fonctions peuvent être indisponibles.",
    variante: "warn",
  },
};

// Bandeau d'incident : n'apparaît que si le service est réellement en
// difficulté, et propose une vérification manuelle au lieu de laisser
// l'utilisateur devant un bouton désactivé sans explication.
export const ServerStatusBanner = ({ status, version, dbOk, onRetry }) => {
  const contenu = CONTENU[status];
  if (!contenu) {
    return null;
  }
  const Icone = contenu.icone;
  const message =
    status === "degraded" && !dbOk
      ? "La base de données est momentanément indisponible."
      : contenu.texte;
  return (
    <div
      role="alert"
      aria-live="assertive"
      className={`ui-alert ui-alert--${contenu.variante} login-banner`}
    >
      <span className="ui-alert__icon" aria-hidden="true">
        <Icone size={15} />
      </span>
      <div className="ui-alert__body">
        <div className="ui-alert__title">{contenu.titre}</div>
        <div>{message}</div>
        {version && (
          <div className="login-banner__version">v{version}</div>
        )}
      </div>
      {onRetry && (
        <button type="button" onClick={onRetry} className="login-banner__retry">
          <RefreshCw size={12} aria-hidden="true" />
          Réessayer
        </button>
      )}
    </div>
  );
};
