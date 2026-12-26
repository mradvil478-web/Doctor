import { CheckCircle2, Shield, Stethoscope } from "lucide-react";
import { CabinetLogo } from "../../components/ui/CabinetLogo.jsx";
import { APP_SUBTITLE, APP_TITLE } from "./authConstants.js";

const POINTS_FORTS = [
  "Dossiers patients, antécédents et allergies centralisés",
  "Ordonnances, certificats et courriers prêts à imprimer",
  "Agenda, salle d'attente et caisse en temps réel",
];

const ETATS_SERVEUR = {
  checking: { texte: "Vérification…", couleur: "var(--color-on-dark-45)" },
  ok: { texte: "Serveur opérationnel", couleur: "#8FE0B8" },
  degraded: { texte: "Mode dégradé", couleur: "#F2C879" },
  unreachable: { texte: "Serveur injoignable", couleur: "#F09A8F" },
};

// Panneau de marque (desktop) / bandeau d'en-tête (mobile).
// L'état du serveur et la mention de sécurité vivent ici — une seule fois —
// pour ne pas répéter la même information dans le formulaire.
export const LoginBrand = ({ serverStatus = "checking", serverVersion }) => {
  const etat = ETATS_SERVEUR[serverStatus] ?? ETATS_SERVEUR.checking;
  return (
    <aside className="login-brand" aria-label="Présentation de Smart Clinic">
      <div className="login-brand__lockup">
        <CabinetLogo
          size={44}
          className="login-brand__logo"
          fallback={
            <span className="login-brand__mark" aria-hidden="true">
              <Stethoscope size={22} />
            </span>
          }
        />
        <span>
          <span className="login-brand__name">{APP_TITLE}</span>
          <span className="login-brand__kicker">{APP_SUBTITLE}</span>
        </span>
      </div>

      <div className="login-brand__body">
        <p className="login-brand__title">
          Votre cabinet,
          <br />
          <span className="login-brand__accent">sans friction.</span>
        </p>
        <p className="login-brand__lead">
          Patients, consultations, ordonnances et facturation réunis dans un
          espace de travail pensé pour le soin.
        </p>
        <ul className="login-brand__list">
          {POINTS_FORTS.map((point) => (
            <li key={point} className="login-brand__item">
              <CheckCircle2 size={13} aria-hidden="true" />
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="login-brand__foot">
        <span className="login-brand__pill">
          <Shield size={12} aria-hidden="true" />
          AES-256 · RGPD
        </span>
        <span
          className="login-brand__status"
          title={serverVersion ? `Version ${serverVersion}` : undefined}
        >
          <span
            className="login-brand__dot"
            style={{ background: etat.couleur }}
            aria-hidden="true"
          />
          <span role="status">{etat.texte}</span>
        </span>
      </div>
    </aside>
  );
};
